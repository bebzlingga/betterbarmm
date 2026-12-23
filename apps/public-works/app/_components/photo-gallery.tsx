'use client'

import { XIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'

type Photo = { src: string; full: string; at: string | null; phase: string | null }

/* A project's photos from E-BARMM, newest first. Fetched in the browser: the tracker's links last 10 minutes. */
export function PhotoGallery({ id, title, count }: { id: string; title: string; count: number }) {
	const [photos, setPhotos] = useState<Photo[] | null>(null)
	const [open, setOpen] = useState<Photo | null>(null)
	const dialog = useRef<HTMLDialogElement>(null)

	useEffect(() => {
		const c = new AbortController()
		fetch(`/api/mpw/photos/${id}?n=24`, { signal: c.signal })
			.then((r) => r.json())
			.then(setPhotos)
			.catch(() => setPhotos([]))
		return () => c.abort()
	}, [id])
	useEffect(() => {
		if (open) dialog.current?.showModal()
	}, [open])

	if (photos && !photos.length) return <p className='mt-3 text-[0.875rem] text-[var(--ink-3)]'>The tracker&rsquo;s photos could not be loaded just now.</p>
	return (
		<>
			<ul className='mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4'>
				{(photos ?? Array.from({ length: Math.min(count, 8) }, () => null)).map((ph, i) => (
					<li key={ph?.src ?? i}>
						{ph ? (
							<button type='button' onClick={() => setOpen(ph)} className='group block w-full cursor-pointer text-left'>
								{/* eslint-disable-next-line @next/next/no-img-element */}
								<img src={ph.src} alt={`${title}${ph.at ? `, ${ph.at}` : ''}`} loading='lazy' className='aspect-[3/2] w-full rounded-2xl bg-[var(--paper-3)] object-cover transition group-hover:opacity-90' />
								<span className='mt-1.5 block text-[0.6875rem] text-[var(--ink-3)]'>
									{ph.at ?? 'Date not given'}
									{ph.phase ? ` · ${ph.phase}` : ''}
								</span>
							</button>
						) : (
							<span className='block aspect-[3/2] animate-pulse rounded-2xl bg-[var(--paper-3)]' />
						)}
					</li>
				))}
			</ul>
			{count > 24 ? <p className='mt-3 text-right text-[0.8125rem] text-[var(--ink-3)]'>The newest 24 of {count.toLocaleString('en-PH')}.</p> : null}
			<dialog
				ref={dialog}
				onClose={() => setOpen(null)}
				onClick={(e) => e.target === dialog.current && dialog.current?.close()}
				className='m-auto max-h-[92vh] max-w-[min(92vw,72rem)] overflow-visible rounded-2xl bg-transparent p-0 backdrop:bg-black/80'
			>
				{open ? (
					<figure className='relative m-0'>
						{/* eslint-disable-next-line @next/next/no-img-element */}
						<img src={open.full} alt={`${title}${open.at ? `, ${open.at}` : ''}`} className='max-h-[85vh] w-auto rounded-2xl' />
						<figcaption className='mt-2 text-[0.8125rem] text-white/85'>
							{open.at ?? 'Date not given'}
							{open.phase ? ` · ${open.phase}` : ''} · by the ministry&rsquo;s engineers, from E-BARMM
						</figcaption>
						<button type='button' onClick={() => dialog.current?.close()} aria-label='Close' className='absolute right-3 top-3 grid size-10 cursor-pointer place-items-center rounded-full bg-white text-[#15171a] shadow'>
							<XIcon size={16} weight='bold' />
						</button>
					</figure>
				) : null}
			</dialog>
		</>
	)
}
