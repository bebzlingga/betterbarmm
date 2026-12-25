import type { Metadata } from 'next'
import { budgetFor } from '@betterbarmm/budget-data'
import { Masthead, SourceNote } from '../_components/budget-parts'
import { SectorHero } from '../_components/sector-hero'
import { SectorList } from '../_components/sector-list'
import { SectionTitle } from '../_components/page-figures'

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ fy?: string }> }): Promise<Metadata> {
	const { budget } = budgetFor((await searchParams).fy)
	return {
		title: 'By sector',
		description: `The FY ${budget.fiscalYear} Bangsamoro budget sorted by what the money is for rather than who spends it — ${budget.sectorCount} sectors, from health and education to water, shari'ah and Marawi rehabilitation.`,
	}
}

export default async function SectorsPage({ searchParams }: { searchParams: Promise<{ fy?: string }> }) {
	const fy = (await searchParams).fy
	const { budget, sectors } = budgetFor(fy)

	return (
		<>
			<Masthead
				kicker={`Fiscal year ${budget.fiscalYear}`}
				title='Sectors'
				lead='Not who spends it, but what the region spends it on: every line of the Act filed under the subject it pays for, ranked. A line can sit under more than one, so the columns never add up to the Act.'
			>
				<SectorHero fy={budget.fiscalYear} />
			</Masthead>

			<section className='tv-wash'>
				<div className='bb-container section-band'>
				<SectionTitle title='Every sector, ranked' lead='Search a subject, or open one for every line filed under it.' className='mb-8' />
				<SectorList sectors={sectors} />

				<SourceNote what='Every line on this page' fy={fy} />
				</div>
			</section>
		</>
	)
}