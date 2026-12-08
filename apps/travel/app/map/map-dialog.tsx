'use client'

import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'
import type { MapView as MapViewType } from './map-view'
import { MapLoader } from './map-loader'

/* ============================================================
   The map, full screen over whatever page is open (user decision: no
   page of its own; the nav's Map opens it, as Incident Watch's map is)

   In the layout, so every page has it. Opens on `#map` (the nav link),
   on `?place=` (a link to one place) and on a shared position (`#s/x/y`,
   which the map itself writes while it is open). The engine and the
   data (/map/data) load the first time it opens, so a page that never
   opens it pays nothing.
   ============================================================ */

type Data = Pick<React.ComponentProps<typeof MapViewType>, 'places' | 'landmarks' | 'trusses'>

const MapView = dynamic(() => import('./map-view').then((m) => m.MapView), { ssr: false, loading: () => <MapLoader /> }) // the opening holds while the engine's code arrives

let pending: Promise<Data> | null = null
const load = () => (pending ??= fetch('/map/data').then((r) => (r.ok ? (r.json() as Promise<Data>) : Promise.reject(r.status))))

const wanted = () => location.hash === '#map' || /^#[\d.]+\//.test(location.hash) || new URLSearchParams(location.search).has('place')

export function MapDialog() {
	const ref = useRef<HTMLDialogElement>(null)
	const [open, setOpen] = useState(false)
	const [data, setData] = useState<Data | null>(null)
	const [failed, setFailed] = useState(false)
	const leaving = useRef(false)

	useEffect(() => {
		const check = () => {
			if (wanted() && !ref.current?.open) {
				ref.current?.showModal()
				setOpen(true)
			}
		}
		const frame = requestAnimationFrame(check) // the dialog has to exist before showModal
		window.addEventListener('hashchange', check)
		return () => {
			cancelAnimationFrame(frame)
			window.removeEventListener('hashchange', check)
		}
	}, [])

	useEffect(() => {
		if (!open) return
		load()
			.then(setData)
			.catch(() => {
				pending = null
				setFailed(true)
			})
		// the page under the dialog stays still
		const root = document.documentElement
		const previous = root.style.overflow
		root.style.overflow = 'hidden'
		return () => {
			root.style.overflow = previous
		}
	}, [open])

	return (
		<dialog
			ref={ref}
			aria-label='The map of the Bangsamoro'
			onClose={() => {
				setOpen(false)
				setFailed(false)
				// closed on the way to a place's page: Next is navigating there, and resetting the address now would cancel it,
				// back to the page the map was opened over
				if (leaving.current) return void (leaving.current = false)
				// the address back to the page it was opened over, so the next click on Map opens it again
				const u = new URL(location.href)
				u.searchParams.delete('place')
				history.replaceState(null, '', u.pathname + u.search)
			}}
			className='m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-[#f9f9f6] p-0 backdrop:bg-black/40 open:flex open:flex-col'
		>
			{!open ? null : data ? (
				<MapView
					{...data}
					onClose={() => ref.current?.close()}
					onLeave={() => {
						leaving.current = true
						ref.current?.close()
					}}
				/>
			) : (
				<MapLoader note={failed ? 'The map could not be loaded. Close this and try again.' : undefined} onClose={() => ref.current?.close()} />
			)}
		</dialog>
	)
}
