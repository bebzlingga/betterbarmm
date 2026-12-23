import type { Metadata } from 'next'
import { MagnifyingGlassIcon, MapTrifoldIcon } from '@phosphor-icons/react/ssr'
import Form from 'next/form'
import Link from 'next/link'
import { Hero } from './_components/hero'
import { MpwExplorer } from './_components/mpw-explorer'
import { Figures, YearBars, peso } from './_components/parts'
import { WorksExplorer } from './_components/works-explorer'
import { KINDS, fundLabel, mpw, mpwAreas, mpwByAct, mpwData, mpwFunds, mpwYears } from './_lib/mpw'
import { workAreas, workKinds, workYears, works } from './_lib/works'

type Search = { view?: string; area?: string; q?: string; kind?: string; status?: string; year?: string }

export async function generateMetadata({ searchParams }: { searchParams: Promise<Search> }): Promise<Metadata> {
	return (await searchParams).view === 'acts'
		? {
				title: 'In the budget Acts',
				description: 'Every infrastructure project the Bangsamoro General Appropriations Acts name under the Ministry of Public Works since FY 2020, with the tracker project and the bid notice that are likely it.',
				alternates: { canonical: '/?view=acts' },
			}
		: { alternates: { canonical: '/' } }
}

/* The projects page, two ways: the projects the ministry files in its tracker, and the projects the budget Acts name.
   The same works seen from the two ends, the money and the ground; each joins the other where a match is found. */
