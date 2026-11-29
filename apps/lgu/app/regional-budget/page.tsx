import type { Metadata } from 'next'
import { Rise } from '@betterbarmm/editorial'
import { areaSpending, pesoCell, spentIn } from '@betterbarmm/lgu-data'
import { LguMasthead, SectionTitle } from '../_components/lgu-parts'

export const metadata: Metadata = {
	title: 'What the region spends where',
	description:
		'Bangsamoro construction appropriated into each province and area, FY 2020 to FY 2026, read off the itemised projects in the seven enacted Acts.',
}

/* ============================================================
   What the region spends where

   The table the workspace has wanted since the directory went up,
   and the closest thing to a per-area budget that can honestly be
   drawn: a local government unit's own appropriation sits in its
   own ordinance and nobody publishes those together.

   So this is the other direction — the Bangsamoro Government's
   money landing in a place. It is read off the one part of a
   budget that carries a location, the itemised construction, and
   it is labeled as what it is at the top of the page rather than
   left to be mistaken for a town's budget.
   ============================================================ */

const YEARS = areaSpending.years

/** The line items title-case the Acts' district numerals: "Sulu Ii" is Sulu II. */
const printed = (spelling: string) => spelling.replace(/ Ii$/, ' II')

export default function SpendingPage() {
	const grand = areaSpending.areas.reduce((sum, area) => sum + area.total, 0)

	return (
		<>
			<LguMasthead
				kicker={`FY ${YEARS[0]} to FY ${YEARS[YEARS.length - 1]}`}
				name={`${pesoCell(grand)}, across seven areas and Sulu`}
				note='How much each year’s Bangsamoro budget set aside for construction in each area. This is the region’s money, not the area’s own budget. Some provinces were split or renamed in these years, so each row uses today’s name, with the older names listed under it.'
			/>

			<section className='bb-container bb-section'>
				<p aria-hidden='true' className='mb-3 font-mono text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-[var(--ink-mute)] lg:hidden'>
					Swipe for every year &rarr;
				</p>
				{/* The area column is pinned on a phone, so a swipe to FY 2026 still
				    says whose row it is. */}
				<div className='overflow-x-auto lg:-mx-8 lg:px-8'>
					<table className='w-full min-w-[46rem] border-collapse text-[0.90625rem] lg:min-w-[54rem]'>
						<caption className='sr-only'>
							Bangsamoro construction appropriated into each area, in billions of pesos, by
							fiscal year
						</caption>
						<thead>
							<tr className='border-b border-[var(--rule)]'>
								<th scope='col' className='bb-label sticky left-0 z-[1] bg-[var(--paper)] py-4 pr-4 text-left align-bottom'>
									Area
								</th>
								{YEARS.map((year) => (
									<th
										key={year}
										scope='col'
										className='num py-4 pl-5 text-right align-bottom font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-[var(--ink-3)]'
									>
										FY {year}
									</th>
								))}
								<th
									scope='col'
									className='num py-4 pl-5 text-right align-bottom font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-[var(--brass)]'
								>
									Total
								</th>
							</tr>
						</thead>

						<tbody>
							{areaSpending.areas.map((area) => (
								<tr key={area.name} className='group border-b border-[var(--rule-soft)] transition-colors duration-150 hover:bg-[var(--paper-2)]'>
									<th scope='row' className='w-[10.5rem] min-w-[10.5rem] py-5 pr-4 text-left font-normal sm:w-auto sticky left-0 z-[1] bg-[var(--paper)] transition-colors duration-150 group-hover:bg-[var(--paper-2)]'>
										<span className='block text-[0.84375rem] font-semibold leading-snug text-[var(--ink)] sm:text-[0.9375rem]'>
											{area.name}
										</span>
										{area.note ? (
											<span className='mt-0.5 block text-[0.6875rem] leading-5 text-[var(--ink-3)]'>
												{area.note}
											</span>
										) : area.printedAs.length > 1 ? (
											<span className='mt-0.5 block text-[0.6875rem] leading-5 text-[var(--ink-mute)]'>
												Printed as {area.printedAs.map(printed).join(', ')}
											</span>
										) : null}
									</th>

									{YEARS.map((year) => {
										const cell = area.years[String(year)]
										return (
											<td
												key={year}
												className='num py-5 pl-5 text-right text-[0.8125rem] tabular-nums text-[var(--ink-2)]'
												title={
													cell && cell.projects > 0
														? `${cell.projects} project${cell.projects === 1 ? '' : 's'}`
														: 'This Act lists nothing under this area'
												}
											>
												{pesoCell(cell?.amount)}
											</td>
										)
									})}

									<td className='num py-5 pl-5 text-right text-[0.8125rem] font-semibold tabular-nums text-[var(--ink)]'>
										{pesoCell(area.total)}
									</td>
								</tr>
							))}
						</tbody>

						<tfoot>
							<tr className='border-t-2 border-[var(--brass)]'>
								<th scope='row' className='sticky left-0 z-[1] bg-[var(--paper)] py-5 pr-4 text-left'>
									<span className='bb-label'>All areas</span>
								</th>
								{YEARS.map((year) => (
									<td
										key={year}
										className='num py-5 pl-5 text-right text-[0.8125rem] font-semibold tabular-nums text-[var(--ink)]'
									>
										{pesoCell(spentIn(year))}
									</td>
								))}
								<td className='num py-5 pl-5 text-right text-[0.8125rem] font-semibold tabular-nums text-[var(--accent)]'>
									{pesoCell(grand)}
								</td>
							</tr>
						</tfoot>
					</table>
				</div>

				<p className='mt-5 text-[0.75rem] leading-6 text-[var(--ink-3)]'>
					Hover a figure for the number of projects behind it. A dash is an Act that lists
					nothing under that area: Cotabato City in FY 2020 and FY 2021, and Sulu in FY 2026,
					after the Supreme Court removed it from the region.
				</p>
			</section>

			{/* ---- How to read the table ---- */}
			<section className='bb-container bb-section-bottom'>
				<Rise distance={14}>
					<div className='grid gap-y-12'>
						<div>
							<SectionTitle title='Two things to read the table with' />
							<ul className='mt-6 grid gap-4 md:grid-cols-2'>
								<li className='rounded-[var(--dv-r)] border border-[var(--rule)] bg-[var(--paper)] p-6'>
									<p className='text-[1rem] font-bold tracking-[-0.01em] text-[var(--ink)]'>
										A project counts where the Act prints it
									</p>
									<p className='mt-2 text-[0.84375rem] leading-6 text-[var(--ink-3)]'>
										The Acts list construction under province and district headings, and each
										project is counted under the heading it sits beneath. One FY 2025 line, ₱520M
										of solar street lights, names no place and is counted in Cotabato City, the
										heading it is printed under.
									</p>
								</li>
								<li className='rounded-[var(--dv-r)] border border-[var(--rule)] bg-[var(--paper)] p-6'>
									<p className='text-[1rem] font-bold tracking-[-0.01em] text-[var(--ink)]'>
										The region was redrawn inside the span
									</p>
									<p className='mt-2 text-[0.84375rem] leading-6 text-[var(--ink-3)]'>
										Maguindanao became Del Norte and Del Sur, Lanao del Sur is printed as two
										districts, the Special Geographic Area is printed as its 63 barangays until
										FY 2023, and Sulu was removed by the Supreme Court. Rows use the present
										names, with every printed spelling kept.
									</p>
								</li>
							</ul>

							<p className='mt-6 text-[0.75rem] leading-6 text-[var(--ink-3)]'>
								Read from the seven enacted Acts.{' '}
								<a
									href='https://budget.betterbarmm.com'
									target='_blank'
									rel='noreferrer'
									className='rule-link'
								>
									The budget workspace
								</a>{' '}
								holds every project line behind these totals.
							</p>
						</div>
					</div>
				</Rise>
			</section>
		</>
	)
}
