import { FISCAL_YEARS, LATEST_YEAR, budgetFor, percent, peso, pesoShort } from '@betterbarmm/budget-data'
import { regionTrend, sectorTrend } from './budget-trend'
import { FySelect } from './fy-select'
import { SectorIcon } from './sector-icon'
import { Change, HeroHead, HeroNote, PartsRow, TONES } from './year-hero'
import { YearLink } from './year-link'

/* The opening block of the Sectors page: the same head, columns and row of figures as every page (year-hero.tsx), but
   the columns are sectors, not years. A line can be about more than one sector, so sectors overlap and cannot be
   stacked into a year's column. The 5 largest take the page's colours; the rest are grey until pointed at. */

const SHOWN = 30
const BAR_H = 200

export function SectorHero({ fy }: { fy: number }) {
	const { budget, sectors } = budgetFor(fy)
	const funded = sectors.filter((s) => s.total > 0).sort((a, b) => b.total - a.total)
	const rows = funded.slice(0, SHOWN)
	const lead = rows.slice(0, 5)
	const together = funded.reduce((t, s) => t + s.total, 0)
	const before = (slug: string) => sectorTrend(slug)?.find(([y]) => y === fy - 1)?.[1]
	const last = regionTrend.find(([y]) => y === fy - 1)?.[1]
	const href = (year: number) => `/sectors${year === LATEST_YEAR ? '' : `?fy=${year}`}`
	return (
		<div>
			<HeroHead label={`The region’s Act by subject, FY ${fy}`} value={pesoShort(budget.total)} title={peso(budget.total)} note={last ? <><Change now={budget.total} before={last} /> on FY {fy - 1}</> : null}>
				<FySelect className='max-sm:w-full' value={href(fy)} options={FISCAL_YEARS.map((y) => [href(y), `FY ${y}`])} />
			</HeroHead>

			<p className='mt-10 text-[0.8125rem] text-[var(--ink-3)]'>The {rows.length} largest sectors, in billions of pesos. Pick a column to open that sector.</p>
			<div className='relative mt-4 overflow-x-auto [scrollbar-width:thin]'>
				<ul className='flex min-w-[62rem]'>
					{rows.map((s, i) => (
						<li key={s.slug} className='min-w-0 flex-1'>
							<YearLink href={`/sectors/${s.slug}`} title={`${s.name}: ${pesoShort(s.total)}`} className='group block h-full rounded-xl transition-colors hover:bg-[var(--paper-2)] focus-visible:bg-[var(--paper-2)]'>
								<span className='sr-only'>{s.name}: {pesoShort(s.total)}</span>
								<span aria-hidden='true' className='flex flex-col items-center justify-end gap-2 border-b border-[var(--rule)] px-[3px]' style={{ height: BAR_H + 40 }}>
									<span className={`num text-[0.75rem] font-black ${i < lead.length ? 'text-[var(--ink)]' : 'text-[var(--ink-3)]'}`}>{s.total < 5e7 ? '<0.1' : (s.total / 1e9).toFixed(1)}</span>
									<span
										className={`bar-rise w-full shrink-0 rounded-t-md transition-colors duration-300 ${i < lead.length ? 'bg-(--tone)' : 'bg-[color-mix(in_srgb,var(--ink)_13%,var(--paper))] group-hover:bg-(--tone) group-focus-visible:bg-(--tone)'}`}
										style={{ height: Math.max(2, Math.round((s.total / rows[0]!.total) * BAR_H)), '--bar-index': i, '--tone': TONES[i] ?? 'var(--accent)' } as React.CSSProperties}
									/>
								</span>
								<SectorIcon slug={s.slug} weight='duotone' className='mx-auto my-3 size-4 text-[var(--ink-3)] group-hover:text-[var(--accent)]' />
							</YearLink>
						</li>
					))}
				</ul>
			</div>

			<PartsRow
				items={lead.map((s, i) => ({
					key: s.slug,
					label: s.name,
					tone: TONES[i]!,
					href: `/sectors/${s.slug}`,
					value: pesoShort(s.total),
					title: peso(s.total),
					note: `${percent((s.total / budget.total) * 100, 0)} of the Act`,
					right: last ? <><Change now={s.total} before={before(s.slug)} /><span className='sr-only'> on FY {fy - 1}</span></> : null,
				}))}
			/>
			<HeroNote>
				Sectors overlap, so they are never added up: a line about 2 subjects counts under both. Added together, all {funded.length} sectors with money would come to{' '}
				{pesoShort(together)}{together > budget.total ? ', more than the whole Act' : ''}.
			</HeroNote>
		</div>
	)
}
