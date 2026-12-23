'use client'

import { ArrowUpRightIcon, BoatIcon, CalendarBlankIcon, CaretLeftIcon, HeartbeatIcon, MapPinIcon, StackIcon, TagIcon, CaretRightIcon, CarProfileIcon, CrosshairIcon, FireIcon, WarningIcon, WavesIcon, XIcon, type Icon } from '@phosphor-icons/react'
import { SearchField, Select, Skeleton } from '@betterbarmm/editorial'
import dynamic from 'next/dynamic'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ACCIDENT_TYPES, accidentDate, MAX_ZOOM, typeOf, type Accident, type AccidentType } from '../_lib/accidents'
import lake from '../../../../datasets/accidents/lake-lanao.json'
import outline from '../../../../datasets/accidents/barmm-outline.json'
import { AccidentChart } from './accident-chart'
import type { AccidentFeatures, Focus } from './accident-map-canvas'

/* ============================================================
   Filters, figures, map, list — one state

   The filters scope everything at once: the figures, the heat and the
   dots, the list of reports. The list is the map's table view and is
   rendered on the server with every source linked.

   The map itself opens as a full-screen dialog — a native <dialog>
   under showModal, so focus is trapped, Escape closes it and the page
   behind is inert without any of that written here. Down its left side
   sit the same filters, the chosen incident's details and a short list
   of what is on the map; the canvas fills the rest. The
   canvas is mounted only while the dialog is open: MapLibre wants a
   sized container and a window, and most readers never open it.
   ============================================================ */

const Canvas = dynamic(() => import('./accident-map-canvas'), {
	ssr: false,
	loading: () => <Skeleton className='h-full w-full rounded-none' />,
})

type Show = 'both' | 'heat' | 'points'

const figure = (n: number) => n.toLocaleString('en-PH')

/** Rows of the table a page holds. */
const PAGE = 20

/** "Kurinte, Datu Odin Sinsuat, Maguindanao del Norte" — a city that is its own province is named once. */
const place = (a: Accident) => [a.barangay, a.municipality !== a.province ? a.municipality : null, a.province].filter(Boolean).join(', ')

/** One glyph per kind, kept here rather than in the lib so the server page never loads the icon set. */
const ICONS: Record<AccidentType, Icon> = { road: CarProfileIcon, water: BoatIcon, flood: WavesIcon, fire: FireIcon, shooting: CrosshairIcon, other: WarningIcon }

/** The kind's glyph in the kind's colour — the swatch, with a shape. */
function KindIcon({ type, size = 13 }: { type: AccidentType; size?: number }) {
	const t = typeOf(type)
	const Icon = ICONS[t.id]
	return <Icon size={size} weight='fill' className='acc-icon' style={{ color: `var(--acc-${t.id})` }} aria-hidden='true' />
}

/** A column heading in the registry's table voice: small capitals; figures right-aligned over their numbers. */
function Th({ children, numeric = false, wide = false, className = '' }: { children: React.ReactNode; numeric?: boolean; wide?: boolean; className?: string }) {
	return (
		<th
			scope='col'
			className={`py-3 text-[0.65625rem] font-semibold uppercase tracking-[0.1em] text-[var(--ink-3)] ${
				numeric ? 'w-px whitespace-nowrap pl-6 text-right sm:pl-10' : wide ? 'pr-8 text-left' : 'w-px whitespace-nowrap pr-8 text-left'
			} ${className}`}
		>
			{children}
		</th>
	)
}

/** Dead, injured, missing — only the figures the report gave. */
function Counts({ a, className = '' }: { a: Accident; className?: string }) {
	return (
		<dl className={`num flex gap-5 text-[0.75rem] ${className}`}>
			{(['deaths', 'injured', 'missing'] as const).map((key) =>
				a[key] ? (
					<div key={key}>
						<dd className='text-[0.9375rem] font-extrabold text-[var(--ink)]'>{figure(a[key] as number)}</dd>
						<dt className='font-mono text-[0.59375rem] uppercase tracking-[0.14em] text-[var(--ink-3)]'>{key}</dt>
					</div>
				) : null,
			)}
		</dl>
	)
}

