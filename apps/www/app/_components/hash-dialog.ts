'use client'

import { useEffect, useRef, useSyncExternalStore } from 'react'

/* ============================================================
   A dialog over whatever page is open, opened by a hash in the
   address (`#brain`, `#built`): a link anywhere, the nav, or a
   pasted URL. Closed by Escape, its close button or the back button.

   A Next <Link> to "#…" changes the address with pushState, which
   fires no hashchange, so clicks on such links are caught here and
   announced as one.
   ============================================================ */

const subscribe = (on: () => void) => {
	window.addEventListener('hashchange', on)
	window.addEventListener('popstate', on)
	return () => {
		window.removeEventListener('hashchange', on)
		window.removeEventListener('popstate', on)
	}
}
const announce = () => window.dispatchEvent(new HashChangeEvent('hashchange'))

/** Whether the dialog for `hash` is open, a ref for its `<dialog>`, and how to close it. */
export function useHashDialog(hash: string) {
	const open = useSyncExternalStore(subscribe, () => window.location.hash === hash, () => false)
	const ref = useRef<HTMLDialogElement>(null)

	// Every link to the hash, wherever it is, opens the dialog in place.
	useEffect(() => {
		const click = (e: MouseEvent) => {
			const a = (e.target as HTMLElement | null)?.closest('a')
			if (!a || !a.getAttribute('href')?.endsWith(hash) || e.metaKey || e.ctrlKey) return
			e.preventDefault()
			if (window.location.hash !== hash) window.history.pushState(null, '', hash)
			announce()
		}
		document.addEventListener('click', click, true)
		return () => document.removeEventListener('click', click, true)
	}, [hash])

	useEffect(() => {
		const d = ref.current
		if (!d) return
		if (open) {
			if (!d.open) {
				d.showModal()
				// A modal focuses its first control, the close button, which then wears a focus ring; focus the dialog instead.
				d.focus({ preventScroll: true })
			}
			document.documentElement.style.overflow = 'hidden'
		} else if (d.open) {
			d.close()
			document.documentElement.style.overflow = ''
		}
	}, [open])

	const close = () => {
		window.history.pushState(null, '', window.location.pathname + window.location.search)
		announce()
	}

	return { open, ref, close }
}
