import type { Metadata } from 'next'
import Link from 'next/link'
import {
	EXPENSE_CLASSES,
	FISCAL_YEARS,
	budgetFor,
	LATEST_YEAR,
	percent,
	peso,
	pesoShort,
	pesoTight,
	yearFrom,
} from '@betterbarmm/budget-data'
import { Masthead } from './_components/budget-parts'
import { BudgetTabs } from './_components/budget-tabs'
import { BarRows, SectionTitle } from './_components/page-figures'
import { CLASSES, Change, GREY, PartsBar, PartsLegend, YearHero, type HeroPart } from './_components/year-hero'
import {
	joinRenames,
	officeLines,
	areaLines,
	sectorLines,
	trendYears,
} from './_components/budget-trend'

export const metadata: Metadata = {
	description:
		'Every enacted Bangsamoro budget beside each other, FY 2020 to FY 2026: what each Act is made of, the money held outside any ministry, and the same span across every sector, office and area.',
}

/* ============================================================
   Every Act against the others

   This is the page that is all of them, which is the only place
   a figure can be called large or small: ₱114 billion means
   nothing until it sits beside the ₱65.9 billion the region
   started with.

   Its `?fy=` picks which Act the opening block is read for; every
   table under it reads them all.

   Three tables, one question: what kind of money is this.

   They are deliberately not the same table three times. Each
   grouping carries a different breakdown and only a different
   breakdown, and forcing all three onto personnel/MOOE/capital
   would have meant inventing two of them:

     the Acts    carry all three classes exactly, every year
     the sectors carry none of them — a sector's total is
                 assembled from program rows, provisions and
                 projects, which overlap, so it is shown across the
                 years instead and never split by class

   A sector's program rows were tried as a proxy and come to
   ₱3.33B against a sector total of ₱12.17B for social protection
   alone. A table built that way would have been wrong by a factor
   of four and looked authoritative.
   ============================================================ */

const YEARS = [...FISCAL_YEARS].reverse()
const ACTS = YEARS.map((fy) => {
	const { budget, budgetGroups } = budgetFor(fy)
	/* The Act's own Section 1 group, not this workspace's reading of it: money
	   appropriated without naming a ministry, released through them later. */
	const funds = budgetGroups.find((group) => group.name === 'Special Purpose Fund')
	return {
		year: fy,
		totals: budget.totals,
		total: budget.total,
		funds: funds?.totals.total ?? 0,
	}
})

/* FY 2027 has no Act yet, so the class table shows it as coming (user decision). The Proposed Bangsamoro Budget
   has not been published, and with two session days left in December the region starts 2027 on FY 2026's Act,
   reenacted (BAA 84, s. 33). The one figure out is what the national budget proposal (DBM's NEP) allocates the
   region: ₱104.2B block grant, ₱5B Special Development Fund, ₱6.4B share in taxes collected in BARMM. Source:
   MindaNews, 29 Nov 2026. Not an Act, so it stays out of every total. */
const NEXT = { year: 2027, nep: 115_600_000_000 }

const SPAN = ACTS.reduce((sum, act) => sum + act.total, 0)
const FIRST = ACTS[0]!
const LATEST = ACTS[ACTS.length - 1]!
const TALLEST = Math.max(...ACTS.map((act) => act.total))
/* The offices tab: every place someone works, and nothing else.

   The trend file is every line the Acts print, which is two different kinds of
   thing in one list. Most are offices — the ministries, the Chief Minister and
   the offices under him, and the commissions, authorities and the Wali filed
   under Other Executive Offices. Twelve across the span are special purpose
   funds, which are not places anyone works at all: money appropriated without
   naming who spends it, released through the ministries later. Read down one
   column those twelve sit among the ministries as though they were peers.

   So the funds come out and everything else stays. They are not lost — they
   have the list of their own above, which is the one place they can be shown
   as what they are.

   Built from the Acts across every year rather than the latest: a fund that
   stopped appearing after FY 2022 still has a line, and matching only against
   this year's Act would leave it in.

   This makes the column a selection and no longer a partition — it no longer
   sums to the Act — which is what the note under the table says. */
