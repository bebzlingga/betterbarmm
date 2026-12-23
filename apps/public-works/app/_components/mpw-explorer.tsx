'use client'

import { RowsSkeleton, SkeletonLine } from '@betterbarmm/editorial'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import type { MpwRow } from '../_lib/mpw'
import { SearchField, Select } from './controls'
import { KIND_TILE, KindTile } from './kind-icon'
import { LIST_CARD, ListBar, Pager } from './parts'

/* The ministry's projects, filtered on the server and fetched a page at a time. */

type Page = { count: number; total: number; completed: number; page: number; pages: number; rows: MpwRow[] }

const peso = (n: number) => (n >= 1e9 ? `₱${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `₱${(n / 1e6).toFixed(1)}M` : `₱${Math.round(n).toLocaleString('en-PH')}`)
const LGU = 'https://lgu.betterbarmm.com'

export function MpwExplorer({
	years,
	areas,
	kinds,
	funds,
	initial = {},
	tabs,
}: {
	/** The page's two lists, as tabs: the left of the bar. */
	tabs?: React.ReactNode
	years: number[]
	areas: string[]
	kinds: readonly string[]
	funds: [string, string][]
	initial?: { area?: string; q?: string; kind?: string; status?: string; year?: string }
}) {
	const [typed, setTyped] = useState(initial.q ?? '')
	const [q, setQ] = useState(initial.q ?? '')
	const [year, setYear] = useState(initial.year ?? '')
	const [area, setArea] = useState(initial.area ?? '')
	const [kind, setKind] = useState(initial.kind ?? '')
	const [status, setStatus] = useState(initial.status ?? '')
	const [fund, setFund] = useState('')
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

	const params = new URLSearchParams(Object.entries({ q, year, area, kind, status, fund, sort }).filter((e): e is [string, string] => Boolean(e[1])))

	// Which query the rows on screen answer. Until the newest one comes back, the list is grey rather than stale.
	const key = `${params}&page=${page}`
	const [answered, setAnswered] = useState('')
	const pending = answered !== key

	useEffect(() => {
		const controller = new AbortController()
		fetch(`/api/mpw?${key}`, { signal: controller.signal })
			.then((r) => r.json())
			.then((d) => {
				setData(d)
				setAnswered(key)
			})
			.catch(() => {})
		return () => controller.abort()
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [q, year, area, kind, status, fund, sort, page])

	const reset = (fn: () => void) => {
		fn()
		setPage(1)
	}

	return (
		<div className='@container'>
			<div className='grid grid-cols-2 items-end gap-3 pb-6 @2xl:grid-cols-3 @2xl:gap-4 @5xl:grid-cols-[minmax(0,1fr)_repeat(6,9.5rem)] lg:pb-8'>
				<div className='col-span-full sm:max-w-80 @5xl:col-span-1'>
					<SearchField value={typed} onChange={setTyped} placeholder='Project, town, contractor or code' />
				</div>
				<Select label='Fund year' value={year} onChange={(v) => reset(() => setYear(v))} options={[['', 'All years'], ...[...years].reverse().map((y): [string, string] => [String(y), String(y)])]} />
				<Select label='Where' value={area} onChange={(v) => reset(() => setArea(v))} options={[['', 'Everywhere'], ...areas.map((a): [string, string] => [a, a])]} />
				<Select label='Kind' value={kind} onChange={(v) => reset(() => setKind(v))} options={[['', 'All kinds'], ...kinds.map((k): [string, string] => [k, k])]} />
				<Select label='Status' value={status} onChange={(v) => reset(() => setStatus(v))} options={[['', 'Any status'], ['completed', 'Completed'], ['ongoing', 'Ongoing']]} />
				<Select label='Fund' value={fund} onChange={(v) => reset(() => setFund(v))} options={[['', 'All funds'], ...funds]} />
				<Select label='Sort' value={sort} onChange={(v) => reset(() => setSort(v))} options={[['year', 'Newest first'], ['cost', 'Largest first']]} />
			</div>

			<ListBar tabs={tabs} csv={`/api/mpw/csv?${params}`}>
				{data && !pending ? (
					<>
						<span className='num font-semibold text-[var(--ink)]'>{data.count.toLocaleString('en-PH')}</span> projects ·{' '}
						<span className='num font-semibold text-[var(--ink)]'>{peso(data.total)}</span> ·{' '}
						<span className='num font-semibold text-[var(--ink)]'>{data.completed.toLocaleString('en-PH')}</span> completed
					</>
				) : (
					<SkeletonLine width='16rem' />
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
				{data?.rows.map((p) => (
					<li key={p.id} className='grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 border-b border-[var(--rule-soft)] py-6 last:border-b-0 sm:gap-x-5'>
						<KindTile kind={p.kind} />
						<div className='min-w-0'>
							<p className='font-[family-name:var(--font-display)] text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-[var(--ink-3)]'>
								{p.kind} · <span className={p.status === 'ongoing' ? 'text-[var(--accent)]' : ''}>{p.status === 'completed' ? 'Completed' : 'Ongoing'}</span>
							</p>
							<Link href={`/projects/${p.id}`} className='mt-1 block text-[0.9375rem] font-semibold leading-6 text-[var(--ink)] hover:underline'>
								{p.title}
							</Link>
							<p className='mt-1 text-[0.8125rem] leading-5 text-[var(--ink-3)]'>
								{p.year ? `${p.year} · ` : ''}
								{p.town && p.area ? (
									<a href={`${LGU}/${p.area}/${p.town.slug}`} className='rule-link'>
										{p.town.name}
										{p.area !== 'cotabato-city' ? `, ${p.areaName}` : ''}
									</a>
								) : (
									[p.townName, p.areaName].filter(Boolean).join(', ') || 'Place not given'
								)}
								{p.contractor ? (
									<>
										{' · '}
										{p.contractorSlug ? (
											<Link href={`/contractors/${p.contractorSlug}`} className='rule-link'>
												{p.contractor}
											</Link>
										) : p.supplier ? (
											<a href={p.supplier} className='rule-link'>
												{p.contractor}
											</a>
										) : (
											p.contractor
										)}
									</>
								) : null}
								{p.act ? ` · in the FY ${p.act.year} Act` : ''}
								{p.mapped ? '' : ' · not mapped'}
							</p>
						</div>
						<p className='num whitespace-nowrap text-right text-[0.9375rem] font-bold text-[var(--ink)] sm:pl-11'>{peso(p.cost)}</p>
					</li>
				))}
			</ul>

			{data && data.pages > 1 ? <Pager page={data.page} pages={data.pages} onPage={setPage} /> : null}
		</div>
	)
}
