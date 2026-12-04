'use client'

import {
	ArrowDownIcon,
	BedIcon,
	CaretDownIcon,
	CalendarCheckIcon,
	ForkKnifeIcon,
	MagnifyingGlassIcon,
	PathIcon,
	SquaresFourIcon,
	XIcon,
} from '@phosphor-icons/react'
import type { ExploreKind } from '@betterbarmm/travel-data/explore'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useMemo, useState } from 'react'
import { ExploreCard } from './explore-card'
import type { CardPlace } from '../_lib/cards'
import { KIND_ICON } from './kind-icon'
import { GUIDE_PAGES } from '../_lib/guide'
import { PageHero, type HeroPhoto } from './page-hero'

/* ============================================================
   The explorer: every place, browsed the way stays are

   A search — a place or a town, and an area — then a row of
   categories, then the places as photo cards, in the Discover look
   (user decision). No map here (user decision):
   each place's own page carries one. The filters live
   in the address bar too, so a filtered view can be linked.

   All in the browser: 131 places are a few kilobytes of rows, and
   filtering them on every keystroke needs no server.
   ============================================================ */

const fold = (s: string) =>
	s
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()

/** The ways in under the search, as the directory's header has its own. */
const WAYS_IN = [
	...(GUIDE_PAGES
		? [
	{ href: '/routes', label: 'Getting around', icon: PathIcon },
	{ href: '/stays', label: 'Where to sleep', icon: BedIcon },
	{ href: '/food', label: 'What to eat', icon: ForkKnifeIcon },
	{ href: '/plan', label: 'Plan a trip', icon: CalendarCheckIcon },
			]
		: []),
]