const FUNDS = new Set(
	FISCAL_YEARS.flatMap((fy) => budgetFor(fy).offices)
		.filter((office) => office.kind === 'special_purpose_fund')
		.map((office) => office.slug),
)
/* How many funds that is across the span, a renamed fund counted once — 12,
   where FY 2026 alone has 8. */
const FUND_COUNT = joinRenames(officeLines.filter((line) => FUNDS.has(line.slug))).length

/* `pesoTight` is the workspace's own short form — "₱ 26.5B", "₱ 958M" — with
   the precision rule that keeps a tenth of a billion visible and drops a tenth
   of a million once the figure is in the hundreds. A zero is a dash: a column
   of ₱ 0.00B says nothing was appropriated, which is not the same as nothing
   being recorded. */
const short = (amount: number) => (amount > 0 ? pesoTight(amount) : '—')

/**
 * One grouping down the side, the years across the top.
 *
 * Written once because the page draws it four times and a table copied four
 * ways drifts by the second edit. A row carries its own series rather than a
 * value per column, because a line that only exists in three of the seven Acts
 * has three points and five blanks — not four zeroes.
 */
function YearTable({
	caption,
	head,
	rows,
	wide,
	foot,
}: {
	caption: string
	head: string
	rows: { key: string; label: string; href?: string; at: (year: number) => number; total: number }[]
	wide?: boolean
	/** Said under the table where a column needs qualifying. */
	foot?: string
}) {
	return (
		<div>
			{/* On a phone the years scroll and the names stay: the name column is
			    pinned, so a swipe to FY 2026 still says whose row it is. */}
			<p aria-hidden='true' className='mb-3 font-mono text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-[var(--ink-mute)] lg:hidden'>
				Swipe for every year &rarr;
			</p>
			<div className='overflow-x-auto' role='region' aria-label={caption} tabIndex={0}>
			<table className={`bt-table w-full text-[0.90625rem] ${wide ? 'min-w-[50rem] lg:min-w-[58rem]' : 'min-w-[46rem] lg:min-w-[54rem]'}`}>
				<caption className='sr-only'>{caption}</caption>
				<thead>
					<tr>
						<th scope='col' className='sticky left-0 z-[1] py-4 pr-4 text-left font-[family-name:var(--font-display)] text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-[var(--ink-3)]'>
							{head}
						</th>
						{trendYears.map((year) => (
							<th
								key={year}
								scope='col'
								className='num py-4 pl-5 text-right font-[family-name:var(--font-display)] text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-[var(--ink-3)]'
							>
								FY {year}
							</th>
						))}
						<th
							scope='col'
							className='num py-4 pl-5 text-right font-[family-name:var(--font-display)] text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-[var(--brass)]'
						>
							Total
						</th>
					</tr>
				</thead>
				<tbody>
					{rows.map((row) => (
						<tr key={row.key} className='group border-b border-[var(--rule-soft)] transition-colors duration-150 hover:bg-[var(--paper-2)]'>
							<th scope='row' className='w-[10.5rem] min-w-[10.5rem] py-5 pr-4 text-left font-normal sm:w-auto sm:max-w-[20rem] sticky left-0 z-[1] bg-[var(--paper)] transition-colors duration-150 group-hover:bg-[var(--paper-2)]'>
								{row.href ? (
									<Link
										href={row.href}
										className='text-[0.84375rem] font-semibold leading-snug text-[var(--ink)] hover:text-[var(--accent)] sm:text-[0.9375rem]'
									>
										{row.label}
									</Link>
								) : (
									<span className='block text-[0.84375rem] font-semibold leading-snug text-[var(--ink)] sm:text-[0.9375rem]'>
										{row.label}
									</span>
								)}
							</th>
							{trendYears.map((year) => (
								<td
									key={year}
									className='num py-5 pl-5 text-right text-[0.8125rem] tabular-nums text-[var(--ink-2)]'
									title={row.at(year) > 0 ? peso(row.at(year)) : 'Not in this Act'}
								>
									{short(row.at(year))}
								</td>
							))}
							<td className='num py-5 pl-5 text-right text-[0.8125rem] font-semibold tabular-nums text-[var(--ink)]'>
								{short(row.total)}
							</td>
						</tr>
					))}
				</tbody>
			</table>
			</div>
			{foot ? (
				<p className='mt-5 text-[0.75rem] leading-6 text-[var(--ink-3)]'>{foot}</p>
			) : null}
		</div>
	)
}

