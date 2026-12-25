import { ArrowUpRightIcon } from '@phosphor-icons/react/ssr'
import type { Metadata } from 'next'
import { Rise } from '@betterbarmm/editorial'
import { SectionTitle } from '../../_components/page-figures'
import { TONES, YearHero } from '../../_components/year-hero'
import { LATEST_YEAR, budgetFor, percent, peso } from '@betterbarmm/budget-data'
import { YearLink } from '../../_components/year-link'
import { notFound } from 'next/navigation'
import { Masthead } from '../../_components/budget-parts'
import { ProvisionList } from '../../_components/provision-list'
import { SectorIcon } from '../../_components/sector-icon'
import { Money } from '../../_components/money'
import { HEAD_ROW, ROW, SUB, TABLE, TD, TD_NUM, TH, TH_NUM } from '../../_components/table'
import { sectorTrend } from '../../_components/budget-trend'

/* No `generateStaticParams`. These pages read `?fy=`, so what they render
   depends on the query string and there is no one page to prerender — an
   office's FY 2026 page and its FY 2025 page are the same route. They are
   rendered on demand instead, which is the cost of switching the year in
   place rather than giving each year its own path. */
export async function generateMetadata({
	params,
	searchParams,
}: {
	params: Promise<{ slug: string }>
	searchParams: Promise<{ fy?: string }>
}): Promise<Metadata> {
	const { budget, findSector } = budgetFor((await searchParams).fy)
	const sector = findSector((await params).slug)
	if (!sector) return { title: 'Sector not found' }

	return {
		title: sector.name,
		description: `${sector.count} lines of the FY ${budget.fiscalYear} Bangsamoro budget are about ${sector.name.toLowerCase()} — ${sector.description}`,
	}
}

