'use client'

import { useEffect, useState } from 'react'
import type { Paper } from '../_lib/news'
import { useHashDialog } from './hash-dialog'
import { Newspaper } from './newspaper'

/* The news as a newspaper, full screen over whatever page is open (user decision, 7 December 2026: "improve the
   latest news to a dialog"). Opened by `#news` (see `useHashDialog`): the bar's Latest news and any link. The paper
   is fetched once, when first opened, from /news/data, which is built with the site. */

let pending: Promise<Paper> | null = null
const load = () => (pending ??= fetch('/news/data').then((r) => (r.ok ? (r.json() as Promise<Paper>) : Promise.reject(new Error(String(r.status))))))

export function NewsDialog() {
	const { open, ref, close } = useHashDialog('#news')
	const [paper, setPaper] = useState<Paper | null>(null)
	const [failed, setFailed] = useState(false)

	useEffect(() => {
		if (!open || paper) return
		load().then(setPaper, () => {
			pending = null
			setFailed(true)
		})
	}, [open, paper])

	return (
		<dialog
			ref={ref}
			aria-label='Latest news'
			tabIndex={-1}
			onCancel={(e) => (e.preventDefault(), close())}
			className='fixed inset-0 m-0! h-dvh! max-h-none! w-full! max-w-none! overflow-y-auto overscroll-contain border-0! bg-[var(--paper)] p-0! text-[var(--ink)] outline-none backdrop:bg-black/60'
		>
			{open ? (
				paper ? (
					<Newspaper paper={paper} onClose={close} />
				) : (
					<div className='grid h-full place-items-center text-[0.9375rem] text-[var(--ink-3)]'>
						{failed ? (
							<p>
								The news did not load.{' '}
								<a href='/news' className='font-semibold text-[var(--accent)] underline'>
									Open the news page
								</a>
							</p>
						) : (
							<p>Opening the news…</p>
						)}
					</div>
				)
			) : null}
		</dialog>
	)
}
