import type { Metadata } from 'next'
import { FISCAL_YEARS, LATEST_YEAR, budgetFor, pesoShort } from '@betterbarmm/budget-data'
import { Suspense } from 'react'
import { BrowserSkeleton } from '../_components/browser-skeleton'
import { Masthead, SourceNote } from '../_components/budget-parts'
import { ProgramBrowser } from '../_components/program-browser'
import { SectionTitle } from '../_components/page-figures'
import { GREY, TONES, YearHero, type HeroPart } from '../_components/year-hero'

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ fy?: string }> }): Promise<Metadata> {
	const { budget, programs } = budgetFor((await searchParams).fy)
	return {
		title: 'Every program',
		description: `All ${programs.length} programs and sub-programs in the FY ${budget.fiscalYear} Bangsamoro budget, searchable by sector — scholarships, health facilities, farm-to-market roads.`,
	}
}

/* Programs only, not their sub-programs: a sub-program's money is already inside its program, so counting both would
   put some pesos in twice. */
const rankedIn = (year: number) => budgetFor(year).programs.filter((program) => program.level === 'program').sort((a, b) => b.total - a.total)

const PARTS: HeroPart[] = [
	{ key: 'top', label: 'The 10 largest programs', tone: TONES[0]! },
	{ key: 'rest', label: 'Every other program', tone: TONES[1]! },
	{ key: 'none', label: 'Not under any program', tone: GREY },
]
const YEARS = [...FISCAL_YEARS].reverse().map((year) => {
	const ranked = rankedIn(year)
	const sum = (rows: typeof ranked) => rows.reduce((t, program) => t + program.total, 0)
	return { year, amounts: { top: sum(ranked.slice(0, 10)), rest: sum(ranked.slice(10)), none: Math.max(0, budgetFor(year).budget.total - sum(ranked)) } }
})

export default async function ProgramsPage({ searchParams }: { searchParams: Promise<{ fy?: string }> }) {
	const fy = (await searchParams).fy
	const { budget, programs, sectors } = budgetFor(fy)
	const ranked = rankedIn(budget.fiscalYear)
	const biggest = ranked[0]!
	let running = 0
	let toHalf = 0
	for (const program of ranked) {
		running += program.total
		toHalf += 1
		if (running >= budget.total / 2) break
	}

	return (
		<>
			<Masthead
				kicker={`Fiscal year ${budget.fiscalYear}`}
				title='Programs'
				lead={`All ${programs.length} programs and sub-programs in the Act, searchable by name, office and sector, largest first.`}
			>
				<YearHero path='/programs' fy={budget.fiscalYear} standard={LATEST_YEAR} label={`The region’s Act by program, FY ${budget.fiscalYear}`} parts={PARTS} years={YEARS}>
					<p>
						{ranked.length} programs, with {programs.length - ranked.length} sub-programs inside them. The largest {toHalf} hold half of the Act, and the largest of all is {biggest.name}, at{' '}
						{pesoShort(biggest.total)}.
					</p>
				</YearHero>
			</Masthead>

			<section className='tv-wash'>
				<div className='bb-container section-band'>
				<SectionTitle title='Every program, largest first' lead='Search by name, or narrow it to a sector.' className='mb-8' />
				{/* The browser reads `?q=`, which puts it behind a Suspense boundary or
				    the whole route falls out of prerendering. */}
				<Suspense
					fallback={<BrowserSkeleton kind='programs' label={`Loading ${programs.length} programs…`} />}
				>
					{/* Eight chips, not 38. They are a shortcut for the commonest questions,
					    not the index — that is the sectors page, linked beside them. */}
					<ProgramBrowser programs={programs} sectors={sectors} />
				</Suspense>

				<SourceNote what='Every figure on this page' fy={fy} />
				</div>
			</section>
		</>
	)
}
