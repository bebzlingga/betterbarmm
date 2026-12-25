import { ArrowUpRightIcon } from '@phosphor-icons/react/ssr'
import type { Metadata } from 'next'
import { FISCAL_YEARS, LATEST_YEAR, budgetFor, percent, peso, pesoShort, type Office } from '@betterbarmm/budget-data'
import { YearLink } from '../../_components/year-link'
import { notFound } from 'next/navigation'
import { Masthead, SourceNote } from '../../_components/budget-parts'
import { SectionTitle } from '../../_components/page-figures'
import { CLASSES, YearHero, type HeroYear } from '../../_components/year-hero'
import { ObjectTree, ProgramTree } from '../../_components/budget-trees'
import { ProvisionList } from '../../_components/provision-list'
import { Money } from '../../_components/money'
import { HEAD_ROW, ROW, TABLE, TD, TD_NUM, TH, TH_NUM } from '../../_components/table'
import { officeTrend } from '../../_components/budget-trend'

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
	const { budget, findOffice } = budgetFor((await searchParams).fy)
	const office = findOffice((await params).slug)
	if (!office) return { title: 'Office not found' }

	return {
		title: office.name,
		description: `${office.name} was appropriated ${peso(office.totals.total)} in the FY ${
			budget.fiscalYear
		} Bangsamoro budget — ${percent(office.share)} of the region's total. What it is funded to do, line by line.`,
	}
}

/**
 * The line that says what kind of office this is, in words rather than in the
 * Act's categories.
 *
 * "Special Purpose Fund" and "Other Executive Office" are terms of art that
 * mean something precise and nothing obvious, and an office page that opens
 * with one has lost the reader on the first line.
 */
function whatItIs(office: Office): string {
	if (office.kind === 'special_purpose_fund') {
		return 'A special purpose fund: money set aside for one thing across the whole region, released to the offices that spend it rather than budgeted inside any of them.'
	}
	if (office.parent) {
		return `An agency attached to the ${office.parent.name}. It is budgeted separately, with its own programs and its own figures, and its appropriation is not counted inside its parent's.`
	}
	if (office.budgetGroup === 'Other Executive Offices') {
		return 'An executive office outside the ministries — budgeted in its own right rather than under one of them.'
	}
	const type = office.officeType.toLowerCase()
	return `${/^[aeiou]/.test(type) ? 'An' : 'A'} ${type} of the Bangsamoro Government, budgeted as Part ${office.code} of the Act.`
}

/** The office in every Act that has it, under whichever name that Act prints: its money by kind, and its own address that year. */
const yearsOf = (office: Office): HeroYear[] => {
	const line = officeTrend(office.slug)
	return [...FISCAL_YEARS].reverse().flatMap((year) => {
		const then = budgetFor(year).offices.find((o) => o.slug === office.slug || (line && officeTrend(o.slug) === line))
		return then ? [{ year, amounts: then.totals, path: `/offices/${then.slug}` }] : []
	})
}