function Sources({ a, sep = ' · ' }: { a: Accident; sep?: string }) {
	return (
		<>
			{a.sources.map((s, i) => (
				<span key={s.url}>
					{i ? sep : ''}
					<a
						href={s.url}
						target='_blank'
						rel='noreferrer'
						title={s.title || undefined}
						className='inline-flex items-center gap-0.5 underline decoration-[var(--rule)] underline-offset-4 hover:text-[var(--accent)] hover:decoration-[var(--accent)]'
					>
						{s.outlet}
						<ArrowUpRightIcon className='size-3' weight='bold' aria-hidden='true' />
					</a>
				</span>
			))}
		</>
	)
}

/** Said of a record the rules added from the news, until an editor has read the story. */
function Unchecked({ a }: { a: Accident }) {
	return a.auto ? <p className='mt-2 text-[0.75rem] font-semibold leading-[1.6] text-[var(--ink-2)]'>Added automatically from the news. Not yet checked by an editor, so open the report for the details.</p> : null
}

/** The chosen incident, in the dialog's left column. */
function Details({ a, onClose }: { a: Accident; onClose: () => void }) {
	const t = typeOf(a.type)
	return (
		<article className='bg-[var(--paper)] p-5 sm:p-6'>
			<div className='flex items-start justify-between gap-3'>
				<p className='flex flex-wrap items-center gap-2 font-[family-name:var(--font-display)] text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-[var(--ink-3)]'>
					<KindIcon type={a.type} />
					{t.label}
					{a.kind && a.kind.toLowerCase() !== t.label.toLowerCase() ? <span className='text-[var(--ink-mute)]'>· {a.kind}</span> : null}
					<span className='text-[var(--ink-mute)]'>· {accidentDate(a.date)}</span>
				</p>
				<button
					type='button'
					onClick={onClose}
					aria-label='Close details'
					className='-mr-2 -mt-2 inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--ink-3)] transition hover:bg-[var(--paper-2)] hover:text-[var(--ink)]'
				>
					<XIcon size={14} weight='bold' aria-hidden='true' />
				</button>
			</div>
			<h3 className='mt-2.5 font-[family-name:var(--font-display)] text-[1.125rem] font-bold leading-snug tracking-[-0.02em]'>{a.title}</h3>
			<p className='mt-1 text-[0.78125rem] text-[var(--ink-2)]'>{place(a)}</p>
			{a.deaths || a.injured || a.missing ? <Counts a={a} className='mt-4 rounded-xl bg-[color-mix(in_srgb,var(--paper-2)_60%,var(--paper))] px-4 py-3' /> : null}
			{a.image ? (
				<a href={a.image.href} target='_blank' rel='noreferrer' className='group/photo mt-3 block'>
					{/* The outlet's photo, hot-linked and credited — a thumbnail, not a reproduction. */}
					{/* eslint-disable-next-line @next/next/no-img-element */}
					<img src={a.image.url} alt='' loading='lazy' className='aspect-[16/9] w-full rounded-xl object-cover' />
					<span className='mt-1 block text-[0.65625rem] text-[var(--ink-mute)] group-hover/photo:text-[var(--ink-3)]'>Photo: {a.image.outlet}</span>
				</a>
			) : null}
			<p className='mt-3 text-[0.8125rem] leading-[1.6] text-[var(--ink-2)]'>{a.summary}</p>
			<p className='mt-3 text-[0.71875rem] leading-[1.7] text-[var(--ink-3)]'>
				{a.sources.length === 1 ? 'Source: ' : 'Sources: '}
				<Sources a={a} sep=', ' />
			</p>
			<Unchecked a={a} />
			{a.placed !== 'barangay' ? (
				<p className='mt-2 text-[0.65625rem] leading-[1.6] text-[var(--ink-mute)]'>
					{a.municipality ? `Placed at the centre of ${a.municipality}; the report names no closer spot.` : `The report names no town, so the dot stands faintly at ${a.province}'s main town.`}
				</p>
			) : null}
		</article>
	)
}

