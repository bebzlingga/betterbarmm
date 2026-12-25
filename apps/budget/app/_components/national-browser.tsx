'use client'

import { DownloadSimpleIcon, MagnifyingGlassIcon } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { FilterMenu } from './filter-menu'
import { FySelect } from './fy-select'
import { Money } from './money'
import { HEAD_ROW, ROW, SUB, TABLE, TD, TD_NUM, TH, TH_NUM } from './table'

/* One year's lines of the national budget, searched and filtered in the browser. With no area ticked it lists BARMM
   alone, so its sum is the page's own; Sulu and Isabela City show when ticked. */

export type NationalRow = { title: string; holder: string; area: string; sector: string; here: boolean; amount: number }

const PAGE = 25

/** Each value with how many lines carry it, most first. */
const tally = (rows: NationalRow[], key: 'area' | 'sector') => {
	const counts = new Map<string, number>()
	for (const row of rows) counts.set(row[key], (counts.get(row[key]) ?? 0) + 1)
	return [...counts].map(([value, count]) => ({ value, count })).sort((a, b) => b.count - a.count)
}

export function NationalBrowser({ lines, fiscalYear, here, years }: { lines: NationalRow[]; fiscalYear: number; /** This year's own address, among `years`. */ here: string; years: [href: string, label: string][] }) {
	const [query, setQuery] = useState('')
	const [areas, setAreas] = useState<Set<string>>(new Set())
	const [sectors, setSectors] = useState<Set<string>>(new Set())
	const [count, setCount] = useState(PAGE)

	const toggle = (set: typeof setAreas) => (value: string) => {
		set((now) => {
			const next = new Set(now)
			if (!next.delete(value)) next.add(value)
			return next
		})
		setCount(PAGE)
	}
	const clear = (set: typeof setAreas) => () => {
		set(new Set())
		setCount(PAGE)
	}

	const options = useMemo(() => ({ areas: tally(lines, 'area'), sectors: tally(lines, 'sector') }), [lines])
	const hits = useMemo(() => {
		const words = query.toLowerCase().split(/\s+/).filter(Boolean)
		return lines.filter((l) => {
			if (areas.size ? !areas.has(l.area) : !l.here) return false
			if (sectors.size && !sectors.has(l.sector)) return false
			const text = `${l.title} ${l.holder} ${l.area} ${l.sector}`.toLowerCase()
			return words.every((w) => text.includes(w))
		})
	}, [lines, query, areas, sectors])
	const shown = hits.slice(0, count)

	return (
		<div>
			<div className='flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between'>
				<label className='finder-field sm:max-w-80'>
					<MagnifyingGlassIcon className='size-4 shrink-0 text-[var(--ink-3)]' aria-hidden='true' />
					<span className='sr-only'>Search the lines</span>
					<input
						value={query}
						onChange={(event) => {
							setQuery(event.target.value)
							setCount(PAGE)
						}}
						type='search'
						autoComplete='off'
						spellCheck={false}
						placeholder='A municipality, “hospital”…'
						className='min-w-0 flex-1 bg-transparent text-[0.90625rem] text-[var(--ink)] outline-none placeholder:text-[var(--ink-mute)] [&::-webkit-search-cancel-button]:hidden'
					/>
				</label>
				<div className='flex shrink-0 flex-wrap items-center gap-2 [&_.filter-trigger]:font-medium!'>
					<FySelect value={here} options={years} className='[&_span[id$="-label"]]:sr-only' />
					<FilterMenu label='Area' options={options.areas} selected={areas} onToggle={toggle(setAreas)} onClear={clear(setAreas)} />
					<FilterMenu label='Sector' options={options.sectors} selected={sectors} onToggle={toggle(setSectors)} onClear={clear(setSectors)} />
					<a href='/gaa/lines.csv' download title='Every line of every year, as CSV' aria-label='Download CSV' className='filter-trigger'>
						<DownloadSimpleIcon size={16} weight='bold' aria-hidden='true' />
						CSV
					</a>
				</div>
			</div>

			<p aria-live='polite' className='sr-only'>
				{hits.length} {hits.length === 1 ? 'line' : 'lines'}
			</p>

			{hits.length ? (
				<table className={`${TABLE} mt-8`}>
					<caption className='sr-only'>National budget lines for the Bangsamoro, FY {fiscalYear}</caption>
					<thead>
						<tr className={HEAD_ROW}>
							<th scope='col' className={TH}>Line</th>
							<th scope='col' className={`${TH} hidden md:table-cell`}>Area</th>
							<th scope='col' className={`${TH} hidden lg:table-cell`}>Sector</th>
							<th scope='col' className={TH_NUM}>Amount</th>
						</tr>
					</thead>
					<tbody>
						{shown.map((l, i) => (
							<tr key={i} className={ROW}>
								<th scope='row' className={`${TD} font-normal`}>
									<span className='block break-words text-[0.90625rem] font-medium leading-snug text-[var(--ink)]'>{l.title}</span>
									<span className={SUB}>{l.holder}</span>
									<span className={`${SUB} md:hidden`}>{l.area}</span>
								</th>
								<td className={`${TD} hidden w-[12rem] text-[0.8125rem] text-[var(--ink-2)] md:table-cell`}>{l.area}</td>
								<td className={`${TD} hidden w-[12rem] text-[0.8125rem] text-[var(--ink-2)] lg:table-cell`}>{l.sector}</td>
								<td className={TD_NUM}><Money amount={l.amount} /></td>
							</tr>
						))}
					</tbody>
				</table>
			) : (
				<p className='py-16 text-center text-[0.875rem] leading-7 text-[var(--ink-3)]'>
					No line in the FY {fiscalYear} budget matches. Spellings vary: try the municipality alone, or another year.
				</p>
			)}

			{count < hits.length ? (
				<div className='mt-8 flex justify-center'>
					<button type='button' onClick={() => setCount((n) => n + PAGE * 4)} className='bb-btn bb-btn-ghost'>
						Show more of the remaining {hits.length - count}
					</button>
				</div>
			) : null}
		</div>
	)
}
