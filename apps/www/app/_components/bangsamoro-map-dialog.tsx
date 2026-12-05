'use client'

import { useEffect } from 'react'
import { useHashDialog } from './hash-dialog'

/* ============================================================
   The map of the Bangsamoro, full screen over whatever page is open

   Opened by `#bangsamoro-map` (see `useHashDialog`); the Projects menu,
   the footer and the Brain link there. The map lives on the travel site,
   so the dialog frames its `/map/embed` page, and only once opened: no
   page pays for three.js and the tiles otherwise. The frame carries the
   map's own header, as on the travel site; its close button asks this
   page to close the dialog.
   ============================================================ */

const TRAVEL = process.env.NODE_ENV === 'development' ? 'http://localhost:3006' : 'https://travel.betterbarmm.com'

export function BangsamoroMapDialog() {
	const { open, ref, close } = useHashDialog('#bangsamoro-map')

	useEffect(() => {
		if (!open) return
		const message = (e: MessageEvent) => e.origin === TRAVEL && e.data?.type === 'bb-map-close' && close()
		window.addEventListener('message', message)
		return () => window.removeEventListener('message', message)
	}, [open, close])

	return (
		<dialog
			ref={ref}
			aria-label='The map of the Bangsamoro'
			tabIndex={-1}
			onCancel={(e) => (e.preventDefault(), close())}
			className='fixed inset-0 m-0! h-dvh! max-h-none! w-full! max-w-none! overflow-hidden border-0! bg-[#f9f9f6] p-0! outline-none backdrop:bg-black/80'
		>
			{open ? <iframe src={`${TRAVEL}/map/embed`} title='The map of the Bangsamoro' allow='fullscreen' className='absolute inset-0 size-full border-0' /> : null}
		</dialog>
	)
}
