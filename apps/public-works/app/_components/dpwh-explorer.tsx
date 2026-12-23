'use client'

import { RowsSkeleton, SkeletonLine } from '@betterbarmm/editorial'
import { FileTextIcon, MapPinIcon, TrophyIcon, VideoCameraIcon } from '@phosphor-icons/react/ssr'
import { useEffect, useState } from 'react'
import type { NationalWork } from '../_lib/dpwh'
import { SearchField, Select } from './controls'
import { KIND_TILE, KindTile } from './kind-icon'
import { LIST_CARD, ListBar, Pager } from './parts'

/* Every DPWH project in the region, filtered on the server and fetched a page at a time.
   A row opens onto its contract: who bid, who won, for how much against the budget, the dates and the papers. */

type Page = { count: number; total: number; ongoing: number; page: number; pages: number; rows: NationalWork[] }

const peso = (n: number) => (n >= 1e9 ? `₱${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `₱${(n / 1e6).toFixed(1)}M` : `₱${Math.round(n).toLocaleString('en-PH')}`)
const full = (n: number) => `₱${n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const longDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

const LGU = 'https://lgu.betterbarmm.com'
const DOCS: [keyof NationalWork['docs'], string][] = [
	['advertisement', 'Advertisement'],
	['noticeOfAward', 'Notice of award'],
	['contractAgreement', 'Contract'],
	['noticeToProceed', 'Notice to proceed'],
	['programOfWork', 'Program of work'],
	['engineeringDesign', 'Engineering design'],
]
const PLACED = { coordinates: 'its map point', name: 'the town its description names', both: 'its map point and its description' }

/* An opened row: the money as three figures, how far along it is, who it is and when, who bid, and its papers as chips —
   on a tinted card set in under the row's words, so it reads as the row opened rather than as the next row. */
function Detail({ w }: { w: NationalWork }) {
	const LBL = 'font-[family-name:var(--font-display)] text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-[var(--ink-3)]'
	const CHIP =
		'inline-flex items-center gap-1.5 rounded-full border border-[var(--rule)] bg-[var(--paper)] px-3 py-1.5 text-[0.8125rem] font-semibold text-[var(--ink)] no-underline transition hover:border-[color-mix(in_srgb,var(--ink)_45%,var(--rule))]'
	// The cost now shows only where it moved from the award by a peso or more: a centavo's rounding is not a change.
	const moved = w.cost != null && w.award != null && Math.abs(w.cost - w.award) >= 1
	const money = [
		w.abc != null ? { label: 'Approved budget', value: w.abc, note: null } : null,
		w.award != null ? { label: 'Awarded', value: w.award, note: w.abc ? `${((w.award / w.abc) * 100).toFixed(1)}% of the budget` : null } : null,
		moved || (w.award == null && w.cost)
			? { label: 'Contract cost now', value: w.cost!, note: moved ? `${peso(Math.abs(w.cost! - w.award!))} ${w.cost! > w.award! ? 'more' : 'less'} than awarded` : null }
			: null,
	].filter((m) => m !== null)
	const dates = (
		[
			['Advertised', w.advertised],
			['Started', w.start],
			[w.status === 'Completed' ? 'Completed' : 'Due', w.end],
		] as const
	).filter(([, d]) => d)
	const bidders = [...w.bidders].sort((x, y) => Number(y.won) - Number(x.won))
	const papers = DOCS.filter(([k]) => w.docs[k])
	return (
		<div className='mt-5 rounded-2xl border border-[var(--rule-soft)] bg-[var(--paper-2)] p-4 sm:ml-16 sm:p-6'>
			{money.length ? (
				<dl className={`grid gap-3 ${money.length === 3 ? 'sm:grid-cols-3' : money.length === 2 ? 'sm:grid-cols-2' : ''}`}>
					{money.map((m) => (
						<div key={m.label} className='rounded-xl border border-[var(--rule-soft)] bg-[var(--paper)] p-4'>
							<dt className={LBL}>{m.label}</dt>
							<dd className='num mt-1.5 font-[family-name:var(--font-display)] text-[1.125rem] font-extrabold leading-tight tracking-[-0.02em] text-[var(--ink)]'>{full(m.value)}</dd>
							{m.note ? <dd className='mt-1 text-[0.75rem] leading-5 text-[var(--ink-3)]'>{m.note}</dd> : null}
						</div>
					))}
				</dl>
			) : null}

			{w.status === 'On-Going' && w.progress != null ? (
				<div className='mt-5'>
					<div className='flex items-baseline justify-between'>
						<p className={LBL}>Progress</p>
						<p className='num text-[0.8125rem] font-semibold text-[var(--ink)]'>{Math.round(w.progress)}% done</p>
					</div>
					<div className='mt-2 h-2 overflow-hidden rounded-full bg-[var(--rule-soft)]' role='img' aria-label={`${Math.round(w.progress)}% done`}>
						<div className='h-full rounded-full bg-[var(--accent)]' style={{ width: `${Math.min(100, Math.max(0, w.progress))}%` }} />
					</div>
				</div>
			) : null}

			<div className='mt-6 grid gap-6 sm:grid-cols-2'>
				<dl className='space-y-4'>
					<div>
						<dt className={LBL}>Contract</dt>
						<dd className='mt-1 text-[0.875rem] leading-6 text-[var(--ink-2)]'>
							<span className='num font-semibold text-[var(--ink)]'>{w.id}</span>
							{w.funds ? <span className='block text-[0.8125rem] text-[var(--ink-3)]'>{w.funds}</span> : null}
						</dd>
					</div>
					<div>
						<dt className={LBL}>Implemented by</dt>
						<dd className='mt-1 text-[0.875rem] leading-6 text-[var(--ink)]'>
							{w.office}
							{w.region && w.region !== w.office ? `, ${w.region}` : ''}
						</dd>
					</div>
				</dl>
				{dates.length ? (
					<div>
						<p className={LBL}>Dates</p>
						{/* A short timeline: a dot a step, joined by a rule. */}
						<ol className='mt-2'>
							{dates.map(([label, d], i) => (
								<li key={label} className='relative flex gap-3 pb-3 last:pb-0'>
									{i < dates.length - 1 ? <span aria-hidden='true' className='absolute left-[5px] top-4 h-full w-px bg-[var(--rule)]' /> : null}
									<span aria-hidden='true' className={`relative mt-1.5 size-[11px] shrink-0 rounded-full border-2 ${i === dates.length - 1 ? 'border-[var(--accent)] bg-[var(--paper)]' : 'border-[var(--ink-3)] bg-[var(--ink-3)]'}`} />
									<p className='text-[0.875rem] leading-6 text-[var(--ink-2)]'>
										<span className='text-[var(--ink-3)]'>{label}</span> <span className='font-semibold text-[var(--ink)]'>{longDate(d!)}</span>
									</p>
								</li>
							))}
						</ol>
					</div>
				) : null}
			</div>

			{bidders.length ? (
				<div className='mt-6'>
					<p className={LBL}>{bidders.length === 1 ? 'One bidder' : `${bidders.length} bidders`}</p>
					<ul className='mt-2 divide-y divide-[var(--rule-soft)] overflow-hidden rounded-xl border border-[var(--rule-soft)] bg-[var(--paper)]'>
						{bidders.map((b) => (
							<li key={b.name} className='flex items-start gap-3 px-4 py-3 text-[0.8125rem] leading-5'>
								{b.won ? (
									<TrophyIcon size={16} weight='duotone' aria-hidden='true' className='mt-0.5 shrink-0 text-[var(--accent)]' />
								) : (
									<span aria-hidden='true' className='mt-[7px] ml-[5px] mr-[5px] size-1.5 shrink-0 rounded-full bg-[var(--rule)]' />
								)}
								<span className={`min-w-0 flex-1 ${b.won ? 'font-semibold text-[var(--ink)]' : 'text-[var(--ink-2)]'}`}>{b.name}</span>
								{b.won ? <span className='shrink-0 rounded-full bg-[var(--accent-fill)] px-2.5 py-0.5 text-[0.6875rem] font-semibold text-white'>Won</span> : null}
							</li>
						))}
					</ul>
				</div>
			) : null}

			<div className='mt-6'>
				<p className={LBL}>Papers and place</p>
				<div className='mt-2 flex flex-wrap gap-2'>
					{papers.map(([k, label]) => (
						<a key={k} href={w.docs[k]} target='_blank' rel='noreferrer' className={CHIP}>
							<FileTextIcon size={15} weight='duotone' aria-hidden='true' className='text-[var(--accent)]' />
							{label}
						</a>
					))}
					{w.lat != null && w.lon != null ? (
						<a href={`https://www.openstreetmap.org/?mlat=${w.lat}&mlon=${w.lon}#map=16/${w.lat}/${w.lon}`} target='_blank' rel='noreferrer' className={CHIP}>
							<MapPinIcon size={15} weight='duotone' aria-hidden='true' className='text-[var(--accent)]' />
							On the map
						</a>
					) : null}
					{w.live ? (
						<a href={w.live} target='_blank' rel='noreferrer' className={CHIP}>
							<VideoCameraIcon size={15} weight='duotone' aria-hidden='true' className='text-[var(--accent)]' />
							Live camera
						</a>
					) : null}
				</div>
				<p className='mt-3 text-[0.75rem] leading-5 text-[var(--ink-3)]'>
					Placed in {w.town.name} by {PLACED[w.located]}. Look the contract ID up on the{' '}
					<a href='https://transparency.dpwh.gov.ph/' target='_blank' rel='noreferrer' className='rule-link'>
						DPWH Transparency Portal
					</a>
					{w.images ? ` for its ${w.images} site photos` : ''}.
				</p>
			</div>
		</div>
	)
}

/* DPWH's categories as the kinds that have an icon; a few name only a fund ("GAA 2025 SSP"), so then the project's name. */
const KINDS: [string, RegExp][] = [
	['Bridge', /bridge/i],
	['Flood control', /flood|drainage|revetment|riverbank|seawall|slope protection/i],
	['Water', /water/i],
	['Road', /road|highway|street/i],
	['Building', /building|school|hall|center/i],
]
const kindOf = (w: NationalWork) => [w.category, w.name].map((s) => KINDS.find(([, re]) => re.test(s ?? ''))?.[0]).find(Boolean)

export function DpwhExplorer({
	years,
	areas,
	categories,
	statuses,
	offices,
	initial = {},
}: {
	years: number[]
	areas: string[]
	categories: string[]
	statuses: string[]
	offices: string[]
	initial?: { area?: string; q?: string }
}) {
	const [typed, setTyped] = useState(initial.q ?? '')
	const [q, setQ] = useState(initial.q ?? '')
	const [year, setYear] = useState('')
	const [area, setArea] = useState(initial.area ?? '')
	const [category, setCategory] = useState('')
	const [status, setStatus] = useState('')
	const [office, setOffice] = useState('')
	const [sort, setSort] = useState('year')
	const [page, setPage] = useState(1)
	const [data, setData] = useState<Page | null>(null)

	useEffect(() => {
		const t = setTimeout(() => {
			setQ(typed)
			setPage(1)
		}, 250)
		return () => clearTimeout(t)
	}, [typed])

	const params = new URLSearchParams(
		Object.entries({ q, year, area, category, status, office, sort }).filter((e): e is [string, string] => Boolean(e[1])),
	)
	const key = `${params}&page=${page}`
	const [answered, setAnswered] = useState('')
	const pending = answered !== key

	useEffect(() => {
		const controller = new AbortController()
		fetch(`/api/dpwh?${key}`, { signal: controller.signal })
			.then((r) => r.json())
			.then((d) => {
				setData(d)
				setAnswered(key)
			})
			.catch(() => {})
		return () => controller.abort()
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [q, year, area, category, status, office, sort, page])

	const reset = (fn: () => void) => {
		fn()
		setPage(1)
	}

	return (
		<div className='@container'>
			<div className='grid grid-cols-2 items-end gap-3 pb-6 @2xl:grid-cols-3 @2xl:gap-4 @5xl:grid-cols-[minmax(0,1fr)_repeat(6,9.5rem)] lg:pb-8'>
				<div className='col-span-full sm:max-w-80 @5xl:col-span-1'>
					<SearchField value={typed} onChange={setTyped} placeholder='Project, town, contractor or ID' />
				</div>
				<Select label='Year' value={year} onChange={(v) => reset(() => setYear(v))} options={[['', 'All years'], ...[...years].reverse().map((y): [string, string] => [String(y), String(y)])]} />
				<Select label='Where' value={area} onChange={(v) => reset(() => setArea(v))} options={[['', 'Everywhere'], ...areas.map((a): [string, string] => [a, a])]} />
				<Select label='Kind' value={category} onChange={(v) => reset(() => setCategory(v))} options={[['', 'All kinds'], ...categories.map((c): [string, string] => [c, c])]} />
				<Select label='Status' value={status} onChange={(v) => reset(() => setStatus(v))} options={[['', 'Any status'], ...statuses.map((s): [string, string] => [s, s])]} />
				<Select label='Office' value={office} onChange={(v) => reset(() => setOffice(v))} options={[['', 'Any office'], ...offices.map((o): [string, string] => [o, o])]} />
				<Select label='Sort' value={sort} onChange={(v) => reset(() => setSort(v))} options={[['year', 'Newest first'], ['cost', 'Largest first']]} />
			</div>

			<ListBar csv={`/api/dpwh/csv?${params}`}>
				{data && !pending ? (
					<>
						<span className='num font-semibold text-[var(--ink)]'>{data.count.toLocaleString('en-PH')}</span> projects ·{' '}
						<span className='num font-semibold text-[var(--ink)]'>{peso(data.total)}</span> in contracts ·{' '}
						<span className='num font-semibold text-[var(--ink)]'>{data.ongoing.toLocaleString('en-PH')}</span> ongoing
					</>
				) : (
					<SkeletonLine width='18rem' />
				)}
			</ListBar>

			{data && !pending ? null : (
				<div role='status' className={LIST_CARD}>
					<span className='sr-only'>Loading…</span>
					<RowsSkeleton
						rows={10}
						row='grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 border-b border-[var(--rule-soft)] py-6 last:border-b-0 sm:gap-x-5'
						lines={[{ className: 'font-[family-name:var(--font-display)] text-[0.625rem] uppercase tracking-[0.12em]', scale: 0.25 }, 'mt-1 text-[0.9375rem] leading-6', { className: 'mt-1 text-[0.8125rem] leading-5', scale: 0.55 }]}
						figure={['text-[0.9375rem]']}
						lead={KIND_TILE}
					/>
				</div>
			)}
			<ul className={data && !pending ? LIST_CARD : 'hidden'}>
				{data?.rows.map((w) => (
					<li key={w.id} className='border-b border-[var(--rule-soft)] last:border-b-0'>
						<details className='group py-6'>
							<summary className='grid cursor-pointer list-none grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 sm:gap-x-5 [&::-webkit-details-marker]:hidden'>
								<KindTile kind={kindOf(w)} />
								<div className='min-w-0'>
									<p className='font-[family-name:var(--font-display)] text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-[var(--accent)]'>
										{[w.category, w.status].filter(Boolean).join(' · ')}
									</p>
									<p className='mt-1 text-[0.9375rem] font-semibold leading-6 text-[var(--ink)] group-hover:text-[var(--accent)]'>{w.name}</p>
									<p className='mt-1 text-[0.8125rem] leading-5 text-[var(--ink-3)]'>
										{w.year ? `${w.year} · ` : ''}
										<a href={`${LGU}/${w.area}/${w.town.slug}`} className='rule-link' onClick={(e) => e.stopPropagation()}>
											{w.town.name}
											{w.area !== 'cotabato-city' ? `, ${w.areaName}` : ''}
										</a>
										{w.contractor ? ` · ${w.contractor}` : ''}
										{w.status === 'On-Going' && w.progress != null ? ` · ${Math.round(w.progress)}% done` : ''}
									</p>
								</div>
								<p className='num whitespace-nowrap text-right text-[0.9375rem] font-bold text-[var(--ink)] sm:pl-11'>{w.cost ? peso(w.cost) : '—'}</p>
							</summary>
							<Detail w={w} />
						</details>
					</li>
				))}
			</ul>

			{data && data.pages > 1 ? <Pager page={data.page} pages={data.pages} onPage={setPage} /> : null}
		</div>
	)
}
