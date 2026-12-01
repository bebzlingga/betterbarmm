'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'

/* The estate's own page counter, in every workspace's layout. It tells www's
   collector each page as it opens and, as the reader leaves it, how long it was
   open. It keeps nothing in the browser (no cookie, no storage), sends no query
   string, and counts only on the live site, so local work and previews add nothing. */

const ENDPOINT = 'https://betterbarmm.com/api/hit'

const send = (body: object) => {
	const data = JSON.stringify(body)
	// Plain text, so the browser posts it from any subdomain without a preflight.
	if (!navigator.sendBeacon?.(ENDPOINT, data)) fetch(ENDPOINT, { method: 'POST', body: data, keepalive: true }).catch(() => {})
}

export function PageBeacon() {
	const path = usePathname()
	// The page open now: its id, when it opened and its address, the next one's referrer.
	const open = useRef<{ id: string; at: number; url: string } | null>(null)

	useEffect(() => {
		if (!/(^|\.)betterbarmm\.com$/.test(location.hostname)) return
		const leave = () => {
			const page = open.current
			if (page) send({ t: 'leave', id: page.id, s: Math.round((Date.now() - page.at) / 1000) })
		}
		leave()
		const ref = open.current?.url ?? document.referrer
		const page = { id: crypto.randomUUID(), at: Date.now(), url: location.href }
		open.current = page
		// A moment for the new page's title to be set.
		const timer = setTimeout(
			() =>
				send({
					t: 'view',
					id: page.id,
					host: location.hostname,
					path: location.pathname,
					title: document.title,
					ref,
					lang: navigator.language,
					screen: window.screen?.width,
				}),
			400,
		)
		return () => clearTimeout(timer)
	}, [path])

	useEffect(() => {
		// Closing or hiding the tab ends the page; once only, so a return does not count it twice.
		const onHide = () => {
			if (document.visibilityState !== 'hidden' || !open.current) return
			const page = open.current
			send({ t: 'leave', id: page.id, s: Math.round((Date.now() - page.at) / 1000) })
			open.current = { ...page, id: crypto.randomUUID(), at: Date.now() }
		}
		document.addEventListener('visibilitychange', onHide)
		return () => document.removeEventListener('visibilitychange', onHide)
	}, [])

	return null
}