export default async function OfficePage({
	params,
	searchParams,
}: {
	params: Promise<{ slug: string }>
	searchParams: Promise<{ fy?: string }>
}) {
	const fy = (await searchParams).fy
	const { budget, findOffice, offices, provisionsFor } = budgetFor(fy)
	const office = findOffice((await params).slug)
	if (!office) notFound()


	const rules = provisionsFor(office.slug)
	const years = yearsOf(office)

	// Where it sits among the offices that are budgeted in their own right.
	const peers = offices.filter((one) => one.kind !== 'sub_office')
	const rank = peers.findIndex((one) => one.slug === office.slug) + 1

	// This office's own projects grouped by area, largest first. Built here
	// rather than filtered out of the workspace-wide grouping, so it stays
	// correct if a second office is ever given a project list of its own.
	const projectsHere = [
		...office.projects.reduce((groups, project) => {
			const group = groups.get(project.province) ?? { province: project.province, count: 0, total: 0 }
			group.count += 1
			group.total += project.amount
			return groups.set(project.province, group)
		}, new Map<string, { province: string; count: number; total: number }>()),
	]
		.map(([, group]) => group)
		.sort((a, b) => b.total - a.total)

	return (
		<div>
			<Masthead
				back={{ href: '/offices', label: 'All offices' }}
				kicker={`${office.officeType} · Part ${office.code} of ${budget.act}`}
				title={office.name}
				/* What the office is, then where its figures came from, in one
				   paragraph. The provenance used to sit at the foot of the page as a
				   note of its own; it is the first thing to know about a page of
				   figures rather than the last, and run on from the description it
				   reads as a sentence instead of a footnote. */
				lead={
					<>
						<span>{whatItIs(office)}</span>
						{office.parent ? (
							<>
								{' '}
								<YearLink href={`/offices/${office.parent.slug}`} className='rule-link'>
									See the {office.parent.name}
								</YearLink>
								.
							</>
						) : null}{' '}
						<SourceNote pages={office.sourcePages} what='Figures' fy={fy} inline />
					</>
				}
			>
				<YearHero
					path={`/offices/${office.slug}`}
					fy={budget.fiscalYear}
					standard={LATEST_YEAR}
					label={`Given to this office, FY ${budget.fiscalYear}`}
					parts={CLASSES}
					years={years}
				>
					<p>
						{peso(office.totals.total)} exactly, {percent(office.share, 1)} of the whole budget{rank > 0 && !office.parent ? `, number ${rank} of ${peers.length} offices by size` : ''}.
						{office.subOffices.length ? ` With its attached agencies it comes to ${pesoShort(office.totalWithSubOffices)}.` : ''} Personnel is salaries and benefits, operating is what
						running the office costs day to day, and capital is what outlasts the year: roads, buildings, equipment.
						{years.length === 1 ? ` Only the FY ${budget.fiscalYear} Act names it.` : years.length < FISCAL_YEARS.length ? ' A year with no column is one whose Act does not name this office.' : ''}
					</p>
				</YearHero>
			</Masthead>

			{/* ---- What it is funded to do ---- */}
			{office.programs.length ? (
				<section className='bb-container section-band'>
					<SectionTitle
						title='The programs the Act pays for'
						lead='Every office is budgeted under the same three headings — running the office, supporting the work, and the work itself. What is under Operations is what this office actually does.'
					/>

					<div className='mt-6'>
						<ProgramTree lines={office.programs} />
					</div>

					{/* Said once, here, rather than as a footnote on every row it
					    applies to. */}
					<p className='mt-6 text-[0.75rem] leading-6 text-[var(--ink-3)]'>
						Rows are reproduced as the Act prints them. In several offices Personnel Services is
						printed against Operations as a whole and not against the programs beneath it, so a
						column of program rows can total less than the heading above it.
					</p>
				</section>
			) : null}

			{/* ---- What it is spent on ---- */}
			{office.objects.length ? (
				<section className='bb-container section-band'>
					<SectionTitle
						title='Every object of expenditure'
						lead='The other half of the Act: the same money again, sorted by what it buys rather than by what it is for. Salaries by kind, then every running cost down to the fuel and the water bill, then whatever is being built or bought outright.'
					/>

					<div className='mt-6'>
						<ObjectTree lines={office.objects} whole={office.totals.total} />
					</div>
				</section>
			) : null}

			{/* ---- The rules on the money ---- */}
			{rules.length ? (
				/* The one section on a ground rather than on paper. The rules are the
				   Act's own words where every other section here is our table of its
				   figures, and the tint says so without a heading having to.

				   The ground goes on the section and the rhythm on the div inside it,
				   because `bb-container` caps the width — left on one element the tint
				   would stop at the text column and read as a floating panel rather
				   than a band across the page. The tint is also the divider, so the
				   rule that every other section carries comes off. */
				<section className='tv-wash'>
					<div className='bb-container section-band'>
						<SectionTitle
							title={`${rules.length} ${rules.length === 1 ? 'rule is' : 'rules are'} attached to this money`}
							lead={`The special provisions for this office: the conditions Parliament put on the ${pesoShort(
								office.totals.total,
							)} above — who it must reach, what it may not be spent on, and what has to be reported. Quoted in full, because a paraphrase of a rule is a different rule.`}
						/>

						<div className='mt-6'>
							<ProvisionList provisions={rules} />
						</div>
					</div>
				</section>
			) : null}

			{/* ---- Attached agencies ---- */}
			{office.subOffices.length ? (
				<section className='bb-container section-band'>
					<SectionTitle
						title={`${office.subOffices.length} ${office.subOffices.length === 1 ? 'agency is' : 'agencies are'} budgeted under this office`}
						lead={`Each has its own appropriation and its own pages in the Act. The ${pesoShort(
							office.totals.total,
						)} above does not include them; together with this office they come to ${pesoShort(
							office.totalWithSubOffices,
						)}.`}
					/>

					{/* A table (user decision): each agency and its own appropriation. */}
					<table className={`${TABLE} mt-6`}>
						<caption className='sr-only'>Agencies budgeted under {office.name}</caption>
						<thead>
							<tr className={HEAD_ROW}>
								<th scope='col' className={TH}>
									Agency
								</th>
								<th scope='col' className={TH_NUM}>
									Amount
								</th>
							</tr>
						</thead>
						<tbody>
							{office.subOffices.map((sub) => (
								<tr key={sub.slug} className={ROW}>
									<th scope='row' className={`${TD} font-normal`}>
										<YearLink
											href={`/offices/${sub.slug}`}
											className='inline-flex items-baseline gap-2 text-[0.90625rem] font-semibold tracking-[-0.02em] text-[var(--ink)] transition hover:text-[var(--accent)]'
										>
											{sub.name}
											<ArrowUpRightIcon className='size-3.5 shrink-0 text-[var(--ink-3)]' aria-hidden='true' />
										</YearLink>
									</th>
									<td className={TD_NUM}>
										<Money amount={sub.total} />
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</section>
			) : null}

			{/* ---- What it is building ---- */}
			{office.projects.length ? (
				<section className='bb-container section-band'>
					<SectionTitle
						title={`${office.projects.length} named projects, each with its place`}
						lead={`This office is the only one in the Act whose construction is listed project by project — ${pesoShort(
							office.projects.reduce((sum, project) => sum + project.amount, 0),
						)} across ${projectsHere.length} provinces and areas, each with the road, bridge or building it pays for named, and most with the barangay or municipality.`}
					>
						<YearLink href='/projects' className='rule-link shrink-0 text-[0.8125rem]'>
							Search every project
						</YearLink>
					</SectionTitle>

					{/* A table (user decision): each area, how many projects, what they come to; a row's name lists them. */}
					<table className={`${TABLE} mt-6`}>
						<caption className='sr-only'>{office.name}’s projects by area</caption>
						<thead>
							<tr className={HEAD_ROW}>
								<th scope='col' className={TH}>
									Area
								</th>
								<th scope='col' className={TH_NUM}>
									Projects
								</th>
								<th scope='col' className={TH_NUM}>
									Amount
								</th>
							</tr>
						</thead>
						<tbody>
							{projectsHere.map((group) => (
								<tr key={group.province} className={ROW}>
									<th scope='row' className={`${TD} font-normal`}>
										<YearLink
											href={`/projects?q=${encodeURIComponent(group.province)}`}
											className='inline-flex items-baseline gap-2 text-[0.90625rem] font-semibold tracking-[-0.02em] text-[var(--ink)] transition hover:text-[var(--accent)]'
										>
											{group.province}
											<ArrowUpRightIcon className='size-3.5 shrink-0 text-[var(--ink-3)]' aria-hidden='true' />
										</YearLink>
									</th>
									<td className={`${TD_NUM} font-mono text-[0.75rem] text-[var(--ink-3)]`}>{group.count}</td>
									<td className={TD_NUM}>
										<Money amount={group.total} />
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</section>
			) : null}
		</div>
	)
}