export default async function PublicWorksHome({ searchParams }: { searchParams: Promise<Search> }) {
	const initial = await searchParams
	const acts = initial.view === 'acts'
	const cost = (ps: typeof mpw) => ps.reduce((s, p) => s + p.cost, 0)
	const of = (y: number) => mpw.filter((p) => p.year === y)
	const actsOf = (y: number) => works.filter((w) => w.year === y)
	const appropriated = works.reduce((s, w) => s + w.amount, 0)
	const found = works.filter((w) => mpwByAct.has(w.id)).length
	const odd = mpw.filter((p) => p.costNote).length
	const asOf = new Date(`${mpwData.generatedAt}T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

	const tab = (on: boolean) =>
		`flex h-9 min-w-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full px-3.5 text-[0.75rem] font-semibold transition-colors sm:px-4 sm:text-[0.8125rem] ${on ? 'bg-[var(--ink)] text-[var(--paper)]' : 'text-[var(--ink-2)] hover:text-[var(--ink)]'}`

	// Which list: tabs, at the left of either list's own bar.
	const tabs = (
		<nav aria-label='Which projects' className='my-2.5 flex rounded-full border border-[var(--rule)] bg-[var(--paper)] p-1 max-sm:w-full max-sm:*:flex-1'>
			<Link href='/' scroll={false} aria-current={acts ? undefined : 'page'} className={tab(!acts)}>
				In the ministry&rsquo;s tracker <span className='num font-medium opacity-75 max-sm:hidden'>{mpw.length.toLocaleString('en-PH')}</span>
			</Link>
			<Link href='/?view=acts' scroll={false} aria-current={acts ? 'page' : undefined} className={tab(acts)}>
				In the budget Acts <span className='num font-medium opacity-75 max-sm:hidden'>{works.length.toLocaleString('en-PH')}</span>
			</Link>
		</nav>
	)

	return (
		<>
			<Hero
				title='What is being built'
				lede={
					acts
						? `The ${works.length.toLocaleString('en-PH')} projects the budget Acts have named for the Ministry of Public Works since FY ${workYears[0]}: where each is, what was set aside for it, and whether the ministry’s tracker has it.`
						: `The ${mpw.length.toLocaleString('en-PH')} projects in the Ministry of Public Works’ own tracker, ${mpwYears[0]} to ${mpwYears.at(-1)}: where each is, what it cost, who built it and whether it is finished.`
				}
				side={
					acts ? (
						<YearBars bars={workYears.map((year) => ({ year, value: actsOf(year).reduce((s, w) => s + w.amount, 0) }))} caption='Set aside in each year’s Act' />
					) : (
						<YearBars bars={mpwYears.map((year) => ({ year, value: cost(of(year)) }))} caption='Cost by the year funded, as the tracker gives it' />
					)
				}
			>
				<div className='mt-8 flex flex-wrap gap-3'>
					{/* Next's form, not a plain one: the page streams in, so a full load would look for #projects before it is there. */}
					<Form action='/#projects' role='search' className='relative w-full sm:max-w-80'>
						{acts ? <input type='hidden' name='view' value='acts' /> : null}
						<MagnifyingGlassIcon size={17} weight='bold' aria-hidden='true' className='pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-[#8a2418]' />
						<input
							name='q'
							type='search'
							required
							aria-label='Find a project by town, barangay, road or contractor'
							placeholder='Your town, barangay or road'
							className='h-12 w-full rounded-full bg-white pl-12 pr-5 text-[1rem] text-[#15171a] outline-none placeholder:text-[#5c6066] focus-visible:ring-4 focus-visible:ring-[#f1c453]'
						/>
					</Form>
					<a href='#map' className='inline-flex h-12 items-center gap-2 rounded-full border border-white/45 px-5 text-[0.875rem] font-semibold text-white transition hover:border-white hover:bg-white/10'>
						<MapTrifoldIcon size={17} weight='bold' aria-hidden='true' />
						Open the map
					</a>
				</div>
			</Hero>

			{acts ? (
				<Figures
					title='Since FY 2020'
					note='Counted off the projects each General Appropriations Act names one by one. An appropriation is what was set aside, not what was spent or built.'
					years={workYears}
					items={[
						{ value: works.length.toLocaleString('en-PH'), label: 'Projects named', series: workYears.map((y) => actsOf(y).length) },
						{ value: peso(appropriated), label: 'Appropriated', series: workYears.map((y) => actsOf(y).reduce((s, w) => s + w.amount, 0)) },
						{ value: found.toLocaleString('en-PH'), label: 'Found in the ministry’s tracker', series: workYears.map((y) => actsOf(y).filter((w) => mpwByAct.has(w.id)).length) },
						{ value: `${Math.round((found / works.length) * 100)}%`, label: 'Of the Acts’ projects found there', series: workYears.map((y) => (actsOf(y).filter((w) => mpwByAct.has(w.id)).length / actsOf(y).length) * 100) },
					]}
				/>
			) : (
				<Figures
					title={`Since ${mpwYears[0]}`}
					note={`Counted off E-BARMM as of ${asOf}. Cost is what the tracker gives; ${odd} of its figures look mis-entered and are counted as given.`}
					years={mpwYears}
					items={[
						{ value: mpw.length.toLocaleString('en-PH'), label: 'Projects', series: mpwYears.map((y) => of(y).length) },
						{ value: peso(cost(mpw)), label: 'Cost', series: mpwYears.map((y) => cost(of(y))) },
						{ value: mpw.filter((p) => p.status === 'completed').length.toLocaleString('en-PH'), label: 'Completed', series: mpwYears.map((y) => of(y).filter((p) => p.status === 'completed').length) },
						{ value: mpw.filter((p) => p.act).length.toLocaleString('en-PH'), label: 'Matched to a line of the budget', series: mpwYears.map((y) => of(y).filter((p) => p.act).length) },
					]}
				/>
			)}

			<section id='projects' className='bb-container bb-section'>
				{acts ? (
					<>
						<WorksExplorer tabs={tabs} key={`${initial.area ?? ''}-${initial.q ?? ''}`} years={workYears} areas={workAreas.map((a) => a.name)} kinds={workKinds} initial={{ area: initial.area, q: initial.q }} />
						<p className='mt-10 text-[0.8125rem] leading-6 text-[var(--ink-3)]'>
							A project <strong className='font-semibold text-[var(--ink-2)]'>found in the ministry&rsquo;s tracker</strong> is one E-BARMM files with the same year, the same
							distinctive words and the Act&rsquo;s amount or less, as a bid brings it down; its status, contractor, photos and map are on its page here. A{' '}
							<strong className='font-semibold text-[var(--ink-2)]'>likely bid notice</strong> is a Ministry of Public Works notice on PhilGEPS whose title shares the
							project&rsquo;s distinctive words and kind of work, posted in its year or the next, for no more than its amount. It is a lead to check, not a confirmed link.
							Sulu&rsquo;s projects are listed through FY 2025, the last Act to fund them (Sec. 30). Page numbers are the page of the Act&rsquo;s PDF, not the number printed on
							it. DPWH&rsquo;s own contracts inside the region are on{' '}
							<Link href='/dpwh' className='rule-link'>
								DPWH projects
							</Link>
							.
						</p>
					</>
				) : (
					<>
						<MpwExplorer tabs={tabs} key={JSON.stringify(initial)} years={mpwYears} areas={mpwAreas} kinds={KINDS} funds={mpwFunds.map((f): [string, string] => [f, fundLabel(f)])} initial={initial} />
						<p className='mt-10 text-[0.8125rem] leading-6 text-[var(--ink-3)]'>
							From{' '}
							<a href={mpwData.source.href} className='rule-link'>
								E-BARMM
							</a>
							, the ministry&rsquo;s project tracker, read through its public API. The tracker reaches back to the ARMM years, so its projects before 2019 were built by
							DPWH-ARMM, the ministry&rsquo;s forerunner. A project is placed in the town its location names, or where its mapped point falls. Sulu&rsquo;s projects are kept,
							under Sulu, though it left the region in 2024. <em>In the FY 2024 Act</em> marks a project the General Appropriations Act names one by one;{' '}
							<Link href='/?view=acts' className='rule-link'>
								the Acts&rsquo; own lists
							</Link>{' '}
							show what was funded, found in the tracker or not.
						</p>
					</>
				)}
			</section>
		</>
	)
}
