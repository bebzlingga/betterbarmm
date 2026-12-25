import type { Metadata } from 'next'
import { budgetFor } from '@betterbarmm/budget-data'
import { Suspense } from 'react'
import { BrowserSkeleton } from '../_components/browser-skeleton'
import { Masthead, SourceNote } from '../_components/budget-parts'
import { ProjectBrowser } from '../_components/project-browser'
import { ProjectHero, ProjectLists } from '../_components/project-charts'
import { otherYearsFor, RepeatProjects } from '../_components/repeat-projects'
import { ProjectMap } from '../_components/project-map'
import { SectionTitle } from '../_components/page-figures'

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ fy?: string }> }): Promise<Metadata> {
	const { budget, projects } = budgetFor((await searchParams).fy)
	return {
		title: 'What is being built',
		description: `All ${projects.length} roads, bridges, flood control structures and buildings the Ministry of Public Works is funded to build in FY ${budget.fiscalYear}, searchable by barangay and municipality.`,
	}
}

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<{ fy?: string }> }) {
	const fy = (await searchParams).fy
	const { budget, projects, projectKinds, projectsByProvince } = budgetFor(fy)

	const areas = projectsByProvince.map((group) => ({
		province: group.province,
		count: group.projects.length,
		total: group.total,
	}))

	return (
		<>
			<Masthead
				kicker={`Fiscal year ${budget.fiscalYear} · Ministry of Public Works`}
				title='Projects'
				lead={`All ${projects.length} construction projects the Act itemises, each under the province or area it is listed in: roads, bridges, flood control and buildings, by area and by kind.`}
			>
				<ProjectHero fy={budget.fiscalYear} />
			</Masthead>

			<section className='tv-wash'>
				<div className='bb-container section-band'>
					<SectionTitle title='Where and what' lead='Each project is listed under one area. It can be more than one kind of work, a road with a bridge on it is both, so the kinds overlap and are never added up.' className='mb-8' />
					<ProjectLists fy={budget.fiscalYear} />
				</div>
			</section>

			{/* Where each project is, read out of its own name. */}
			{/* A light band rather than a full section (user decision): what the map shows on the left, the door to it on the
			    right, on one centred row — the map opens over the page, as the incident map does. */}
			<section>
				<div className='bb-container section-band'>
					<SectionTitle title='On the map' lead='Every project whose name says where it is, on that barangay or municipality. Zoom in on a place and click a dot to see what is being built there.'>
					<ProjectMap projects={projects} fy={fy} title={`Where the FY ${budget.fiscalYear} projects are`} />
					</SectionTitle>
				</div>
			</section>

			<section id='browse' className='tv-wash scroll-mt-[var(--site-header-h)]'>
				<div className='bb-container section-band'>
				<SectionTitle title='Every project, largest first' lead='Search a barangay, a municipality or a kind of work, or narrow it by area.' className='mb-8' />
				<Suspense
					fallback={<BrowserSkeleton kind='projects' label={`Loading ${projects.length} projects…`} />}
				>
					<ProjectBrowser
						projects={projects}
						areas={areas}
						kinds={projectKinds}
						fiscalYear={budget.fiscalYear}
						repeats={otherYearsFor(budget.fiscalYear)}
					/>
				</Suspense>

				<SourceNote
					pages={projects.map((project) => project.source_page ?? 0).filter(Boolean)}
					what='Every project on this page'
					fy={fy}
				/>
				</div>
			</section>

			{/* Across all seven Acts, whatever year is open above: a phase is only legible next to the others. */}
			<section className='bb-container section-band'>
				<SectionTitle title='Funded in more than one Act' lead='The same road, bridge or flood wall, appropriated again in a later year. Each Act shows one phase; together they show what the work costs.' />
				<div className='mt-8'>
					<RepeatProjects />
				</div>
			</section>
		</>
	)
}
