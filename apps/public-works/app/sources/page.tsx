import type { Metadata } from 'next'
import { Masthead } from '../_components/parts'
import { dpwh, nationalWorks, nationalYears } from '../_lib/dpwh'
import { works, workYears } from '../_lib/works'

export const metadata: Metadata = {
	title: 'Sources',
	description: 'Where the public works come from — the Bangsamoro budget and DPWH’s Transparency Portal — how each is placed, and how a likely bid notice is found.',
}

const H2 = 'text-[1.5rem] font-extrabold leading-tight tracking-[-0.03em] text-[var(--ink)]'
const P = 'mt-4 text-[0.9375rem] leading-7 text-[var(--ink-2)]'

export default function SourcesPage() {
	return (
		<>
			<Masthead
				kicker='Public works · Bangsamoro'
				name='Sources'
				note={`${works.length.toLocaleString('en-PH')} projects from ${workYears.length} General Appropriations Acts of the Bangsamoro, FY ${workYears[0]} to FY ${workYears.at(-1)}, and ${nationalWorks.length.toLocaleString('en-PH')} DPWH contracts inside the region, ${nationalYears[0]} to ${nationalYears.at(-1)}.`}
			/>
			<div className='bb-container bb-section max-w-[52rem] [&>section+section]:mt-14'>
				<section>
					<h2 className={H2}>The region&rsquo;s own projects</h2>
					<p className={P}>
						Each year&rsquo;s General Appropriations Act of the Bangsamoro lists, under the Ministry of Public Works, the
						infrastructure projects it funds one by one, grouped by province or district, each with its amount. These are
						read from the{' '}
						<a href='https://budget.betterbarmm.com/sources' className='rule-link'>
							Budget workspace&rsquo;s extraction
						</a>{' '}
						of the Acts, with the page each is printed on. Nothing is re-totalled: the amounts are the Acts&rsquo;.
					</p>
				</section>
				<section>
					<h2 className={H2}>What it cannot tell you</h2>
					<p className={P}>
						An appropriation is money set aside, not money spent, and not a road built. Whether a project was bid out,
						awarded, finished or abandoned is not in the Act. Projects the ministry funds from lump sums, or that other
						offices build, are not itemised and so are not here.
					</p>
				</section>
				<section>
					<h2 className={H2}>How each project is placed and typed</h2>
					<p className={P}>
						A project&rsquo;s municipality is the one its own name gives as its location, matched against the local
						government directory within the province the Act lists it under. The Act writes the location last (&ldquo;Slope
						Protection, Pagayawan, Madalum&rdquo; is in Madalum, Pagayawan its barangay), so the last part of the name that
						names a municipality decides. Before Maguindanao was split in 2022 the Acts list its two districts; their
						projects are placed in Maguindanao del Norte or del Sur by municipality, and stay under &ldquo;Maguindanao&rdquo; where
						none is named. One FY 2025 row, the ₱520 million &ldquo;Installation of Solar Street Lights&rdquo;, names no place at
						all; the Act prints it under its Cotabato City heading, and it is counted there with a note saying so. Page numbers
						are the page of the Act&rsquo;s PDF, not the number printed on it. Its kind (road, bridge, water, flood control, building and so on) is read from the words of
						its name.
					</p>
				</section>
				<section>
					<h2 className={H2}>How a likely bid notice is found</h2>
					<p className={P}>
						From the{' '}
						<a href='https://procurement.betterbarmm.com' className='rule-link'>
							Procurement workspace
						</a>
						&rsquo;s PhilGEPS record, every Ministry of Public Works notice with a title. A notice is offered as a project&rsquo;s
						likely notice when it shares at least four in five of the project&rsquo;s distinctive words (words that appear
						in few project names, such as barangay and sitio names) and its kind of work (a road, a water system, a building),
						was posted in the project&rsquo;s year or the next, and
						its approved budget is between half and 110% of the project&rsquo;s amount. Only notices that reached an award,
						or were posted on PhilGEPS&rsquo;s newer system, carry titles, so many projects that were bid out have no
						match here. A match is a lead to check against the notice itself.
					</p>
				</section>
				<section>
					<h2 className={H2}>DPWH&rsquo;s projects in the region</h2>
					<p className={P}>
						Public works in the Bangsamoro are the Ministry of Public Works&rsquo;, and the Department of Public Works and
						Highways has no regional office here. Its offices around the region still build inside it: Regions IX, X and XII,
						and the Cotabato City and Isabela City district offices. Their contracts are from the{' '}
						<a href={dpwh.source.href} className='rule-link'>
							{dpwh.source.label}
						</a>
						, which publishes every DPWH project since 2016 with its contractor, bidders, budget, progress, map point and
						papers. The portal blocks automated reading, so it is read through a{' '}
						<a href={dpwh.source.viaHref} className='rule-link'>
							public copy of it
						</a>{' '}
						({dpwh.source.via}). What the portal shows today may be newer.
					</p>
				</section>
				<section>
					<h2 className={H2}>How a DPWH project is placed</h2>
					<p className={P}>
						The portal&rsquo;s &ldquo;province&rdquo; is the office that built a project, not where it is. A project is placed
						in the Bangsamoro municipality its description names; failing that, in the municipality whose PSGC outline its map
						point falls in.
						Points near a border are not trusted alone: a contract let by an office outside the region counts only when its
						description names a place inside it, and one that names a province outside and nothing inside is left out
						({Object.entries(dpwh.dropped).map(([why, n]) => `${n} ${why}`).join('; ')}). Names that also belong to
						places outside the region (Parang, Kapatagan, Tagoloan, Tuburan, Sultan Kudarat) never place a project on their
						own; Cotabato City is placed only by its full name, since a bare &ldquo;Cotabato&rdquo; is the province of Cotabato or
						a road. A municipality named only in a road&rsquo;s name (&ldquo;Cotabato-Malabang-Lanao del Norte Road&rdquo;) does
						not move a project off its map point, and a project that names Isabela City, outside the region, and no Bangsamoro
						municipality is left out even though it also says &ldquo;Basilan&rdquo;. Each project says which way it was placed.
					</p>
				</section>
				<section>
					<h2 className={H2}>What the DPWH record cannot tell you</h2>
					<p className={P}>
						A contract&rsquo;s cost is what it was let for, as the portal shows it now. What has actually been paid is empty in
						the copy and is left out; progress is the portal&rsquo;s own figure. A project with no map point and no
						Bangsamoro town in its description cannot be placed and is not here.
					</p>
				</section>
			</div>
		</>
	)
}
