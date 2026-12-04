'use client'

import { CheckIcon, CopyIcon, PlayIcon } from '@phosphor-icons/react'
import { SearchField, Select } from '@betterbarmm/editorial'
import { useState } from 'react'

/** A piece of code that copies itself: a token, a class, a line of markup. */
export function Copy({ text, className = '' }: { text: string; className?: string }) {
	const [done, setDone] = useState(false)
	return (
		<button
			type='button'
			onClick={() => {
				navigator.clipboard?.writeText(text).then(
					() => {
						setDone(true)
						setTimeout(() => setDone(false), 1400)
					},
					() => {},
				)
			}}
			className={`group/copy inline-flex min-w-0 max-w-full items-start gap-2 text-left text-[0.75rem] leading-[1.6] text-[var(--ink-2)] transition hover:text-[var(--accent)] ${className}`}
		>
			<code className='min-w-0 whitespace-pre-wrap break-words [font-family:ui-monospace,SFMono-Regular,Menlo,monospace]'>{text}</code>
			<span className='mt-[0.2rem] shrink-0 text-[var(--ink-mute)] group-hover/copy:text-[var(--accent)]'>
				{done ? <CheckIcon size={13} weight='bold' aria-hidden='true' /> : <CopyIcon size={13} aria-hidden='true' />}
			</span>
			<span className='sr-only' role='status'>
				{done ? 'Copied' : 'Copy'}
			</span>
		</button>
	)
}

const PROVINCES = ['All', 'Basilan', 'Lanao del Sur', 'Maguindanao del Norte', 'Tawi-Tawi']

export function ChipsDemo() {
	const [on, setOn] = useState('All')
	return (
		<div className='flex flex-wrap gap-2' role='group' aria-label='Province'>
			{PROVINCES.map((p) => (
				<button key={p} type='button' className='chip !rounded-full !px-3.5 aria-pressed:!border-[#8a2418] aria-pressed:!bg-[#8a2418] aria-pressed:!text-white' aria-pressed={on === p} onClick={() => setOn(p)}>
					{p}
				</button>
			))}
		</div>
	)
}

export function TabsDemo() {
	const [on, setOn] = useState('Bills')
	return (
		<div className='seg' role='group' aria-label='Kind of record'>
			{[
				['Bills', 412],
				['Resolutions', 826],
				['Acts', 93],
			].map(([label, count]) => (
				<button key={label} type='button' className='seg-tab' aria-pressed={on === label} onClick={() => setOn(String(label))}>
					{label} <span className='seg-count'>{count}</span>
				</button>
			))}
		</div>
	)
}

export function FieldsDemo() {
	const [query, setQuery] = useState('')
	const [year, setYear] = useState('2026')
	return (
		<div className='grid w-full gap-4 sm:grid-cols-[minmax(0,1fr)_12rem]'>
			<SearchField value={query} onChange={setQuery} placeholder='Search by title or number' />
			<Select label='Year' value={year} onChange={setYear} options={['2026', '2025', '2024', '2023'].map((y): [string, string] => [y, y])} />
		</div>
	)
}

/** One easing curve, played across the card when pressed. */
export function EaseDemo({ curve, name }: { curve: string; name: string }) {
	const [over, setOver] = useState(false)
	return (
		<button type='button' onClick={() => setOver((v) => !v)} aria-label={`Play ${name}`} className='group flex w-full items-center gap-4'>
			<span className='grid size-9 shrink-0 place-items-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)] transition-colors group-hover:bg-[var(--accent-fill)] group-hover:text-white'>
				<PlayIcon size={14} weight='fill' aria-hidden='true' />
			</span>
			<span className='relative h-4 flex-1 [container-type:inline-size]'>
				<span className='absolute inset-x-0 top-1/2 h-px bg-[var(--rule)]' />
				<span
					className='absolute left-0 top-0 size-4 rounded-full bg-[var(--accent)] motion-reduce:!transition-none'
					style={{ transform: over ? 'translateX(calc(100cqw - 1rem))' : undefined, transition: `transform 700ms ${curve}` }}
				/>
			</span>
		</button>
	)
}