type Ring = number[][]
const LAND: Ring[][] = outline.features.flatMap((f) => (f.geometry.type === 'MultiPolygon' ? (f.geometry.coordinates as Ring[][]) : [f.geometry.coordinates as Ring[]]))
const LAKE = lake.geometry.coordinates[0] as Ring

/** Even-odd ray cast: is the point inside the ring? */
function within([x, y]: [number, number], ring: Ring) {
	let inside = false
	for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
		const [xi, yi] = ring[i]!, [xj, yj] = ring[j]!
		if (yi! > y !== yj! > y && x < ((xj! - xi!) * (y - yi!)) / (yj! - yi!) + xi!) inside = !inside
	}
	return inside
}
/** On the region's land: inside its outline (which leaves out the sea) and out of Lake Lanao (which it does not). */
const onLand = (p: [number, number]) => !within(p, LAKE) && LAND.some(([outer, ...holes]) => within(p, outer!) && !holes.some((h) => within(p, h)))

/** A dot's radius in pixels at MAX_ZOOM, as the canvas draws it: 3.5 + 0.5 a death at zoom 5, 6 + 1.4 a death at 11. */
const dotRadius = (a: Accident) => {
	const d = Math.min(a.deaths ?? 0, 12)
	const t = (MAX_ZOOM - 5) / 6
	return 3.5 + 0.5 * d + t * (2.5 + 0.9 * d)
}

/** Every dot set down where it stands clear of the ones before it at the map's closest zoom, by both their sizes and
    a pixel more: each starts at its own point and walks out a sunflower spiral until it is clear and on land (not the
    sea, not Lake Lanao). The surest go first — barangay, then town, then province — so they keep their exact place.
    Fixed on the ground, so a dot keeps its place at every zoom, and worked out over every incident, not the filtered
    few, so it keeps it whatever the filters say. */
function spread(incidents: Accident[]) {
	const rank = { barangay: 0, municipality: 1, province: 2 }
	const order = [...incidents].sort((a, b) => rank[a.placed] - rank[b.placed] || (a.id < b.id ? -1 : 1))
	// Metres in a pixel at MAX_ZOOM, at the region's latitude: MapLibre's 512-px tiles put 78,272 m in one at zoom 0.
	const metres = (78272 * Math.cos((7 * Math.PI) / 180)) / 2 ** MAX_ZOOM
	const placed: { x: number; y: number; r: number }[] = []
	const at = new Map<string, [number, number]>()
	for (const a of order) {
		const shrink = Math.cos((a.lat * Math.PI) / 180)
		const r = dotRadius(a)
		// The point as pixels at MAX_ZOOM, to measure clearance in.
		const px = (lon: number, lat: number) => ({ x: (lon * 111320 * shrink) / metres, y: (lat * 111320) / metres })
		const clear = (x: number, y: number) => placed.every((o) => Math.hypot(o.x - x, o.y - y) >= o.r + r + 1)
		let best: [number, number] = [a.lon, a.lat]
		// ponytail: up to 600 turns of 3 px each; a dot boxed in past that keeps its own point.
		for (let k = 0; k < 600; k++) {
			const step = (3 * Math.sqrt(k) * metres) / 111320
			const t = k * 2.39996 // the golden angle
			const q: [number, number] = [a.lon + (step * Math.cos(t)) / shrink, a.lat + step * Math.sin(t)]
			const { x, y } = px(q[0], q[1])
			if (clear(x, y) && (k === 0 || onLand(q))) {
				best = q
				break
			}
		}
		const { x, y } = px(best[0], best[1])
		placed.push({ x, y, r })
		at.set(a.id, best)
	}
	return at
}

