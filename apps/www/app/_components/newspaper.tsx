'use client'

import {
	ArrowRightIcon,
	ArrowUpRightIcon,
	BankIcon,
	BriefcaseIcon,
	ChartLineUpIcon,
	CloudLightningIcon,
	FirstAidKitIcon,
	FlagIcon,
	GlobeHemisphereEastIcon,
	MagnifyingGlassIcon,
	MapTrifoldIcon,
	ShieldCheckIcon,
	TrophyIcon,
	UsersThreeIcon,
	XIcon,
	type Icon,
} from '@phosphor-icons/react'
import { useDeferredValue, useMemo, useRef, useState } from 'react'
import type { Paper, Story } from '../_lib/news'

/* ============================================================
   The news as a newspaper (user decision, 7 December 2026: "like a
   newspaper, where categorized", after biasd.news; "Bangsamoro first,
   then national"). A front page: the region's lead story with the most
   outlets behind it, its top stories and the latest, then a block a desk,
   then the national sections. Every desk and section is a tab with its
   whole list, and the search reads both halves. The same paper is the
   /news page and the dialog any page opens with #news.
   ============================================================ */

const ICON: Record<string, Icon> = {
	Government: BankIcon,
	'Peace & order': ShieldCheckIcon,
	Economy: ChartLineUpIcon,
	'Health & education': FirstAidKitIcon,
	Disasters: CloudLightningIcon,
	Communities: UsersThreeIcon,
	Nation: FlagIcon,
	Business: BriefcaseIcon,
	World: GlobeHemisphereEastIcon,
	Sports: TrophyIcon,
	Regions: MapTrifoldIcon,
}
const DESKS = ['Government', 'Peace & order', 'Economy', 'Health & education', 'Disasters', 'Communities']
const SECTIONS = ['Nation', 'Business', 'World', 'Sports', 'Regions']

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const outlets = (s: Story) => s.also.length + 1

/** An outlet's picture; when it does not load, the block it sits in closes up around the text. */
function Pic({ s, className }: { s: Story; className: string }) {
	const [failed, setFailed] = useState(false)
	if (!s.image || failed) return null
	return (
		<a href={s.url} target='_blank' rel='noreferrer' tabIndex={-1} aria-hidden='true' className={`block overflow-hidden bg-[var(--paper-2)] ${className}`}>
			{/* eslint-disable-next-line @next/next/no-img-element */}
			<img src={s.image} alt='' loading='lazy' referrerPolicy='no-referrer' onError={() => setFailed(true)} className='size-full object-cover' />
		</a>
	)
}

function Kicker({ s }: { s: Story }) {
	return <p className='text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-[var(--accent)]'>{s.desk}</p>
}

/** Who ran it and when: the outlet, the time, and how many outlets carried it where more than one did. */
function Meta({ s }: { s: Story }) {
	return (
		<p className='mt-1.5 text-[0.75rem] text-[var(--ink-3)]'>
			<span className='font-semibold text-[var(--ink-2)]'>{s.source}</span> · {s.when}
			{s.also.length ? <span className='font-semibold text-[var(--ink-2)]'> · {outlets(s)} outlets</span> : null}
		</p>
	)
}

function Headline({ s, size = 'text-[0.9375rem]' }: { s: Story; size?: string }) {
	return (
		<a href={s.url} target='_blank' rel='noreferrer' className={`block font-bold leading-snug tracking-[-0.01em] text-[var(--ink)] hover:text-[var(--accent)] ${size}`}>
			{s.title}
		</a>
	)
}

/** A heading over a column or block, as the day headings are: the desk's icon in crimson on a light crimson ground, its name, a thin rule, and
    its "More" a pill on the right (links on the right, every app). */
function Head({ label, more }: { label: string; more?: () => void }) {
	const I = ICON[label]
	return (
		<div className='flex items-center justify-between gap-3 border-b border-[var(--rule)] pb-4'>
			<h3 className='flex items-center gap-3'>
				{I ? (
					<span className='grid size-9 shrink-0 place-items-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]'>
						<I size={18} weight='bold' aria-hidden='true' />
					</span>
				) : null}
				<span className='font-[family-name:var(--font-display)] text-[1.125rem] font-extrabold tracking-[-0.02em] text-[var(--ink)]'>{label}</span>
			</h3>
			{more ? (
				<button type='button' onClick={more} className='inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-[var(--paper-2)] px-3 py-1 text-[0.75rem] font-semibold text-[var(--ink-2)] transition hover:bg-[var(--accent-fill)] hover:text-white'>
					More <ArrowRightIcon size={12} weight='bold' aria-hidden='true' />
				</button>
			) : null}
		</div>
	)
}

