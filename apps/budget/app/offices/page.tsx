import type { Metadata } from 'next'
import { LATEST_YEAR, budgetFor, percent } from '@betterbarmm/budget-data'
import { Masthead } from '../_components/budget-parts'
import { OfficeList } from '../_components/office-list'
import { SectionTitle } from '../_components/page-figures'
import { officeTrend, regionTrend } from '../_components/budget-trend'
import { GREY, TONES, YearHero, type HeroPart } from '../_components/year-hero'

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ fy?: string }> }): Promise<Metadata> {
	const { budget, offices } = budgetFor((await searchParams).fy)
	return {
		title: 'Every office',
		description: `All ${offices.length} ministries, offices, attached agencies and special purpose funds in the FY ${budget.fiscalYear} Bangsamoro budget, with what each was appropriated.`,
	}
}

export default async function OfficesPage({ searchParams }: { searchParams: Promise<{ fy?: string }> }) {
	const { budget, offices } = budgetFor((await searchParams).fy)

	/* How few offices it takes to reach half the Act. This is why the list is
	   ordered by size rather than by the Act's own part numbers, so the header
	   says it instead of announcing the sort order. It is counted rather than
	   stated: it is four in FY 2026 and two in FY 2021, and a sentence that
	   named a number would be wrong in most years. */
	let running = 0
	let toHalf = 0
	for (const office of offices) {
		running += office.totals.total
		toHalf += 1
		if (running >= budget.total / 2) break
	}

	// The year's 4 largest, each followed by name through every Act; the rest of each Act is one grey.
	const leads = offices.slice(0, 4)
	const parts: HeroPart[] = [
		...leads.map((o, i) => ({ key: o.slug, label: o.name.replace(/^Ministry of (the )?/, ''), tone: TONES[i]!, href: `/offices/${o.slug}` })),
		{ key: 'other', label: 'Everything else', tone: GREY },
	]
	const years = regionTrend.map(([year, total]) => {
		const amounts: Record<string, number> = Object.fromEntries(leads.map((o) => [o.slug, year === budget.fiscalYear ? o.totals.total : (officeTrend(o.slug)?.find(([y]) => y === year)?.[1] ?? 0)]))
		return { year, amounts: { ...amounts, other: total - Object.values(amounts).reduce((a, b) => a + b, 0) } }
	})

	return (
		<>
			<Masthead
				kicker={`Fiscal year ${budget.fiscalYear}`}
				title='Offices'
				lead={`Every ministry, office, commission and special purpose fund the Act gives money to, largest first.`}
			>
				<YearHero path='/offices' fy={budget.fiscalYear} standard={LATEST_YEAR} label={`The region’s Act by office, FY ${budget.fiscalYear}`} parts={parts} years={years}>
					<p>
						{offices.length} ministries, offices, commissions and funds are in this Act, and the largest {toHalf} hold {percent((running / budget.total) * 100, 0)} of it. The columns follow the
						4 largest of FY {budget.fiscalYear} through every other year.
					</p>
				</YearHero>
			</Masthead>

			<section className='tv-wash'>
				<div className='bb-container section-band'>
					<SectionTitle title='Every office, by what it holds' lead='How each splits its money between people, running costs and capital outlay.' className='mb-8' />
					<OfficeList offices={offices} />
				</div>
			</section>
		</>
	)
}
