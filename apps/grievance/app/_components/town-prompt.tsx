'use client'

import { CheckCircleIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState, useTransition } from 'react'
import { vote } from '../actions'
import type { Area } from '../_lib/where'

/** Sent by a vote button once its "me too" is counted. */
export const ME_TOO = 'grievance:me-too'
export type MeToo = { id: string; button: HTMLElement }

/** The town last given, kept in this browser so the next "me too" is one tap. */
const KEPT = 'grievance-town'

/**
 * After a "me too": where are you? (user decision: optional). The vote is already counted, so closing this loses nothing.
 * One for the whole page, beside whichever button was pressed, in the browser's top layer: a card in a sideways rail
 * would cut it off.
 */
export function TownPrompt({ areas }: { areas: Area[] }) {
	const box = useRef<HTMLDivElement>(null)
	const closing = useRef<ReturnType<typeof setTimeout>>(undefined)
	/** The vote button it was asked from. */
	const from = useRef<HTMLElement>(null)
	const [id, setId] = useState('')
	const [place, setPlace] = useState('')
	const [done, setDone] = useState(false)
	const [error, setError] = useState<string | null>(null)
	const [pending, start] = useTransition()

	useEffect(() => {
		const ask = (e: Event) => {
			const { id, button } = (e as CustomEvent<MeToo>).detail
			const el = box.current
			if (!el?.showPopover) return
			clearTimeout(closing.current)
			from.current = button
			setId(id)
			setDone(false)
			setError(null)
			try {
				setPlace(localStorage.getItem(KEPT) ?? '')
			} catch {}
			el.showPopover()
			// Under the button, or over it near the foot of the window; never past the window's sides.
			const b = button.getBoundingClientRect()
			const under = b.bottom + 8 + el.offsetHeight <= innerHeight
			el.style.top = `${scrollY + (under ? b.bottom + 8 : b.top - 8 - el.offsetHeight)}px`
			el.style.left = `${scrollX + Math.max(12, Math.min(b.right - el.offsetWidth, document.documentElement.clientWidth - el.offsetWidth - 12))}px`
			el.querySelector('select')?.focus({ preventScroll: true })
		}
		window.addEventListener(ME_TOO, ask)
		return () => window.removeEventListener(ME_TOO, ask)
	}, [])

	const save = () =>
		start(async () => {
			const result = await vote(id, true, place)
			if ('error' in result) return setError(result.error)
			try {
				localStorage.setItem(KEPT, place)
			} catch {}
			setDone(true)
			// The button just pressed is gone with the form: put the keyboard back where it was.
			from.current?.focus({ preventScroll: true })
			closing.current = setTimeout(() => box.current?.hidePopover(), 1800)
		})

	return (
		<div
			ref={box}
			popover='auto'
			role='dialog'
			aria-label='Where are you? Optional'
			className='absolute inset-auto m-0 w-[min(21rem,calc(100vw-1.5rem))] rounded-[var(--dv-r)] border border-[var(--rule)] bg-[var(--paper)] p-5 text-[var(--ink)] shadow-[0_24px_48px_-20px_rgba(0,0,0,0.45)]'
		>
			{done ? (
				<p role='status' className='flex items-center gap-2.5 text-[0.9375rem] font-semibold'>
					<CheckCircleIcon size={20} weight='fill' className='shrink-0 text-[#2f855a]' aria-hidden='true' /> Thank you. Your town is counted.
				</p>
			) : (
				<>
					<p className='font-[family-name:var(--font-display)] text-[1.0625rem] font-bold leading-snug'>
						Counted. Where are you? <span className='font-normal text-[var(--ink-3)]'>(optional)</span>
					</p>
					<p className='mt-1.5 text-[0.8125rem] leading-5 text-[var(--ink-3)]'>It shows the office how widespread this is. The page says only how many places, not which.</p>
					<select
						value={place}
						onChange={(e) => setPlace(e.target.value)}
						aria-label='Your municipality or city'
						className='mt-4 w-full cursor-pointer rounded-full border border-[var(--rule)] bg-[var(--paper)] px-4 py-2.5 text-[0.875rem] text-[var(--ink)]'
					>
						<option value=''>Your municipality or city</option>
						{areas.map((a) => (
							<optgroup key={a.slug} label={a.name}>
								{a.towns.map((t) => (
									<option key={t.slug} value={`${a.slug}/${t.slug}`}>
										{t.name}
									</option>
								))}
							</optgroup>
						))}
					</select>
					{error ? (
						<p role='alert' className='mt-2 text-[0.8125rem] font-semibold text-[var(--accent)]'>
							{error}
						</p>
					) : null}
					<div className='mt-4 flex items-center justify-end gap-2'>
						<button type='button' onClick={() => box.current?.hidePopover()} className='dv-btn !px-4 !py-2.5 !text-[0.875rem] text-[var(--ink-2)] hover:text-[var(--ink)]'>
							Skip
						</button>
						<button type='button' onClick={save} disabled={!place || pending} className='dv-btn bg-[var(--accent-fill)] !px-5 !py-2.5 !text-[0.875rem] text-white disabled:opacity-50'>
							{pending ? 'Adding…' : 'Add my town'}
						</button>
					</div>
				</>
			)}
		</div>
	)
}