/** A desk or section on the front page: its first story with a picture, then three headlines. */
function Block({ label, list, more, shown }: { label: string; list: Story[]; more: () => void; shown: Set<string> }) {
	const rest = list.filter((s) => !shown.has(s.key))
	if (!rest.length) return null
	const lead = rest.find((s) => s.image) ?? rest[0]!
	const others = rest.filter((s) => s !== lead).slice(0, 3)
	return (
		<section>
			<Head label={label} more={more} />
			<article className='mt-6'>
				<Pic s={lead} className='mb-3 aspect-[16/10] rounded-xl' />
				<Headline s={lead} size='text-[1.0625rem]' />
				<Meta s={lead} />
			</article>
			<ul className='mt-1'>
				{others.map((s) => (
					<li key={s.key} className='border-t border-[var(--rule)] py-5 first:mt-3'>
						<Headline s={s} size='text-[0.875rem]' />
						<Meta s={s} />
					</li>
				))}
			</ul>
		</section>
	)
}

/** A story in a desk's or a search's grid (user decision: columns, not a list): the picture on top, the teaser cut to
    four lines, every other outlet that ran it at the foot. */
function Card({ s }: { s: Story }) {
	return (
		<li className='flex min-w-0 flex-col'>
			<Pic s={s} className='mb-4 aspect-[16/10] rounded-xl' />
			<Kicker s={s} />
			<div className='mt-1.5'>
				<Headline s={s} size='text-[1.0625rem]' />
			</div>
			{s.summary ? <p className='mt-2 line-clamp-4 text-[0.875rem] leading-[1.65] text-[var(--ink-2)]'>{s.summary}</p> : null}
			<p className='mt-3 text-[0.75rem] text-[var(--ink-3)]'>
				<span className='font-semibold text-[var(--ink-2)]'>{s.source}</span> · {s.time ?? s.when}
			</p>
			{s.also.length ? (
				<p className='mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-1.5 text-[0.75rem]'>
					<span className='mr-0.5 text-[var(--ink-3)]'>Also in</span>
					{s.also.map((a) => (
						<a key={a.url} href={a.url} target='_blank' rel='noreferrer' className='inline-flex items-center gap-1 rounded-full border border-[var(--rule)] px-2 py-0.5 font-semibold text-[var(--ink-2)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]'>
							{a.source} <ArrowUpRightIcon size={9} weight='bold' aria-hidden='true' />
						</a>
					))}
				</p>
			) : null}
		</li>
	)
}

/** A piece of a story's Manila date, the same on the server and in the browser. */
const part = (s: Story, o: Intl.DateTimeFormatOptions) => (s.at ? new Date(s.at).toLocaleDateString('en-PH', { ...o, timeZone: 'Asia/Manila' }) : '')

/** A desk's or a search's stories, a day to a heading, in columns. */
function List({ stories, empty }: { stories: Story[]; empty: string }) {
	const days = new Map<string, Story[]>()
	for (const s of stories) days.set(s.day, [...(days.get(s.day) ?? []), s])
	if (!stories.length) return <p className='py-16 text-[0.9375rem] text-[var(--ink-3)]'>{empty}</p>
	return (
		<div className='grid gap-20 py-12'>
			{[...days].map(([label, list]) => (
				<div key={label}>
					{/* The day as a dateline: its number large in crimson, the weekday and month beside it, the count on the right. */}
					<div className='flex items-end justify-between gap-4 border-b border-[var(--rule)] pb-4'>
						<h3 className='flex items-center gap-3.5'>
							<span className='num font-[family-name:var(--font-display)] text-[2.75rem] font-extrabold leading-none tracking-[-0.05em] text-[var(--accent)]'>{part(list[0]!, { day: 'numeric' })}</span>
							<span className='leading-tight'>
								<span className='block text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-[var(--ink-3)]'>{part(list[0]!, { weekday: 'long' })}</span>
								<span className='block font-[family-name:var(--font-display)] text-[1.125rem] font-extrabold tracking-[-0.02em] text-[var(--ink)]'>{part(list[0]!, { month: 'long', year: 'numeric' })}</span>
							</span>
							<span className='sr-only'>{label}</span>
						</h3>
						<span className='shrink-0 rounded-full bg-[var(--paper-2)] px-3 py-1 text-[0.75rem] font-semibold text-[var(--ink-2)]'>
							{list.length} {list.length === 1 ? 'story' : 'stories'}
						</span>
					</div>
					<ul className='mt-10 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3'>
						{list.map((s) => (
							<Card key={s.key} s={s} />
						))}
					</ul>
				</div>
			))}
		</div>
	)
}