export function Explorer({
	hero,
	photos,
	places,
	areas,
	kinds,
}: {
	/** The header's words above the search: its kicker, title and lede. */
	hero: { kicker: string; title: string; lede: string }
	/** The header's photographs, turning. */
	photos: (HeroPhoto | null)[]
	places: CardPlace[]
	areas: { slug: string; name: string }[]
	kinds: { key: ExploreKind; label: string }[]
}) {
	const params = useSearchParams()
	const [kind, setKind] = useState<ExploreKind | null>((params.get('kind') as ExploreKind) || null)
	const [area, setArea] = useState(params.get('area') ?? '')
	const [query, setQuery] = useState(params.get('q') ?? '')
	const [open, setOpen] = useState(false)

	// Kept in the address bar without a navigation, so a filtered view can be shared.
	const sync = (next: { kind?: ExploreKind | null; area?: string; q?: string }) => {
		const state = { kind, area, q: query, ...next }
		const url = new URLSearchParams()
		if (state.kind) url.set('kind', state.kind)
		if (state.area) url.set('area', state.area)
		if (state.q.trim()) url.set('q', state.q.trim())
		const search = url.toString()
		window.history.replaceState(null, '', `${window.location.pathname}${search ? `?${search}` : ''}`)
	}

	const shown = useMemo(() => {
		const words = fold(query).split(/\s+/).filter(Boolean)
		return places.filter((p) => {
			if (kind && p.kind !== kind && !p.also.includes(kind)) return false
			if (area && p.area !== area) return false
			if (!words.length) return true
			const hay = fold(`${p.name} ${p.municipality} ${p.areaName} ${p.kindLabel} ${p.summary}`)
			return words.every((w) => hay.includes(w))
		})
	}, [places, kind, area, query])

	const pop = open && !!query.trim()
	const groups = new Map<string, CardPlace[]>()
	if (pop) for (const p of shown) groups.set(p.kindLabel, [...(groups.get(p.kindLabel) ?? []), p])

	const counts = useMemo(() => {
		const out: Partial<Record<ExploreKind, number>> = {}
		for (const p of places) if (!area || p.area === area) for (const k of [p.kind, ...p.also]) out[k] = (out[k] ?? 0) + 1
		return out
	}, [places, area])


	return (
		<div>
			{/* ---- The header in the Discover look (user decision): the region's photographs turning under the navigation, the
			    words centred over them, and the search as a white pill with the area beside it. ---- */}
			<PageHero photos={photos} kicker={hero.kicker} title={hero.title} lede={hero.lede} center>
				<form
					role='search'
					data-pop={pop || undefined}
					onSubmit={(e) => {
						e.preventDefault()
						setOpen(false)
					}}
					onFocus={() => setOpen(true)}
					onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
					onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
					className='relative z-10 mx-auto mt-9 w-full max-w-2xl'
				>
					<span className='flex h-16 items-center gap-3 rounded-full bg-white pl-6 pr-2 text-[#191713] shadow-[0_24px_48px_-24px_rgba(0,0,0,0.7)]'>
						<MagnifyingGlassIcon size={20} className='shrink-0 text-[#5c574c]' aria-hidden='true' />
						<label htmlFor='travel-search' className='sr-only'>
							Search places
						</label>
						<input
							id='travel-search'
							type='search'
							autoComplete='off'
							value={query}
							onChange={(e) => {
								setQuery(e.target.value)
								sync({ q: e.target.value })
							}}
							placeholder='A place, a town, an island, a mosque…'
							className='min-w-0 flex-1 bg-transparent text-[1rem] outline-none placeholder:text-[#6d675a] [&::-webkit-search-cancel-button]:hidden'
						/>
						{query ? (
							<button
								type='button'
								onClick={() => {
									setQuery('')
									sync({ q: '' })
								}}
								aria-label='Clear the search'
								className='grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-[#5c574c] hover:bg-[#f1ede6]'
							>
								<XIcon size={15} weight='bold' aria-hidden='true' />
							</button>
						) : null}
						<label htmlFor='travel-area' className='sr-only'>
							Area
						</label>
						{/* The area as a grey pill inside the white one; its arrow drawn, inset like the glass opposite. */}
						<span className='relative flex h-12 w-40 shrink-0 items-center rounded-full bg-[#f1ede6] sm:w-56'>
							<select
								id='travel-area'
								value={area}
								onChange={(e) => {
									setArea(e.target.value)
									sync({ area: e.target.value })
								}}
								className='h-full w-full cursor-pointer appearance-none rounded-full bg-transparent pl-5 pr-10 text-[0.875rem] font-medium text-[#191713] outline-none'
							>
								<option value=''>All areas</option>
								{areas.map((a) => (
									<option key={a.slug} value={a.slug}>
										{a.name}
									</option>
								))}
							</select>
							<CaretDownIcon size={15} weight='bold' className='pointer-events-none absolute right-4 text-[#5c574c]' aria-hidden='true' />
						</span>
					</span>
					{/* The matches float under the box as you type, grouped by kind (user decision); the cards below follow too. */}
					{pop ? (
						<div className='absolute inset-x-0 top-full mt-3 max-h-[min(30rem,62svh)] overflow-y-auto rounded-[1.5rem] bg-white p-2 text-left text-[#191713] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.6)] [scrollbar-width:thin]'>
							{groups.size ? (
								<>
									{[...groups].map(([label, ps]) => (
										<section key={label} className='py-1.5'>
											<h2 className='px-4 pb-1 pt-2 font-[family-name:var(--font-display)] text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-[#8a2418]'>{label}</h2>
											<ul>
												{ps.slice(0, 4).map((p) => (
													<li key={p.slug}>
														<Link href={`/places/${p.slug}`} className='block rounded-xl px-4 py-2 hover:bg-[#f1ede6] focus:bg-[#f1ede6] focus:outline-none'>
															<span className='block truncate text-[0.9375rem] font-semibold leading-6'>{p.name}</span>
															<span className='block truncate text-[0.78125rem] text-[#5c574c]'>
																{p.municipality}, {p.areaName}
															</span>
														</Link>
													</li>
												))}
											</ul>
										</section>
									))}
									<button
										type='button'
										onClick={() => {
											setOpen(false)
											document.getElementById('places')?.scrollIntoView({ behavior: 'smooth' })
										}}
										className='mt-1 flex w-full cursor-pointer items-center justify-end gap-1.5 rounded-xl border-t border-[#ece7dd] px-4 py-3 text-[0.8125rem] font-semibold text-[#8a2418] hover:bg-[#f1ede6]'
									>
										All {shown.length} {shown.length === 1 ? 'place' : 'places'} <ArrowDownIcon size={13} weight='bold' aria-hidden='true' />
									</button>
								</>
							) : (
								<p className='px-4 py-3 text-[0.875rem] text-[#5c574c]'>No places match.</p>
							)}
						</div>
					) : null}
				</form>
				{WAYS_IN.length ? (
					<nav aria-label='Plan the trip' className='mt-6 flex flex-wrap justify-center gap-2'>
						{WAYS_IN.map(({ href, label, icon: Glyph }) => (
							<Link key={href} href={href} className='dv-btn dv-btn-glass !px-4 !py-2 !text-[0.8125rem]'>
								<Glyph size={14} weight='bold' aria-hidden='true' /> {label}
							</Link>
						))}
					</nav>
				) : null}
			</PageHero>

			{/* ---- The categories (user decision: the earlier bar kept) ---- */}
			<div className='sticky top-[var(--sticky-top,0px)] z-20 border-b border-[var(--rule)] bg-[var(--paper)] transition-[top] duration-300'>
				<div className='bb-container flex items-center gap-6'>
					{/* Centred on the page where they fit, scrolling from the left where they do not (user decision). */}
					<div data-drag-scroll className='-mb-px flex min-w-0 flex-1 gap-9 overflow-x-auto pt-5 [scrollbar-width:none] lg:justify-center lg:gap-12 [&::-webkit-scrollbar]:hidden'>
						{[{ key: null as ExploreKind | null, label: 'All' }, ...kinds].map((k) => {
							const Glyph = k.key ? KIND_ICON[k.key] : SquaresFourIcon
							const active = kind === k.key
							const empty = k.key ? !counts[k.key] : false
							return (
								<button
									key={k.label}
									type='button'
									aria-pressed={active}
									disabled={empty}
									onClick={() => {
										setKind(k.key)
										sync({ kind: k.key })
									}}
									className={`flex shrink-0 cursor-pointer flex-col items-center gap-2 border-b-2 pb-3 font-[family-name:var(--font-display)] text-[0.59375rem] font-semibold uppercase tracking-[0.14em] transition disabled:cursor-default disabled:opacity-30 ${
										active ? 'border-[var(--accent)] text-[var(--ink)]' : 'border-transparent text-[var(--ink-3)] hover:border-[var(--rule)] hover:text-[var(--ink)]'
									}`}
								>
									<Glyph size={22} weight='duotone' className={active ? 'text-[var(--accent)]' : ''} aria-hidden='true' />
									{k.label}
								</button>
							)
						})}
					</div>
				</div>
			</div>

			{/* ---- The places ---- */}
			<section id='places' className='bb-container scroll-mt-28 pb-24 pt-14 lg:pb-32 lg:pt-16'>
				{/* The count is not shown (user decision); a screen reader still hears it change. */}
				<p aria-live='polite' className='sr-only'>
					{shown.length} of {places.length} places
				</p>
				{shown.length ? (
					<div className='grid grid-cols-1 gap-x-8 gap-y-12 lg:gap-x-[48px] lg:gap-y-14 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'>
						{shown.map((p, i) => (
							<ExploreCard key={p.slug} place={p} priority={i < 4} />
						))}
					</div>
				) : (
					<div className='py-24 text-center'>
						<p className='!font-[family-name:var(--font-display)] text-[1.25rem] font-extrabold tracking-[-0.02em] text-[var(--ink)]'>No places match</p>
						<p className='mt-2 text-[0.875rem] text-[var(--ink-3)]'>Try another word, or clear the area and the category.</p>
					</div>
				)}
			</section>
		</div>
	)
}
