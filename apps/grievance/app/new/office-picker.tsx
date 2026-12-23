'use client'

import { BuildingsIcon, CaretDownIcon, CheckIcon, MagnifyingGlassIcon } from '@phosphor-icons/react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'

/* ============================================================
   Choosing an office (user decision: "custom with searchable and
   logos"): a blank in the sentence like the others, which opens a
   panel with a search box and every office with its logo, acronym
   and name, narrowing as you type. Arrow keys move, Enter chooses,
   Escape closes; a click outside closes it too. The choice travels
   in a hidden input, so the form posts it as before.
   ============================================================ */

export type PickerOffice = { slug: string; name: string; acronym: string | null; logo: string | null }

function Logo({ office, size = 'size-7' }: { office: PickerOffice; size?: string }) {
	return office.logo ? (
		// eslint-disable-next-line @next/next/no-img-element
		<img src={office.logo} alt='' loading='lazy' className={`${size} shrink-0 rounded-full bg-white object-contain ring-1 ring-[var(--rule)]`} />
	) : (
		<span aria-hidden='true' className={`${size} grid shrink-0 place-items-center rounded-full bg-[var(--paper-2)] text-[var(--ink-3)] ring-1 ring-[var(--rule)]`}>
			<BuildingsIcon size={14} weight='duotone' />
		</span>
	)
}

const said = (o: PickerOffice) => o.acronym ?? o.name.replace(/^The /, 'the ')

export function OfficePicker({
	name,
	offices,
	value,
	onChange,
	placeholder,
	label,
}: {
	name: string
	offices: PickerOffice[]
	value: string
	onChange: (slug: string) => void
	/** What the blank says before anything is chosen. */
	placeholder: string
	label: string
}) {
	const [open, setOpen] = useState(false)
	const [query, setQuery] = useState('')
	const [active, setActive] = useState(0)
	const box = useRef<HTMLSpanElement>(null)
	const search = useRef<HTMLInputElement>(null)
	const list = useId()
	const chosen = offices.find((o) => o.slug === value)

	const shown = useMemo(() => {
		const q = query.trim().toLowerCase()
		const matches = q ? offices.filter((o) => `${o.acronym ?? ''} ${o.name}`.toLowerCase().includes(q)) : offices
		// "Not sure" first, as a way back, while nothing is searched for.
		return q ? matches : [{ slug: '', name: placeholder, acronym: null, logo: null } as PickerOffice, ...matches]
	}, [query, offices, placeholder])

	// Close on a click anywhere else.
	useEffect(() => {
		if (!open) return
		const away = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
		document.addEventListener('mousedown', away)
		return () => document.removeEventListener('mousedown', away)
	}, [open])

	useEffect(() => {
		if (open) {
			setQuery('')
			setActive(0)
			requestAnimationFrame(() => search.current?.focus())
		}
	}, [open])

	// Keep the highlighted row in view.
	useEffect(() => {
		document.getElementById(`${list}-${active}`)?.scrollIntoView({ block: 'nearest' })
	}, [active, list])

	const choose = (o: PickerOffice | undefined) => {
		if (!o) return
		onChange(o.slug)
		setOpen(false)
	}

	return (
		<span ref={box} className='relative inline-block whitespace-normal'>
			<input type='hidden' name={name} value={value} />
			<button
				type='button'
				onClick={() => setOpen((v) => !v)}
				aria-haspopup='listbox'
				aria-expanded={open}
				aria-label={label}
				className='inline-flex cursor-pointer items-center gap-1.5 border-0 border-b-2 border-dashed border-[color-mix(in_srgb,var(--ink)_28%,transparent)] bg-transparent px-1 pb-0.5 font-semibold leading-[1.25] text-[var(--accent)] transition hover:border-solid focus:border-solid focus:border-[var(--ink-2)] focus:outline-none'
			>
				{/* Just the name in the sentence (user decision): the logos are for the list. */}
				{chosen ? said(chosen) : placeholder}
				<CaretDownIcon size={14} weight='bold' aria-hidden='true' />
			</button>

			{open ? (
				<span className='absolute left-0 top-full z-40 mt-2 block w-[min(30rem,calc(100vw-3rem))] overflow-hidden rounded-[var(--dv-r)] border border-[var(--rule)] bg-[var(--paper)] text-left text-[0.9375rem] leading-normal shadow-[0_24px_60px_-20px_rgba(0,0,0,0.35)]'>
					<span className='flex items-center gap-2.5 border-b border-[var(--rule)] px-4 py-3'>
						<MagnifyingGlassIcon size={18} className='shrink-0 text-[var(--ink-3)]' aria-hidden='true' />
						<input
							ref={search}
							type='search'
							value={query}
							onChange={(e) => {
								setQuery(e.target.value)
								setActive(0)
							}}
							onKeyDown={(e) => {
								if (e.key === 'ArrowDown') (e.preventDefault(), setActive((a) => Math.min(a + 1, shown.length - 1)))
								else if (e.key === 'ArrowUp') (e.preventDefault(), setActive((a) => Math.max(a - 1, 0)))
								else if (e.key === 'Enter') (e.preventDefault(), choose(shown[active]))
								else if (e.key === 'Escape') (e.preventDefault(), setOpen(false))
							}}
							placeholder='Search: MOH, health, education, the barangay…'
							role='combobox'
							aria-expanded='true'
							aria-controls={list}
							aria-activedescendant={shown[active] ? `${list}-${active}` : undefined}
							aria-label={`Search ${label.toLowerCase()}`}
							className='min-w-0 flex-1 bg-transparent text-[0.9375rem] text-[var(--ink)] outline-none placeholder:text-[var(--ink-3)] [&::-webkit-search-cancel-button]:hidden'
						/>
					</span>
					{/* Spans, not a list: the picker sits inside a sentence's paragraph, which cannot hold a <ul>. */}
					<span id={list} role='listbox' aria-label={label} className='block max-h-80 overflow-y-auto overscroll-contain py-1.5'>
						{shown.length ? (
							shown.map((o, i) => (
								<span
									key={o.slug || 'none'}
									id={`${list}-${i}`}
									role='option'
									aria-selected={o.slug === value}
									onMouseEnter={() => setActive(i)}
									onMouseDown={(e) => (e.preventDefault(), choose(o))}
									className={`flex cursor-pointer items-center gap-3 px-4 py-2.5 ${i === active ? 'bg-[var(--paper-2)]' : ''}`}
								>
									{o.slug ? <Logo office={o} /> : <span aria-hidden='true' className='size-7 shrink-0' />}
									<span className='min-w-0 flex-1'>
										{o.acronym ? <span className='block font-semibold text-[var(--ink)]'>{o.acronym}</span> : null}
										<span className={`block truncate ${o.acronym ? 'text-[0.8125rem] text-[var(--ink-3)]' : o.slug ? 'font-semibold text-[var(--ink)]' : 'italic text-[var(--ink-3)]'}`}>{o.name}</span>
									</span>
									{o.slug === value ? <CheckIcon size={16} weight='bold' className='shrink-0 text-[var(--accent)]' aria-hidden='true' /> : null}
								</span>
							))
						) : (
							<span className='block px-4 py-6 text-center text-[0.875rem] text-[var(--ink-3)]'>No office matches “{query}”.</span>
						)}
					</span>
				</span>
			) : null}
		</span>
	)
}