function Front({ paper, go }: { paper: Paper; go: (tab: string) => void }) {
	const b = paper.bangsamoro
	// The top stories: the past 3 days' that more than one outlet ran, the most outlets first; then the outlets' own
	// articles, newest first. A radio station's Facebook posts stay in Latest and on their desks: most days they are
	// the newest thing, and the front page would be a feed of them.
	const since = b.length ? Date.parse(b[0]!.at) - 3 * 86_400_000 : 0
	const recent = b.filter((s) => Date.parse(s.at) > since)
	const top = [
		...recent.filter((s) => s.also.length).sort((x, y) => outlets(y) - outlets(x) || y.at.localeCompare(x.at)),
		...recent.filter((s) => !s.also.length && !s.url.includes('facebook.com')),
	]
	const lead = top.find((s) => s.image) ?? top[0]
	const cards = top.filter((s) => s !== lead && s.image).slice(0, 4)
	const shown = new Set([lead, ...cards].filter(Boolean).map((s) => s!.key))
	if (!lead) return <p className='py-16 text-[var(--ink-3)]'>No news yet this week.</p>
	return (
		<>
			<div className='grid gap-10 pt-12 lg:grid-cols-[17rem_minmax(0,1fr)_19rem] lg:gap-12 xl:gap-14 xl:grid-cols-[20rem_minmax(0,1fr)_22rem]'>
				{/* The lead and the three under it. */}
				<div className='lg:col-start-2 lg:row-start-1'>
					<article>
						<Pic s={lead} className='mb-4 aspect-[16/9] rounded-2xl' />
						<Kicker s={lead} />
						<a href={lead.url} target='_blank' rel='noreferrer' className='mt-2 block font-[family-name:var(--font-display)] text-[clamp(1.5rem,2.6vw,2.125rem)] font-extrabold leading-[1.12] tracking-[-0.03em] text-[var(--ink)] hover:text-[var(--accent)]'>
							{lead.title}
						</a>
						{lead.summary ? <p className='mt-3 text-[0.9375rem] leading-[1.7] text-[var(--ink-2)]'>{lead.summary}</p> : null}
						<Meta s={lead} />
						{lead.also.length ? (
							<p className='mt-2 text-[0.75rem] text-[var(--ink-3)]'>
								Also in{' '}
								{lead.also.map((a, i) => (
									<span key={a.url}>
										{i ? ', ' : ''}
										<a href={a.url} target='_blank' rel='noreferrer' className='font-semibold text-[var(--ink-2)] underline decoration-[var(--rule)] underline-offset-2 hover:text-[var(--accent)]'>
											{a.source}
										</a>
									</span>
								))}
							</p>
						) : null}
					</article>
					{cards.length ? (
						<div className='mt-8 grid gap-8 border-t border-[var(--rule)] pt-6 sm:grid-cols-2'>
							{cards.map((s) => (
								<article key={s.key}>
									<Pic s={s} className='mb-3 aspect-[3/2] rounded-xl' />
									<Kicker s={s} />
									<div className='mt-1'>
										<Headline s={s} />
									</div>
									<Meta s={s} />
								</article>
							))}
						</div>
					) : null}
				</div>

				{/* Top stories, numbered, by how many outlets ran them. */}
				<section className='lg:col-start-1 lg:row-start-1 lg:border-r lg:border-[var(--rule)] lg:pr-12 xl:pr-14'>
					<Head label='Top stories' />
					<ol className='mt-3'>
						{top.slice(0, 7).map((s, i) => (
							<li key={s.key} className='grid grid-cols-[1.5rem_minmax(0,1fr)] gap-2 border-b border-[var(--rule)] py-5 last:border-b-0'>
								<span className='font-[family-name:var(--font-display)] text-[1.25rem] font-extrabold leading-none text-[var(--ink-mute)]'>{i + 1}</span>
								<div>
									<Kicker s={s} />
									<div className='mt-1'>
										<Headline s={s} size='text-[0.875rem]' />
									</div>
									<Meta s={s} />
								</div>
							</li>
						))}
					</ol>
				</section>

				{/* The latest, by the clock. */}
				<section className='lg:col-start-3 lg:row-start-1 lg:border-l lg:border-[var(--rule)] lg:pl-12 xl:pl-14'>
					<Head label='Latest' />
					<ul className='mt-3'>
						{b.slice(0, 9).map((s) => (
							<li key={s.key} className='grid grid-cols-[4.25rem_minmax(0,1fr)] gap-2 border-b border-[var(--rule)] py-5 last:border-b-0'>
								<span className='pt-0.5 text-[0.75rem] font-semibold text-[var(--ink-3)]'>{s.when}</span>
								<div>
									<Headline s={s} size='text-[0.875rem]' />
									<p className='mt-1 text-[0.75rem] text-[var(--ink-3)]'>{s.source}</p>
								</div>
							</li>
						))}
					</ul>
				</section>
			</div>

			{/* The region's desks. */}
			<div className='mt-12 grid gap-x-14 gap-y-16 border-t border-[var(--rule)] pt-12 md:grid-cols-2 lg:grid-cols-3'>
				{DESKS.map((d) => (
					<Block key={d} label={d} list={b.filter((s) => s.desk === d)} more={() => go(d)} shown={shown} />
				))}
			</div>

			{/* The national pages, after the region's. */}
			{paper.national.length ? (
				<div className='mt-20 border-t-4 border-double border-[var(--ink)] pt-10'>
					<h2 className='font-[family-name:var(--font-display)] text-[clamp(1.375rem,2.2vw,1.75rem)] font-extrabold tracking-[-0.03em]'>The nation and the world</h2>
					<p className='mt-1 text-[0.875rem] text-[var(--ink-3)]'>From the outlets’ own pages, the past 2 days.</p>
					<div className='mt-8 grid gap-x-12 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5'>
						{SECTIONS.map((s) => (
							<Block key={s} label={s} list={paper.national.filter((x) => x.desk === s)} more={() => go(s)} shown={shown} />
						))}
					</div>
				</div>
			) : null}
		</>
	)
}