export default async function SectorPage({
	params,
	searchParams,
}: {
	params: Promise<{ slug: string }>
	searchParams: Promise<{ fy?: string }>
}) {
	const fy = (await searchParams).fy
	const { budget, findSector, sectorContents } = budgetFor(fy)
	const sector = findSector((await params).slug)
	if (!sector) notFound()

	const { programs, counted, provisions } = sectorContents(sector.tag)
	/* A sub-program under a row of this sector is already inside that row, so
	   its money is counted once, through the parent. */
	const once = new Set(counted.map((program) => program.id))
	const years = (sectorTrend(sector.slug) ?? [[budget.fiscalYear, sector.total]]).map(([year, all]) => ({ year, amounts: { all } }))

	// Which offices spend on this, largest first. The point of the page: a
	// sector is almost never one ministry's business.
	const byOffice = [
		...programs.reduce((offices, program) => {
			const one = offices.get(program.officeSlug) ?? {
				slug: program.officeSlug,
				name: program.office,
				total: 0,
				count: 0,
			}
			if (once.has(program.id)) one.total += program.total
			one.count += 1
			return offices.set(program.officeSlug, one)
		}, new Map<string, { slug: string; name: string; total: number; count: number }>()),
	]
		.map(([, one]) => one)
		.sort((a, b) => b.total - a.total)

	return (
		<>
			<Masthead
				back={{ href: '/sectors', label: 'All sectors' }}
				kicker={`Sector · fiscal year ${budget.fiscalYear}`}
				title={sector.name}
				mark={
					<SectorIcon slug={sector.slug} className='size-9 text-[var(--brass)] lg:size-11' />
				}
				lead={
					<>
						{sector.description}. Everything the Act says on it, wherever in the Act it says it —{' '}
						{byOffice.length === 1
							? 'all of it in one office'
							: `spread across ${byOffice.length} offices`}
						.
					</>
				}
			>
				<YearHero
					path={`/sectors/${sector.slug}`}
					fy={budget.fiscalYear}
					standard={LATEST_YEAR}
					label={`In lines about ${sector.name}, FY ${budget.fiscalYear}`}
					parts={[{ key: 'all', label: sector.name, tone: TONES[0]! }]}
					years={years}
				>
					<p>
						{peso(sector.total)} exactly, {percent((sector.total / budget.total) * 100, 1)} of the Act: {programs.length} {programs.length === 1 ? 'program' : 'programs'} in{' '}
						{byOffice.length} {byOffice.length === 1 ? 'office' : 'offices'}, and {provisions.length} {provisions.length === 1 ? 'rule' : 'rules'} in the Act. A line can be about more than one
						sector, so sectors are never added together.
					</p>
				</YearHero>
			</Masthead>

			{/* ---- Who spends it ---- */}
			{byOffice.length > 0 ? (
				<section className='bb-container section-band'>
					<SectionTitle
						title={byOffice.length === 1 ? 'One office spends on this' : `${byOffice.length} offices spend on this`}
						lead='The Act files money by office, so a sector is scattered through it. This is the scatter, gathered.'
					/>

					{/* A table (user decision): the office, how many of its programs, and what they come to. */}
					<table className={`${TABLE} mt-6`}>
						<caption className='sr-only'>Offices that spend on {sector.name.toLowerCase()}</caption>
						<thead>
							<tr className={HEAD_ROW}>
								<th scope='col' className={TH}>
									Office
								</th>
								<th scope='col' className={`${TH_NUM} hidden sm:table-cell`}>
									Programs
								</th>
								<th scope='col' className={TH_NUM}>
									Amount
								</th>
							</tr>
						</thead>
						<tbody>
							{byOffice.map((office) => (
								<tr key={office.slug} className={ROW}>
									<th scope='row' className={`${TD} font-normal`}>
										<YearLink
											href={`/offices/${office.slug}`}
											className='inline-flex items-baseline gap-2 text-[0.90625rem] font-semibold tracking-[-0.02em] text-[var(--ink)] transition hover:text-[var(--accent)]'
										>
											{office.name}
											<ArrowUpRightIcon className='size-3.5 shrink-0 text-[var(--ink-3)]' aria-hidden='true' />
										</YearLink>
									</th>
									<td className={`${TD_NUM} hidden font-mono text-[0.75rem] text-[var(--ink-3)] sm:table-cell`}>{office.count}</td>
									<td className={TD_NUM}>
										<Money amount={office.total} />
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</section>
			) : null}

			{/* ---- The programs ---- */}
			{programs.length > 0 ? (
				<section className='bb-container section-band'>
					<SectionTitle
						title={`${programs.length} ${programs.length === 1 ? 'program' : 'programs'}, largest first`}
						lead={`Each is a row the Act prints against an office, tagged to this sector. Amounts are exactly as printed — ${percent(
							(sector.total / budget.total) * 100,
						)} of the region's total sits in these rows, a sub-program counted once, inside the program it is printed under. A line counted here may be counted under another sector too.`}
					/>

					{/* A table (user decision): the program as the Act prints its path, the office, the amount. */}
					<table className={`${TABLE} mt-6`}>
						<caption className='sr-only'>Programs tagged to {sector.name.toLowerCase()}</caption>
						<thead>
							<tr className={HEAD_ROW}>
								<th scope='col' className={TH}>
									Program
								</th>
								<th scope='col' className={`${TH} hidden lg:table-cell`}>
									Office
								</th>
								<th scope='col' className={TH_NUM}>
									Amount
								</th>
							</tr>
						</thead>
						<tbody>
							{programs.slice(0, 40).map((program) => (
								<tr key={program.id} className={ROW}>
									<th scope='row' className={`${TD} font-normal`}>
										<span className='block text-[0.875rem] font-medium leading-snug text-[var(--ink)]'>{program.path}</span>
										<YearLink href={`/offices/${program.officeSlug}`} className={`${SUB} rule-link w-fit lg:hidden`}>
											{program.office}
										</YearLink>
									</th>
									<td className={`${TD} hidden w-[16rem] text-[0.78125rem] leading-snug lg:table-cell`}>
										<YearLink href={`/offices/${program.officeSlug}`} className='rule-link text-[var(--ink-2)]'>
											{program.office}
										</YearLink>
									</td>
									<td className={TD_NUM}>
										<Money amount={program.total} />
									</td>
								</tr>
							))}
						</tbody>
					</table>

					{programs.length > 40 ? (
						<Rise distance={12}>
							<YearLink
								href={`/programs?q=${encodeURIComponent(sector.tag)}`}
								className='bb-btn bb-btn-ghost mt-8'
							>
								All {programs.length} in the program browser
								<ArrowUpRightIcon size={14} aria-hidden='true' />
							</YearLink>
						</Rise>
					) : null}
				</section>
			) : null}

			{/* ---- The rules ---- */}
			{provisions.length > 0 ? (
				/* The one section set on a ground rather than on paper. The rules are
				   quoted text where every other section on the page is figures, and
				   the tint is what separates the Act's own words from our tables
				   without a heading having to say so.

				   The ground is on the section and the rhythm on the div inside it,
				   because `bb-container` caps the width — left on the same element the
				   tint would have stopped at the text column and read as a panel
				   floating in the page rather than as a band across it. */
				<section className='tv-wash'>
					<div className='bb-container section-band'>
						<SectionTitle
							title={`${provisions.length} ${provisions.length === 1 ? 'rule' : 'rules'} attached to this money`}
							lead='A special provision is the condition Parliament put on an appropriation — who it must reach, what it may not be spent on, what has to be reported and to whom. These are the ones about this sector, quoted in full.'
						/>

						<div className='mt-6'>
							<ProvisionList provisions={provisions} showOffice />
						</div>
					</div>
				</section>
			) : null}
		</>
	)
}