/** An Act as money for the offices and money held in funds. */
const HELD: HeroPart[] = [
	{ key: 'funds', label: 'Special purpose funds', tone: 'var(--accent)' },
	{ key: 'offices', label: 'To the offices', tone: GREY },
]

export default async function CompositionPage({ searchParams }: { searchParams: Promise<{ fy?: string }> }) {
	const fy = yearFrom((await searchParams).fy)
	const act = ACTS.find((one) => one.year === fy)!
	return (
		<>
			{/* What the workspace is, before what it says (user decision).

			    "Every budget the region has ever passed" is checkable and checked:
			    Bangsamoro Autonomy Act 1 adopted the flag, Act 2 the emblem, and Act
			    3 is the FY 2020 appropriations act. There is no earlier one.

			    The three counts are the newest Act's, and are said to be — `offices`,
			    `programs` and `projects` off this package are FY 2026, not the span.
			    Printed against the seven-year total they would read as the span's,
			    and the span has 55 distinct offices rather than 44.

			    The provenance line names offices, programs and provisions and stops
			    there. All 44, all 246 and all 207 of those carry a source page; none
			    of the 258 projects does, so "every figure" would have been a claim
			    the data does not support. */}
			<Masthead
				kicker={`${YEARS.length} Acts · FY ${YEARS[0]} to FY ${YEARS[YEARS.length - 1]}`}
				title='Every budget the region has passed'
				lead={`${pesoShort(SPAN)} across ${YEARS.length} Acts, from the first Bangsamoro budget to this year's: what each one gave, to which office and sector, and how much sat in a fund no ministry holds.`}
			>
				<YearHero path='/' fy={fy} standard={LATEST_YEAR} label={`The region’s Act, FY ${fy}`} parts={CLASSES} years={ACTS.map((act) => ({ year: act.year, total: act.total, amounts: act.totals }))}>
					<p>
						{fy > FIRST.year ? `That is ${percent(((act.total - FIRST.total) / FIRST.total) * 100, 0)} more than the first Act gave in FY ${FIRST.year}. ` : 'The first Bangsamoro budget. '}
						{percent((act.funds / act.total) * 100, 0)} of this Act is in special purpose funds, held outside every ministry.
					</p>
				</YearHero>
			</Masthead>

			<section className='tv-wash'>
				<div className='bb-container section-band'>
				<SectionTitle title='Wages, running costs, and things you can point at' lead='3 buckets, and every peso in the Act sits in one. The first pays the people, the second keeps the lights on, the third buys what is still there next year.' className='mb-8' />

				<p aria-hidden='true' className='mb-3 font-mono text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-[var(--ink-mute)] lg:hidden'>
					Swipe for every year &rarr;
				</p>
				<div className='overflow-x-auto' role='region' aria-label='Each Act by kind of spending' tabIndex={0}>
					<table className='bt-table w-full min-w-[52rem] text-[0.90625rem] lg:min-w-[60rem]'>
						<caption className='sr-only'>
							Each Bangsamoro Act by expense class
						</caption>
						<thead>
							<tr>
								<th scope='col' className='sticky left-0 z-[1] py-4 pr-4 text-left'>
									<span className='sr-only'>Class</span>
								</th>
								{ACTS.map((act) => (
									<th
										key={act.year}
										scope='col'
										className='num whitespace-nowrap py-4 pl-5 text-right font-[family-name:var(--font-display)] text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-[var(--ink-3)]'
									>
										FY {act.year}
									</th>
								))}
								<th
									scope='col'
									className='num whitespace-nowrap py-4 pl-5 text-right font-[family-name:var(--font-display)] text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-[var(--ink-mute)]'
								>
									FY {NEXT.year}
									<span className='mt-1 block font-mono text-[0.5625rem] tracking-[0.14em] text-[var(--brass)]'>Proposed</span>
								</th>
								<th
									scope='col'
									className='num py-4 pl-5 text-right font-[family-name:var(--font-display)] text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-[var(--brass)]'
								>
									Total
								</th>
							</tr>
						</thead>

						<tbody>
							{EXPENSE_CLASSES.map((one) => {
								const across = ACTS.reduce((sum, act) => sum + act.totals[one.key], 0)
								return (
									<tr key={one.key} className='group border-b border-[var(--rule-soft)] transition-colors duration-150 hover:bg-[var(--paper-2)]'>
										<th scope='row' className='w-[10.5rem] min-w-[10.5rem] py-5 pr-4 text-left font-normal sm:w-auto sticky left-0 z-[1] bg-[var(--paper)] transition-colors duration-150 group-hover:bg-[var(--paper-2)]'>
											<span className='flex items-center gap-2.5'>
												<span
													aria-hidden='true'
													className='size-2.5 shrink-0'
													style={{ background: one.tone }}
												/>
												<span className='text-[0.84375rem] font-semibold leading-snug text-[var(--ink)] sm:text-[0.9375rem]'>
													{one.label}
												</span>
											</span>
										</th>
										{ACTS.map((act) => (
											<td
												key={act.year}
												className='num py-5 pl-5 text-right text-[0.8125rem] tabular-nums text-[var(--ink-2)]'
												title={`${peso(act.totals[one.key])} — ${percent((act.totals[one.key] / act.total) * 100, 1)} of FY ${act.year}`}
											>
												{short(act.totals[one.key])}
											</td>
										))}
										<td className='py-5 pl-5 text-right' title='Awaiting the Proposed Bangsamoro Budget'>
											<span className='rounded-full border border-[var(--rule)] px-2 py-0.5 font-mono text-[0.5625rem] font-semibold uppercase tracking-[0.12em] text-[var(--ink-mute)]'>Soon</span>
										</td>
										<td className='num py-5 pl-5 text-right text-[0.8125rem] font-semibold tabular-nums text-[var(--ink)]'>
											{short(across)}
										</td>
									</tr>
								)
							})}
						</tbody>

						<tfoot>
							<tr className='bt-total'>
								<th scope='row' className='sticky left-0 z-[1] bg-[var(--paper)] py-5 pr-4 text-left'>
									<span className='sr-only'>The Act</span>
								</th>
								{ACTS.map((act) => (
									<td
										key={act.year}
										className='num py-5 pl-5 text-right text-[0.8125rem] font-semibold tabular-nums text-[var(--ink)]'
									>
										{short(act.total)}
									</td>
								))}
								<td
									className='num py-5 pl-5 text-right text-[0.8125rem] font-semibold tabular-nums text-[var(--ink-3)]'
									title={`${peso(NEXT.nep)} allocated to BARMM in the national budget proposal`}
								>
									{short(NEXT.nep)}
								</td>
								<td className='num py-5 pl-5 text-right text-[0.8125rem] font-semibold tabular-nums text-[var(--accent)]'>
									{short(SPAN)}
								</td>
							</tr>
						</tfoot>
					</table>
				</div>
				<p className='mt-5 text-[0.75rem] leading-6 text-[var(--ink-3)]'>
					FY {NEXT.year} is coming once the Proposed Bangsamoro Budget is published. Until then its total is what the
					national budget proposal allocates the region: a ₱104.2B block grant, the ₱5B Special Development Fund and a ₱6.4B
					share in taxes collected in BARMM (MindaNews, 29 November 2026). It is not an Act, so it is left out of the total.
					With 2 session days left in December, the region starts {NEXT.year} on the FY {LATEST.year} Act, reenacted.
				</p>
				</div>
			</section>

			{/* A fifth of an Act sitting outside every ministry qualifies every
			    table below it, so a reader meets it before the first column of
			    ministries rather than after. */}
			<section className='bb-container section-band'>
				<SectionTitle
					title='Money without a ministry'
					lead='Appropriated without naming the office that spends it, and released to one later: reserves for a typhoon or an outbreak, bills that land on every ministry at once, and, in the later Acts, large programs whose implementing office is not set when the Act is written.'
					className='mb-8'
				>
					<PartsLegend parts={HELD} />
				</SectionTitle>
				<BarRows
					rows={[...ACTS].reverse().map((one) => ({
						key: String(one.year),
						name: `FY ${one.year}`,
						bar: <PartsBar parts={HELD} amounts={{ funds: one.funds, offices: one.total - one.funds }} of={TALLEST} />,
						note: `${percent((one.funds / one.total) * 100, 0)} of the Act`,
						value: pesoShort(one.funds),
						title: peso(one.funds),
						right: one === FIRST ? null : <Change now={one.funds} before={ACTS.find((a) => a.year === one.year - 1)?.funds} className='mt-0.5 block text-[0.75rem]' />,
					}))}
				/>
			</section>

			{/* ---- The two cuts ---- */}
			<section className='tv-wash'>
				<div className='bb-container section-band'>
				<BudgetTabs
					title='Every office, sector and area, year by year'
					lead='Every ministry and office, every sector, and every area the Acts name for construction.'
					tabs={[
						{
							id: 'offices',
							label: 'Offices',
							badge: joinRenames(officeLines.filter((line) => !FUNDS.has(line.slug))).length,
							panel: (
								<YearTable
									wide
									caption='Every ministry, office and commission by fiscal year'
									head='Office'
									rows={joinRenames(officeLines.filter((line) => !FUNDS.has(line.slug)))
										.map((line) => ({
											key: line.slug,
											label: line.name,
											at: (year: number) =>
												line.series.find(([one]) => one === year)?.[1] ?? 0,
											total: line.series.reduce((sum, [, amount]) => sum + amount, 0),
										}))
										.sort((one, other) => other.total - one.total)}
									foot={`Every place someone works: the ministries, the Chief Minister and the offices under him, and the commissions, authorities and the Wali filed under Other Executive Offices. The ${FUND_COUNT} special purpose funds the Acts have carried are left out — they are money without a ministry, and they have the list of their own above — so this column does not sum to the Act.`}
								/>
							),
						},
						{
							id: 'sectors',
							label: 'Sectors',
							badge: sectorLines.length,
							panel: (
								<YearTable
									caption='Each sector of the budget by fiscal year'
									head='Sector'
									rows={[...sectorLines]
										.map((line) => ({
											key: line.slug,
											label: line.name,
											href: `/sectors/${line.slug}`,
											at: (year: number) =>
												line.series.find(([one]) => one === year)?.[1] ?? 0,
											total: line.series.reduce((sum, [, amount]) => sum + amount, 0),
										}))
										.sort((one, other) => other.total - one.total)}
								/>
							),
						},
						{
							id: 'areas',
							label: 'Areas',
							badge: areaLines.length,
							panel: (
								<YearTable
									caption='Itemised construction by the area each Act names, by fiscal year'
									head='Area'
									rows={[...areaLines]
										.map((line) => ({
											key: line.slug,
											label: line.name,
											at: (year: number) =>
												line.series.find(([one]) => one === year)?.[1] ?? 0,
											total: line.series.reduce((sum, [, amount]) => sum + amount, 0),
										}))
										.sort((one, other) => other.total - one.total)}
									foot='The itemised construction projects only — the one part of a budget that carries a place at all, so this column is far smaller than the Act. The region was also redrawn inside the span: Maguindanao I and II become Del Norte and Del Sur, Sulu stops appearing after FY 2025, and a renamed area is two rows rather than one.'
								/>
							),
						},
					]}
				/>
				</div>
			</section>

		</>
	)
}