export function Newspaper({ paper, onClose }: { paper: Paper; onClose?: () => void }) {
	const [tab, setTab] = useState('Front page')
	const [q, setQ] = useState('')
	const query = useDeferredValue(q)
	const top = useRef<HTMLDivElement>(null)
	const all = useMemo(() => [...paper.bangsamoro, ...paper.national], [paper])
	const count = (d: string) => all.filter((s) => s.desk === d).length
	const found = useMemo(() => {
		const words = fold(query).split(/\s+/).filter(Boolean)
		if (!words.length) return null
		return all.filter((s) => {
			const text = fold([s.title, s.summary, s.source, s.desk, ...s.also.map((a) => a.source)].join(' '))
			return words.every((w) => text.includes(w))
		})
	}, [all, query])
	const go = (t: string) => {
		setTab(t)
		setQ('')
		top.current?.scrollIntoView({ block: 'start' })
	}
	const date = paper.bangsamoro[0]?.day ?? ''

	const tabButton = (t: string) => (
		<button
			key={t}
			type='button'
			onClick={() => go(t)}
			aria-pressed={tab === t && !found}
			className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[0.8125rem] font-semibold transition ${tab === t && !found ? 'bg-[var(--accent-fill)] text-white' : 'text-[var(--ink-2)] hover:bg-[var(--paper-2)] hover:text-[var(--accent)]'}`}
		>
			{t}
			{t !== 'Front page' ? <span className={`text-[0.6875rem] ${tab === t && !found ? 'text-white/90' : 'text-[var(--ink-mute)]'}`}>{count(t)}</span> : null}
		</button>
	)

	return (
		<div ref={top} className='scroll-mt-0'>
			{/* The masthead on the site's crimson (user decision: "a touch of primary"), white words on --accent-fill so they
			    keep 4.5 to 1 in both themes; the tabs under it on paper, the open one crimson too. The masthead scrolls
			    away; the tabs stay on top (user decision). */}
			<header>
				<div className='bg-[var(--accent-fill)] text-white'>
					<div className='bb-container flex items-center gap-4 py-4 sm:py-5'>
						<div className='min-w-0 flex-1'>
							<p className='text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-white/90'>{date}</p>
							<h2 className='font-[family-name:var(--font-display)] text-[1.625rem] font-extrabold leading-tight tracking-[-0.03em] sm:text-[2rem]'>Latest news</h2>
						</div>
						<label className='hidden h-11 w-full max-w-sm items-center gap-2.5 rounded-full bg-white px-4 text-[#191713] shadow-[0_10px_30px_-14px_rgba(0,0,0,0.5)] sm:flex'>
							<MagnifyingGlassIcon size={17} className='shrink-0 text-[#5c574c]' aria-hidden='true' />
							<span className='sr-only'>Search the news</span>
							<input type='search' value={q} onChange={(e) => setQ(e.target.value)} placeholder='A town, a name, an outlet…' autoComplete='off' className='min-w-0 flex-1 bg-transparent text-[0.875rem] outline-none placeholder:text-[#6d675a] [&::-webkit-search-cancel-button]:hidden' />
							{q ? (
								<button type='button' onClick={() => setQ('')} aria-label='Clear the search' className='cursor-pointer text-[#5c574c] hover:text-[#191713]'>
									<XIcon size={14} weight='bold' aria-hidden='true' />
								</button>
							) : null}
						</label>
						{onClose ? (
							<button type='button' onClick={onClose} aria-label='Close the news' className='grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border border-white/40 text-white transition hover:bg-white/15'>
								<XIcon size={18} weight='bold' aria-hidden='true' />
							</button>
						) : null}
					</div>
					<label className='bb-container flex pb-4 sm:hidden'>
						<span className='flex h-11 w-full items-center gap-2.5 rounded-full bg-white px-4 text-[#191713]'>
							<MagnifyingGlassIcon size={17} className='shrink-0 text-[#5c574c]' aria-hidden='true' />
							<span className='sr-only'>Search the news</span>
							<input type='search' value={q} onChange={(e) => setQ(e.target.value)} placeholder='A town, a name, an outlet…' autoComplete='off' className='min-w-0 flex-1 bg-transparent text-[0.875rem] outline-none placeholder:text-[#6d675a]' />
						</span>
					</label>
				</div>
			</header>
			<nav aria-label='Sections of the news' className='sticky top-0 z-10 bg-[var(--paper)]/95 shadow-[0_1px_0_var(--rule)] backdrop-blur'>
					<div className='bb-container flex items-center gap-1 overflow-x-auto py-3 [scrollbar-width:none]'>
						{tabButton('Front page')}
						<span className='mx-2 h-5 w-px shrink-0 bg-[var(--rule)]' aria-hidden='true' />
						<span className='shrink-0 px-1 text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-[var(--accent)]'>Bangsamoro</span>
						{DESKS.map(tabButton)}
						{paper.national.length ? (
							<>
								<span className='mx-2 h-5 w-px shrink-0 bg-[var(--rule)]' aria-hidden='true' />
								<span className='shrink-0 px-1 text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-[var(--accent)]'>National</span>
								{SECTIONS.map(tabButton)}
							</>
						) : null}
					</div>
			</nav>

			<div className='bb-container pb-20' aria-live='polite'>
				{found ? (
					<>
						<p className='pt-8 text-[0.875rem] text-[var(--ink-3)]'>
							{found.length ? `${found.length} ${found.length === 1 ? 'story' : 'stories'} for “${query.trim()}”` : null}
						</p>
						<List stories={found} empty={`Nothing this week matches “${query.trim()}”.`} />
					</>
				) : tab === 'Front page' ? (
					<Front paper={paper} go={go} />
				) : (
					<List stories={all.filter((s) => s.desk === tab)} empty='Nothing here this week.' />
				)}
			</div>
		</div>
	)
}
