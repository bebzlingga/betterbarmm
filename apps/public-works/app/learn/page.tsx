import type { Metadata } from 'next'
import { CameraIcon, GavelIcon, HardHatIcon, MapTrifoldIcon, ScrollIcon, SealCheckIcon } from '@phosphor-icons/react/ssr'
import Link from 'next/link'
import { Masthead } from '../_components/parts'

export const metadata: Metadata = {
	title: 'How it works',
	description: 'How a public work in the Bangsamoro goes from the budget to the ground, the words on a project record explained, and questions about the records here.',
	alternates: { canonical: '/learn' },
}

/* The path of a project, from the money to the ground, and where each step can be checked here. */
const STEPS: { title: string; body: string; icon: typeof ScrollIcon; link?: [string, string] }[] = [
	{ title: 'The budget names it', icon: ScrollIcon, link: ['/?view=acts', 'The Acts’ lists'], body: 'Each year’s Bangsamoro General Appropriations Act sets aside money for the Ministry of Public Works, and lists many of its projects one by one, with an amount each.' },
	{ title: 'It is bid out', icon: GavelIcon, link: ['https://procurement.betterbarmm.com/notices', 'The bid notices'], body: 'The ministry posts the work on PhilGEPS with an approved budget for the contract, the most it will pay. Contractors bid, and the lowest bid that meets the requirements wins.' },
	{ title: 'A contractor builds it', icon: HardHatIcon, link: ['/contractors', 'The contractors'], body: 'The winner signs for its bid, often less than the budget, and is given a number of calendar days to finish. Some work is done by a district office itself, with no contractor.' },
	{ title: 'The engineers report it', icon: CameraIcon, link: ['/', 'The projects'], body: 'District engineers file it in the ministry’s tracker, E-BARMM: where it is, what it cost, its status, and photos taken on site with their place and time.' },
	{ title: 'It is drawn on the map', icon: MapTrifoldIcon, link: ['#map', 'The map'], body: 'Many projects are traced in the tracker: a road as the line it follows, a bridge or water system as the points it stands on.' },
	{ title: 'It is audited', icon: SealCheckIcon, body: 'The Commission on Audit checks the ministry’s accounts each year and reports what it finds, including works delayed, unfinished, or paid for and not delivered.' },
]

/* The words a project record uses. */
const TERMS: [string, React.ReactNode][] = [
	['Appropriation', 'The money a budget Act sets aside for a project or program. It is permission to spend, not money spent.'],
	['Approved budget for the contract (ABC)', 'The ceiling a bid notice gives: no bid above it can win. It usually comes from the appropriation.'],
	['Contract cost', 'What the winning contractor bid and signed for. The tracker’s cost is this where one is given, otherwise the budget.'],
	['By contract / by administration', 'Built by a contractor chosen by bidding, or by the ministry’s own district office with its own people and equipment.'],
	['District engineering office (DEO)', 'The ministry’s office for a province or a part of one; it bids out, supervises and reports its area’s projects.'],
	['Fund year', 'The year of the budget the project’s money came from. Work often runs into the next year or later.'],
	['Contract time', 'The days, in calendar days, the contract gives to finish the work from the notice to proceed. Extensions can be granted for rain, changes or delays in payment.'],
	['RegularInfra', 'The tracker’s word for projects funded through the General Appropriations Act’s regular infrastructure program.'],
	['TDIF', 'The Transitional Development Impact Fund: a fund in the Bangsamoro budget for development projects, many of them proposed by members of Parliament for their areas.'],
	['SDF', 'The Special Development Fund: the national grant under the Bangsamoro Organic Law for rebuilding areas hit by conflict.'],
	['Concreting, opening, rehabilitation', 'Paving an existing road in concrete; cutting a new road where there was none; repairing a road or structure that has worn or broken.'],
	['PCCP', 'Portland cement concrete pavement: the usual concrete road surface, given in length (kilometres or metres) and often in thickness.'],
	['Slope protection, revetment', 'A wall or armour of stone or concrete that keeps a bank, hillside or shore from washing away; counted here as flood control.'],
	['Box culvert, drainage', 'A concrete channel under a road, and the canals that carry rain off it; both are flood control here.'],
	['Geotagged photo', 'A photo whose file records where and when it was taken. The tracker’s photos are, so a reader can check they were taken on site.'],
]

const FAQ: [string, React.ReactNode][] = [
	['Is the Ministry of Public Works the same as DPWH?', <>No. Under the Bangsamoro Organic Law the region builds its own public works through its ministry, which took over from DPWH-ARMM. The national DPWH still builds some roads and flood control in the region, under its own contracts: those are on <Link href='/dpwh' className='rule-link'>DPWH projects</Link>, apart from the ministry&rsquo;s.</>],
	['Where do the projects here come from?', <>The ministry&rsquo;s own tracker, E-BARMM, read through its public interface; the budget Acts&rsquo; lists, read from the Acts&rsquo; PDFs; PhilGEPS&rsquo; bid notices; and DPWH&rsquo;s transparency portal. Each is listed on <Link href='/sources' className='rule-link'>Sources</Link>.</>],
	['Why doesn’t a cost match the budget?', 'A budget line is the most that may be spent; a bid usually comes in lower, so the contract costs less. A cost far off either way is likely mis-entered in the tracker: those are shown as given, with a note on the project’s page.'],
	['Why is a project in the budget but not in the tracker?', 'It may not have been bid out yet, it may be filed in the tracker under other words, or it may be funded from a lump sum the Act does not itemise. The match here is by year, distinctive words and amount, so some real matches are missed.'],
	['What does “ongoing” mean for an old project?', <>The tracker marks a project completed when its engineers update it. A project funded years ago and still ongoing is either late or not yet updated; <Link href='/statistics' className='rule-link'>Statistics</Link> counts them. The project&rsquo;s photos and their dates are the best check.</>],
	['Why isn’t a project on the map?', 'About half the projects are not traced in the tracker. Those still appear in the list, by town; where only the town is known, they are not placed on the map, so as not to put a dot where nothing was built.'],
	['Are the photos real?', 'They are the ones the ministry’s engineers filed, geotagged, taken from E-BARMM as they are. They are fetched when you open a project, since the tracker’s links last only minutes; none are stored here.'],
	['Why are Sulu’s projects here?', 'Sulu was part of the region until the Supreme Court ruled in 2024 that it is not. Its projects before then were the ministry’s, so they are kept, under Sulu.'],
	['I know a project that is wrong, unfinished or missing. What can I do?', <>Tell us through <a href='https://betterbarmm.com/contact' className='rule-link'>the contact page</a>, with the project&rsquo;s page here if it has one. Concerns about the work itself go to the ministry&rsquo;s district office, and about public money to the Commission on Audit.</>],
	['How often is this updated?', 'The tracker’s projects are read again from E-BARMM every so often, by hand; the date is on the projects page. Photos and a project’s start and contract time are read live from the tracker.'],
]

