'use client'

import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'
import type { MapData } from './works-map'

/* ============================================================
   The map, full screen over whatever page is open, as on the travel
   workspace: in the layout, so every page has it. Opens on `#map` (the
   nav link), on `?project=` (a project's "See it on the map") and on a
   shared position (`#s/x/y`, which the map writes while it is open). The
   engine and the data (/map/data) load the first time it opens.
   ============================================================ */

const code = () => import('./works-map')
const WorksMap = dynamic(() => code().then((m) => m.WorksMap), { ssr: false })

let pending: Promise<MapData> | null = null
const load = () => (pending ??= fetch('/map/data').then((r) => (r.ok ? (r.json() as Promise<MapData>) : Promise.reject(r.status))))
/* Ready before it is asked for: the engine and the data start loading once the page is idle, so the map opens at once.
   Not on a saving or slow connection, where they wait for a hand moving to a map link instead. */
const warm = () => {
	code().catch(() => {})
	load().catch(() => (pending = null))
}
const thrifty = () => {
	const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
	return Boolean(c?.saveData || /(^|-)2g$|^3g$/.test(c?.effectiveType ?? ''))
}

const wanted = () => location.hash === '#map' || /^#[\d.]+\//.test(location.hash)

export function MapDialog() {
	const ref = useRef<HTMLDialogElement>(null)
	const [open, setOpen] = useState(false)
	const [data, setData] = useState<MapData | null>(null)
	const [failed, setFailed] = useState(false)

	useEffect(() => {
		const near = (e: Event) => (e.target as Element | null)?.closest?.('a[href$="#map"], a[href*="project="]') && warm()
		document.addEventListener('pointerover', near, { passive: true })
		document.addEventListener('focusin', near)
		const ric = typeof requestIdleCallback === 'function' // Safari has none
		const idle = thrifty() ? 0 : ric ? requestIdleCallback(warm, { timeout: 4000 }) : window.setTimeout(warm, 2500)
		return () => {
			document.removeEventListener('pointerover', near)
			document.removeEventListener('focusin', near)
			if (ric) cancelIdleCallback(idle)
			else window.clearTimeout(idle)
		}
	}, [])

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
			aria-label='The map of what is being built'
			onClose={() => {
				setOpen(false)
				setFailed(false)
				// the address back to the page it was opened over, so the next click on Map opens it again
				const u = new URL(location.href)
				u.searchParams.delete('project')
				history.replaceState(null, '', u.pathname + u.search)
			}}
			className='m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-[#f9f9f6] p-0 backdrop:bg-black/40 open:flex open:flex-col'
		>
			{!open ? null : data ? (
				<WorksMap data={data} onClose={() => ref.current?.close()} />
			) : (
				<div className='flex h-full flex-col items-center justify-center gap-4 text-[0.875rem] text-[#5a5f66]'>
					<p role='status'>{failed ? 'The map could not be loaded. Close this and try again.' : 'Loading the map…'}</p>
					<button type='button' onClick={() => ref.current?.close()} className='cursor-pointer rounded-full border border-[#d8d8d3] px-4 py-2 font-semibold text-[#15171a] hover:border-[#15171a]'>
						Close
					</button>
				</div>
			)}
		</dialog>
	)
}