export function AccidentMap({ incidents }: { incidents: Accident[] }) {
	const years = useMemo(() => [...new Set(incidents.map((a) => a.date.slice(0, 4)))].sort(), [incidents])
	const provinces = useMemo(() => [...new Set(incidents.map((a) => a.province))].sort(), [incidents])
	const at = useMemo(() => spread(incidents), [incidents])

	// One value each, '' for all. A new year or area in the data arrives in the
	// dropdown without anyone editing a list.
	const [query, setQuery] = useState('')
	const [page, setPage] = useState(1)
	// Opens on the latest year, the one a reader most likely came for; "All years" is one choice away.
	const [year, setYear] = useState(() => years[years.length - 1] ?? '')
	const [type, setType] = useState('')
	const [province, setProvince] = useState('')
	const [deadlyOnly, setDeadlyOnly] = useState(false)
	const [show, setShow] = useState<Show>('points')
	const [selectedId, setSelectedId] = useState<string | null>(null)
	const [focus, setFocus] = useState<Focus>(null)
	const [open, setOpen] = useState(false)
	const dialog = useRef<HTMLDialogElement>(null)
	const list = useRef<HTMLDivElement>(null)
	// Counts the asks to fly, so asking for the same incident twice flies twice.
	const asks = useRef(0)

	// `except` leaves one dimension open, so a dropdown's counts say what choosing each option would leave.
	const q = query.trim().toLowerCase()
	const matches = useCallback(
		(a: Accident, except?: 'year' | 'type' | 'province') =>
			(!q || `${a.title} ${a.summary} ${a.kind} ${place(a)}`.toLowerCase().includes(q)) &&
			(except === 'year' || !year || a.date.startsWith(year)) &&
			(except === 'type' || !type || a.type === type) &&
			(except === 'province' || !province || a.province === province) &&
			(!deadlyOnly || (a.deaths ?? 0) > 0),
		[q, year, type, province, deadlyOnly],
	)
	const filtered = useMemo(() => incidents.filter((a) => matches(a)), [incidents, matches])
	// The page is clamped rather than reset when a filter shortens the list, so no effect has to watch the filters.
	const pages = Math.max(1, Math.ceil(filtered.length / PAGE))
	const current = Math.min(page, pages)
	const shown = filtered.slice((current - 1) * PAGE, current * PAGE)

	const features = useMemo<AccidentFeatures>(
		() => ({
			type: 'FeatureCollection',
			features: filtered.map((a) => ({
				type: 'Feature',
				geometry: { type: 'Point', coordinates: at.get(a.id) ?? [a.lon, a.lat] },
				properties: {
					id: a.id,
					type: a.type,
					deaths: a.deaths ?? 0,
					placed: a.placed,
					// One incident counts for one; each death for half again, each injury a tenth, capped so one disaster does not wash out a province.
					// A dot parked on a province's centre adds nothing to the heat: a stack of them there would be a hotspot that is not.
					weight: a.placed === 'province' ? 0 : 1 + Math.min(a.deaths ?? 0, 20) * 0.5 + Math.min(a.injured ?? 0, 20) * 0.1,
				},
			})),
		}),
		[filtered, at],
	)

	const selected = useMemo(() => incidents.find((a) => a.id === selectedId) ?? null, [incidents, selectedId])
	// The dialog's list, a month to a group, newest first as the filtered list already runs.
	const months = useMemo(() => {
		const out: { key: string; title: string; items: Accident[] }[] = []
		for (const a of filtered) {
			const key = a.date.slice(0, 7)
			const last = out.at(-1)
			if (last && last.key === key) last.items.push(a)
			else out.push({ key, title: new Date(`${key}-01T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }), items: [a] })
		}
		return out
	}, [filtered])
	const onSelect = useCallback((id: string | null) => setSelectedId(id), [])
	// The chosen incident's card kept in view in the list, whether it was chosen there or on the map.
	useEffect(() => {
		if (selectedId) list.current?.querySelector(`[data-row="${CSS.escape(selectedId)}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
	}, [selectedId])

	const openMap = useCallback(() => {
		setOpen(true)
		dialog.current?.showModal()
	}, [])

	// `#map` opens the dialog — on arrival, and whenever the masthead's door
	// sets it — so the map can be linked to and opened from outside this
	// component. Deferred a frame on arrival: the dialog element has to
	// exist before showModal.
	useEffect(() => {
		const onHash = () => {
			if (window.location.hash === '#map') openMap()
		}
		const frame = requestAnimationFrame(onHash)
		window.addEventListener('hashchange', onHash)
		return () => {
			cancelAnimationFrame(frame)
			window.removeEventListener('hashchange', onHash)
		}
	}, [openMap])

	// The dialog scrolls; the page under it should not.
	useEffect(() => {
		if (!open) return
		const root = document.documentElement
		const previous = root.style.overflow
		root.style.overflow = 'hidden'
		return () => {
			root.style.overflow = previous
		}
	}, [open])

	// A row asked for this incident: choose it, fly there, and open the map if it is shut.
	const goTo = (a: Accident) => {
		setSelectedId(a.id)
		setFocus({ id: a.id, lon: a.lon, lat: a.lat, nonce: ++asks.current })
		if (!open) openMap()
	}

	const countBy = (key: (a: Accident) => string, except: 'year' | 'type' | 'province') => {
		const counts = new Map<string, number>()
		for (const a of incidents) if (matches(a, except)) counts.set(key(a), (counts.get(key(a)) ?? 0) + 1)
		return counts
	}
	const byYear = countBy((a) => a.date.slice(0, 4), 'year')
	const byType = countBy((a) => a.type, 'type')
	const byProvince = countBy((a) => a.province, 'province')

	// Drawn twice — on the page and in the dialog's header — off one state,
	// on the estate's own controls, each the width of its words and no more.
	// Only the dialog gets "Show", since the page has no heat or dots to
	// switch; and in the dialog the boxes go bare, a row of controls in a
	// header rather than a form.
	// In the map's header each filter is a pill with its icon (user decision); on the page they stay boxed.
	const pill = (plain: boolean, Glyph: Icon, node: React.ReactNode) =>
		plain ? (
			<span className='inc-filter'>
				<Glyph size={15} weight='duotone' aria-hidden='true' className='shrink-0 text-[var(--accent)]' />
				{node}
			</span>
		) : (
			node
		)
	const filters = (withShow: boolean, plain = false) => (
		<div className='@container'>
			<div className={`flex flex-wrap gap-3 ${plain ? 'items-center gap-x-5' : 'items-end justify-between'}`}>
				<div className={plain ? 'w-full @xl:w-72' : 'w-full @xl:w-96'}>
					<SearchField value={query} onChange={setQuery} placeholder='Title, place or kind' plain={plain} />
				</div>
				{/* In the dialog on a phone the controls keep to one line that scrolls sideways, so the map keeps the screen. */}
				<div
					className={
						plain
							? 'flex w-full items-center gap-x-5 overflow-x-auto pr-8 [mask-image:linear-gradient(to_right,#000_calc(100%-2.5rem),transparent)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&>*]:shrink-0 @xl:w-auto @xl:flex-wrap @xl:gap-y-2 @xl:overflow-visible @xl:pr-0 @xl:[mask-image:none]'
							: 'flex w-full flex-wrap gap-3 @xl:w-auto [&>*]:w-[calc(50%-0.375rem)] @xl:[&>*]:w-[8.5rem]'
					}
				>
				{pill(plain, CalendarBlankIcon, <Select label='Year' value={year} onChange={setYear} options={[['', 'All years'], ...years.map((y): [string, string] => [y, `${y} (${byYear.get(y) ?? 0})`])]} plain={plain} />)}
				{pill(plain, TagIcon, <Select label='Kind' value={type} onChange={setType} options={[['', 'All kinds'], ...ACCIDENT_TYPES.map((k): [string, string] => [k.id, `${k.label} (${byType.get(k.id) ?? 0})`])]} plain={plain} />)}
				{pill(plain, MapPinIcon, <Select label='Area' value={province} onChange={setProvince} options={[['', 'All areas'], ...provinces.map((p): [string, string] => [p, `${p} (${byProvince.get(p) ?? 0})`])]} plain={plain} />)}
				{pill(
					plain,
					HeartbeatIcon,
					<Select
						label='Casualties'
						value={deadlyOnly ? 'deadly' : ''}
						onChange={(v) => setDeadlyOnly(v === 'deadly')}
							plain={plain}
						options={[
							['', 'All incidents'],
							['deadly', 'With deaths only'],
						]}
					/>
				)}
				{withShow ? (
					pill(
						plain,
						StackIcon,
						<Select
							label='Show'
							value={show}
							onChange={(v) => setShow(v as Show)}
							plain={plain}
							options={[
								['both', 'Heat & dots'],
								['heat', 'Heat only'],
								['points', 'Dots only'],
							]}
						/>
					)
				) : null}
				</div>
			</div>
		</div>
	)

	return (
		<div>
			<div className='pb-6'>{filters(false)}</div>

			{/* The same incidents over time, under the same filters; a year's bar opens that year. */}
			<AccidentChart incidents={filtered} year={year} years={years} onYear={setYear} />

			{/* The table view: every incident on the map, newest first, with its
			    sources — drawn the way the registry's tables are drawn. */}
			<div className='mt-8 overflow-hidden rounded-[1.25rem] border border-[var(--rule)] bg-[var(--paper)] px-5 sm:px-7'>
			<table className='w-full border-collapse'>
				<caption className='sr-only'>Every incident on the map, newest first</caption>
				<thead>
					<tr className='border-b border-[var(--rule)]'>
						<Th className='hidden sm:table-cell'>Date</Th>
						<Th className='hidden md:table-cell'>Kind</Th>
						<Th wide>Incident</Th>
						<Th numeric className='hidden sm:table-cell'>Dead</Th>
						<Th numeric className='hidden sm:table-cell'>Injured</Th>
						<Th numeric className='hidden sm:table-cell'>Missing</Th>
					</tr>
				</thead>
				<tbody>
					{shown.map((a) => (
						<tr key={a.id} id={a.id} className='border-b border-[var(--rule-soft)] align-top transition-colors last:border-b-0 hover:bg-[color-mix(in_srgb,var(--paper-2)_55%,var(--paper))]'>
							<td className='num hidden w-px whitespace-nowrap py-3.5 pr-8 text-[0.8125rem] text-[var(--ink-2)] sm:table-cell'>{accidentDate(a.date)}</td>
							<td className='hidden w-px whitespace-nowrap py-3.5 pr-8 text-[0.8125rem] text-[var(--ink-2)] md:table-cell'>
								<span className='flex items-center gap-1.5'>
									<KindIcon type={a.type} />
									{a.kind || typeOf(a.type).label}
								</span>
							</td>
							<th scope='row' className='py-3.5 text-left font-normal sm:pr-8'>
								{/* On a phone the row is one column: the date and kind over the title, the figures under it. */}
								<p className='num mb-1 flex items-center gap-1.5 text-[0.75rem] text-[var(--ink-3)] sm:hidden'>
									<KindIcon type={a.type} />
									{accidentDate(a.date)}
								</p>
								<button
									type='button'
									onClick={() => goTo(a)}
									className='cursor-pointer text-left text-[0.9375rem] font-semibold leading-snug text-[var(--ink)] underline-offset-4 hover:text-[var(--accent)] hover:underline'
								>
									{a.title}
								</button>
								<p className='mt-0.5 text-[0.78125rem] text-[var(--ink-3)]'>{place(a)}</p>
								{a.deaths || a.injured || a.missing ? (
									<p className='num mt-1 text-[0.78125rem] font-semibold text-[var(--ink)] sm:hidden'>
										{[a.deaths && `${figure(a.deaths)} dead`, a.injured && `${figure(a.injured)} injured`, a.missing && `${figure(a.missing)} missing`].filter(Boolean).join(' · ')}
									</p>
								) : null}
								<p className='mt-2 hidden max-w-4xl text-[0.8125rem] leading-6 text-[var(--ink-2)] lg:block'>{a.summary}</p>
								<p className='mt-1.5 text-[0.75rem] leading-[1.7] text-[var(--ink-3)]'>
									<Sources a={a} />
								</p>
								<Unchecked a={a} />
							</th>
							{(['deaths', 'injured', 'missing'] as const).map((key) => (
								<td key={key} className='num hidden w-px whitespace-nowrap py-3.5 pl-6 text-right text-[0.8125rem] tabular-nums text-[var(--ink)] sm:table-cell sm:pl-10'>
									{a[key] ? figure(a[key] as number) : <span className='text-[var(--ink-mute)]'>–</span>}
								</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
			</div>
			{filtered.length === 0 ? <p className='py-10 text-center text-[0.84375rem] text-[var(--ink-3)]'>Nothing here matches these filters.</p> : null}
			{pages > 1 ? (
				<div className='mt-6 flex items-center justify-end gap-3 text-[0.8125rem] text-[var(--ink-3)]'>
					<button
						type='button'
						disabled={current <= 1}
						onClick={() => setPage(current - 1)}
						className='inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-[var(--rule)] transition hover:border-[var(--ink)] disabled:cursor-default disabled:opacity-40 disabled:hover:border-[var(--rule)]'
						aria-label='Previous page'
					>
						<CaretLeftIcon size={14} />
					</button>
					<span className='num'>
						Page {figure(current)} of {figure(pages)}
					</span>
					<button
						type='button'
						disabled={current >= pages}
						onClick={() => setPage(current + 1)}
						className='inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-[var(--rule)] transition hover:border-[var(--ink)] disabled:cursor-default disabled:opacity-40 disabled:hover:border-[var(--rule)]'
						aria-label='Next page'
					>
						<CaretRightIcon size={14} />
					</button>
				</div>
			) : null}

			<dialog
				ref={dialog}
				onClose={() => {
					setOpen(false)
					// Clear the hash on close, so the door's next click is a change again.
					if (window.location.hash === '#map') history.replaceState(null, '', window.location.pathname + window.location.search)
				}}
				aria-label='Interactive map'
				className='inc-map m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto bg-[var(--paper)] p-0 text-[var(--ink)] backdrop:bg-black/40 open:flex open:flex-col lg:overflow-hidden'
			>
				{/* The header is the filters, and the way out — on the dark ground, so it reads as the frame and the map as the page. */}
				{/* The header in the travel look (user decision: the map redesigned): light, the map's name on the left, the
				    filters as pills (globals.css, .inc-map-head), the way out a round button. */}
				<div className='inc-map-head flex shrink-0 items-center justify-between gap-4 border-b border-[var(--rule)] bg-[var(--paper)] px-4 py-3 lg:px-6'>
					<div className='hidden shrink-0 items-center gap-3 xl:flex'>
						<span className='grid size-10 place-items-center rounded-2xl bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] text-[var(--accent)]'>
							<WarningIcon size={20} weight='duotone' aria-hidden='true' />
						</span>
						<span>
							<span className='block font-[family-name:var(--font-display)] text-[1rem] font-bold leading-tight text-[var(--ink)]'>Incident Watch</span>
							<span className='block text-[0.75rem] text-[var(--ink-3)]'>Since 2019, from the news</span>
						</span>
					</div>
					<div className='min-w-0 flex-1 xl:pl-6'>{filters(true, true)}</div>
					<button
						type='button'
						onClick={() => dialog.current?.close()}
						aria-label='Close map'
						className='inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--rule)] text-[var(--ink-2)] transition hover:border-[var(--ink)] hover:text-[var(--ink)]'
					>
						<XIcon size={16} weight='bold' aria-hidden='true' />
					</button>
				</div>

				<div className='grid min-h-0 flex-1 lg:grid-cols-[26rem_minmax(0,1fr)]'>
					{/* The list on the left, a month to a group; the chosen incident floats over the map's corner. */}
					{/* The list in the travel look: the count large, a month to a heading, each incident a rounded card with its
					    kind's glyph on a tile of its colour; the chosen one ringed and kept in view. */}
					<div className='order-2 flex min-h-0 flex-col border-t border-[var(--rule)] bg-[#f6f3ee] dark:bg-[var(--paper-2)] lg:order-1 lg:border-r lg:border-t-0'>
						<div className='shrink-0 px-5 pb-3 pt-5'>
							<p className='num font-[family-name:var(--font-display)] text-[2.25rem] font-extrabold leading-none tracking-[-0.03em] text-[var(--ink)]'>{figure(filtered.length)}</p>
							<p className='mt-1 text-[0.8125rem] text-[var(--ink-3)]'>of {figure(incidents.length)} incidents on the map</p>
						</div>
						<div ref={list} className='min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-6 [scrollbar-width:thin] [scrollbar-color:rgb(0_0_0/0.25)_transparent]'>
							{months.map((m) => (
								<section key={m.key}>
									<h3 className='sticky top-0 z-10 flex items-center justify-between bg-[#f6f3ee] px-2 pb-2 pt-4 font-[family-name:var(--font-display)] text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)] dark:bg-[var(--paper-2)]'>
										{m.title}
										<span className='num rounded-full bg-[var(--paper)] px-2 py-0.5 text-[0.6875rem] text-[var(--ink-2)]'>{m.items.length}</span>
									</h3>
									<ul className='grid gap-2'>
										{m.items.map((a) => {
											const kind = typeOf(a.type)
											const here = a.id === selectedId
											return (
												<li key={a.id}>
													<button
														type='button'
														data-row={a.id}
														aria-current={here || undefined}
														onClick={() => goTo(a)}
														className={`flex w-full cursor-pointer items-start gap-3 rounded-2xl border bg-[var(--paper)] p-3.5 text-left transition ${
															here ? 'border-[var(--accent)] shadow-[0_14px_30px_-20px_rgba(0,0,0,0.5)]' : 'border-transparent hover:border-[var(--rule)] hover:shadow-[0_12px_26px_-22px_rgba(0,0,0,0.45)]'
														}`}
													>
														<span className='grid size-9 shrink-0 place-items-center rounded-xl' style={{ background: `color-mix(in srgb, var(--acc-${kind.id}) 14%, transparent)` }}>
															<KindIcon type={a.type} size={17} />
														</span>
														<span className='min-w-0 flex-1'>
															<span className='line-clamp-2 block text-[0.875rem] font-semibold leading-snug text-[var(--ink)]'>{a.title}</span>
															<span className='mt-1 block text-[0.75rem] text-[var(--ink-3)]'>
																{accidentDate(a.date)} · {a.municipality ?? a.province}
															</span>
														</span>
														{a.deaths ? (
															<span className='num shrink-0 rounded-full bg-[color-mix(in_srgb,#b23a2e_12%,transparent)] px-2 py-0.5 text-[0.6875rem] font-bold text-[#b23a2e] dark:text-[#f08a7e]'>
																{figure(a.deaths)} dead
															</span>
														) : null}
													</button>
												</li>
											)
										})}
									</ul>
								</section>
							))}
							{filtered.length === 0 ? <p className='px-2 py-10 text-center text-[0.84375rem] text-[var(--ink-3)]'>Nothing here matches these filters.</p> : null}
						</div>
					</div>
					<div className='relative order-1 h-[55dvh] min-h-0 lg:order-2 lg:h-auto'>
						{open ? <Canvas features={features} show={show} selectedId={selectedId} onSelect={onSelect} focus={focus} /> : null}
						{selected ? (
							<div className='absolute bottom-4 right-4 z-10 w-[23rem] max-w-[calc(100%-2rem)] max-h-[calc(100%-2rem)] overflow-y-auto rounded-[1.25rem] shadow-[0_30px_60px_-28px_rgba(0,0,0,0.55)] [scrollbar-width:thin]'>
								<Details a={selected} onClose={() => setSelectedId(null)} />
							</div>
						) : null}
					</div>
				</div>
			</dialog>
		</div>
	)
}