export default function Learn() {
	return (
		<>
			<Masthead kicker='Public works · Learn' name='How public works work' note='How a road, bridge or water system in the Bangsamoro goes from the budget to the ground, what the words on a project record mean, and the questions readers ask about these records.' />

			<section className='bb-container bb-section'>
				<h2 className='text-[1.75rem] font-extrabold tracking-[-0.03em] text-[var(--ink)]'>From the budget to the ground</h2>
				{/* One journey, as legislation's timeline: a rail through six stops, across on a wide screen, down on a phone. */}
				<ol className='relative mt-10 grid gap-0 rounded-[var(--dv-r)] border border-[var(--rule)] bg-[var(--paper)] p-6 sm:p-8 lg:grid-cols-6 lg:gap-6 lg:p-10'>
					{STEPS.map(({ title, body, icon: Icon, link }, i) => (
						<li key={title} className='relative grid grid-cols-[3rem_minmax(0,1fr)] gap-x-5 pb-10 last:pb-0 lg:block lg:pb-0'>
							{/* the rail: down beside the stops on a phone, across between them on a wide screen */}
							{i < STEPS.length - 1 ? (
								<span aria-hidden='true' className='absolute left-6 top-12 h-[calc(100%-3rem)] w-[2px] -translate-x-1/2 bg-[color-mix(in_srgb,var(--accent)_30%,transparent)] lg:left-12 lg:top-6 lg:h-[2px] lg:w-[calc(100%+1.5rem-3rem)] lg:translate-x-0 lg:-translate-y-1/2' />
							) : null}
							<span className='relative z-10 grid size-12 place-items-center rounded-full bg-[var(--accent-fill)] text-white ring-8 ring-[var(--paper)]'>
								<Icon size={20} weight='bold' aria-hidden='true' />
							</span>
							<div className='min-w-0 lg:mt-6'>
								<p className='num font-[family-name:var(--font-display)] text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]'>Step {i + 1}</p>
								<h3 className='mt-1 font-[family-name:var(--font-display)] text-[1.0625rem] font-extrabold leading-tight tracking-[-0.015em] text-[var(--ink)]'>{title}</h3>
								<p className='mt-2 text-[0.84375rem] leading-6 text-[var(--ink-2)]'>{body}</p>
								{link ? (
									<a href={link[0]} className='dv-pill mt-4 inline-flex !py-1.5 text-[0.75rem] font-semibold'>
										{link[1]} <span aria-hidden='true'>→</span>
									</a>
								) : null}
							</div>
						</li>
					))}
				</ol>
			</section>

			<section className='bg-[var(--paper-2)]'>
				<div className='bb-container bb-section'>
					<h2 className='text-[1.75rem] font-extrabold tracking-[-0.03em] text-[var(--ink)]'>The words on a project</h2>
					<dl className='mt-8 grid gap-x-12 gap-y-6 md:grid-cols-2'>
						{TERMS.map(([term, def]) => (
							<div key={term} className='border-t border-[var(--rule)] pt-4'>
								<dt className='text-[0.9375rem] font-bold text-[var(--ink)]'>{term}</dt>
								<dd className='mt-1 text-[0.875rem] leading-6 text-[var(--ink-2)]'>{def}</dd>
							</div>
						))}
					</dl>
				</div>
			</section>

			<section className='bb-container bb-section'>
				<h2 className='text-[1.75rem] font-extrabold tracking-[-0.03em] text-[var(--ink)]'>Questions</h2>
				<div className='mt-8 grid gap-3'>
					{FAQ.map(([q, a]) => (
						<details key={q} className='group rounded-[var(--dv-r)] border border-[var(--rule)] bg-[var(--paper)] px-6 open:pb-7 sm:px-8'>
							<summary className='flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-[1rem] font-bold text-[var(--ink)] [&::-webkit-details-marker]:hidden'>
								{q}
								<span aria-hidden='true' className='grid size-8 shrink-0 place-items-center rounded-full border border-[var(--rule)] text-[1.125rem] leading-none transition group-open:rotate-45'>
									+
								</span>
							</summary>
							<p className='text-[0.9375rem] leading-7 text-[var(--ink-2)]'>{a}</p>
						</details>
					))}
				</div>
				<p className='mt-10 text-[0.8125rem] leading-6 text-[var(--ink-3)]'>
					Where each record comes from, and how it is read, is on{' '}
					<Link href='/sources' className='rule-link'>
						Sources
					</Link>
					.
				</p>
			</section>
		</>
	)
}
