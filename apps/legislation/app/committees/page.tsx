import {
	ChatsCircleIcon,
	CrownIcon,
	EyeIcon,
	FileTextIcon,
	IdentificationBadgeIcon,
	ListChecksIcon,
	MagnifyingGlassIcon,
	UserCircleIcon,
	UsersIcon,
	UsersThreeIcon,
} from '@phosphor-icons/react/dist/ssr'
import type { Metadata } from 'next'
import Link from 'next/link'
import { CommitteeIcon } from '../_components/committee-icon'
import { BandSectionTitle, RegistryBand } from '../_components/registry-band'
import { Reveal } from '../_components/reveal'
import { getCommitteesDataset, type Committee } from '../_lib/committees-data'
import { getFirstParliament } from '../_lib/members-data'
import { toDisplayTitle } from '../_lib/labels'
import { byColumns } from '@betterbarmm/editorial'

export const metadata: Metadata = {
	title: 'Committees',
	description:
		'The committees of the Bangsamoro Parliament — what each one has jurisdiction over, who chairs it, who sits on it, and the measures referred to it.',
}

/* ============================================================
   What a committee is, in the Parliament's own terms

   Written from the Parliament's published explanation of its
   committee system and kept in that register: short sentences,
   ordinary words, one idea each. A reader who has never watched a
   sitting should be able to follow all of it without looking
   anything up, and nothing here needs a reader to already know
   what "referral" or "oversight" means before the sentence makes
   sense — each is said plainly the first time it appears.

   Three things this page did not say before and now does. A
   committee's work does not stop when a law passes: it is also
   supposed to check that the law is being carried out. The report
   a committee files records dissent, not just agreement. And the
   hearings are open — which on a site about public records is the
   single most useful fact on the page.
   ============================================================ */

/** What a committee does, across everything it handles. */
const functions = [
	{ verb: 'Examines', detail: 'the bills and resolutions referred to it.', Icon: MagnifyingGlassIcon },
	{ verb: 'Discusses', detail: 'the issues that fall within its subject.', Icon: ChatsCircleIcon },
	{ verb: 'Hears', detail: 'experts, stakeholders, and the public.', Icon: UsersThreeIcon },
	{ verb: 'Recommends', detail: 'what the Parliament should do with each measure.', Icon: ListChecksIcon },
	{ verb: 'Reports', detail: 'in writing on every measure it considers.', Icon: FileTextIcon },
	{ verb: 'Oversees', detail: 'the laws already passed, to see they are carried out.', Icon: EyeIcon },
]

/** What happens to one measure, in the order it happens. */
const stages = [
	{
		label: 'It gets referred',
		detail:
			'A measure is read into the record on first reading and sent to the committee whose subject it falls under. What the measure is about decides which committee gets it.',
	},
	{
		label: 'The committee works on it',
		detail:
			'Members study the measure and debate its provisions. They can call in experts, consult the people it affects, hold public hearings, and go and look for themselves. They can propose changes to it.',
	},
	{
		label: 'The committee decides',
		detail:
			'It may adopt the measure, amend it, rewrite it, or reject it outright. A measure the committee never acts on simply stops here, which is what happens to most of them.',
	},
	{
		label: 'It files a report',
		detail:
			'Every measure the committee considers gets a written report: what was said, what the experts told them, what was changed and why. Members who voted sign it — in favour, with reservation, or against.',
	},
	{
		label: 'And it keeps watching',
		detail:
			'The work does not end when a law passes. The committee also checks whether the ministries are carrying it out, and carrying it out the way Parliament meant.',
	},
]

/** A U-shaped committee table: the chair at its head, members down both sides, a witness facing them. */
function CommitteeTable() {
	const seats = [-180, -150, -120, -60, -30, 0].map((degrees) => {
		const angle = (degrees * Math.PI) / 180
		return [160 + 102 * Math.cos(angle), 110 + 102 * Math.sin(angle)]
	})
	return (
		<svg viewBox='0 -16 320 228' className='h-auto w-full max-w-[20rem]' aria-hidden='true'>
			<path
				d='M80 176V110a80 80 0 0 1 160 0v66'
				fill='none'
				stroke='var(--ink-3)'
				strokeWidth='14'
				strokeLinejoin='round'
			/>
			{[...seats, [58, 150], [262, 150]].map(([x, y]) => (
				<circle key={`${x}-${y}`} cx={x} cy={y} r='11' fill='var(--paper)' stroke='var(--ink-3)' strokeWidth='2.5' />
			))}
			<circle cx='160' cy='8' r='14' fill='var(--accent)' />
			<circle cx='160' cy='8' r='20' fill='none' stroke='var(--accent)' strokeWidth='2' opacity='0.35' />
			<rect x='128' y='168' width='64' height='10' rx='2' fill='var(--brass)' />
			<circle cx='160' cy='196' r='11' fill='var(--paper)' stroke='var(--brass)' strokeWidth='2.5' />
		</svg>
	)
}

function CommitteeCard({ committee, index }: { committee: Committee; index: number }) {
	const examples = committee.referredBills.slice(0, 2)
	return (
		/* Not a link itself — the chair's name is a link of its own, and an
		   anchor cannot sit inside an anchor. The heading's link stretches over
		   the whole cell instead, so the card still opens the committee wherever
		   it is clicked; the chair, the examples and the Rules' wording sit above
		   that overlay and stay usable. */
		<div
			style={{ '--row-index': index } as React.CSSProperties}
			/* No horizontal padding while the grid is one card wide. A card in a
			   single column already has the page's own margin either side of it, and
			   its padding sits inside that — so the type ran at two margins' distance
			   from the edge and the line got shorter on the screen with the least room
			   for it. From `sm`, where two cards share a row and a card needs its own
			   edges, the padding comes back. */
			className='row-in group relative flex h-full flex-col overflow-hidden rounded-[var(--dv-r)] border border-[var(--rule)] bg-[var(--paper)] transition duration-300 hover:-translate-y-0.5 hover:border-[color-mix(in_srgb,var(--ink)_30%,var(--rule))]'
		>
			<div className='flex flex-1 flex-col p-6 sm:p-7'>
			<CommitteeIcon name={committee.name} className='mb-5 size-12 transition duration-300 group-hover:bg-[var(--accent-fill)] group-hover:text-white' />
			<h3 className='font-[family-name:var(--font-display)] text-[1.1875rem] font-extrabold leading-tight tracking-[-0.02em] text-[var(--ink)] group-hover:text-[var(--accent)]'>
				<Link href={`/committees/${committee.slug}`} className='after:absolute after:inset-0 after:content-[""]'>
					{committee.name}
				</Link>
			</h3>

			{committee.chairperson ? (
				<p className='meta mt-2.5 flex items-center gap-2.5'>
					{committee.chairperson.photoUrl ? (
						// eslint-disable-next-line @next/next/no-img-element -- a local portrait, sized here
						<img src={committee.chairperson.photoUrl} alt='' className='size-10 shrink-0 rounded-full border border-[var(--rule)] object-cover object-top' />
					) : null}
					<span>
					Chaired by{' '}
					{committee.chairperson.slug ? (
						<Link
							href={`/members/${committee.chairperson.slug}`}
							className='relative underline decoration-[var(--rule)] underline-offset-2 transition hover:text-[var(--ink)] hover:decoration-[var(--accent)]'
						>
							{committee.chairperson.displayName}
						</Link>
					) : (
						committee.chairperson.displayName
					)}
					</span>
				</p>
			) : null}

			{/* What it covers in ordinary words, whole; the Rules' own sentence is a
			    tap away rather than clipped to four lines as it used to be. */}
			<p className='mt-3.5 bb-body text-[var(--ink-2)]'>{committee.inShort || committee.jurisdiction}</p>

			{examples.length > 0 ? (
				<div className='mt-4'>
					<p className='label'>Referred here, for instance</p>
					<ul className='mt-1.5 space-y-1.5'>
						{examples.map((bill) => (
							<li key={bill.url} className='line-clamp-2 meta'>
								{toDisplayTitle(bill.title)}
							</li>
						))}
					</ul>
				</div>
			) : null}

			{committee.inShort && committee.jurisdiction ? (
				<details className='group relative mt-4'>
					<summary className='meta-sm cursor-pointer list-none font-semibold text-[var(--ink-3)] underline decoration-[var(--rule)] underline-offset-2 transition hover:text-[var(--ink)] [&::-webkit-details-marker]:hidden'>
						<span className='group-open:hidden'>In the Rules’ words</span>
						<span className='hidden group-open:inline'>Hide the Rules’ words</span>
					</summary>
					<p className='mt-2 rounded-xl bg-[var(--paper-2)] px-4 py-3 meta'>{committee.jurisdiction}</p>
				</details>
			) : null}

			{/* Pinned to the bottom so the badges line up across a row regardless of
			    how long each card runs. */}
			<div className='mt-auto flex flex-wrap gap-1.5 pt-5'>
				{committee.memberCount > 0 ? <span className='badge badge-plain badge-idle'>{committee.memberCount} seated</span> : null}
				{committee.referredBills.length + committee.referredResolutions.length > 0 ? (
					<span className='badge badge-plain badge-early'>
						{committee.referredBills.length + committee.referredResolutions.length} referred
					</span>
				) : null}
				{committee.reports.length > 0 ? (
					<span className='badge badge-plain badge-done'>
						{committee.reports.length} {committee.reports.length === 1 ? 'report' : 'reports'}
					</span>
				) : null}
			</div>
			</div>
			{/* The way in, filling crimson with the card's hover. */}
			<span className='flex items-center justify-between gap-3 border-t border-[var(--rule-soft)] px-6 py-3.5 text-[0.8125rem] font-semibold text-[var(--ink-2)] transition-colors group-hover:bg-[var(--accent-fill)] group-hover:text-white sm:px-7'>
				Open the committee
				<svg className='size-3.5' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
					<path d='M5 12h14M13 6l6 6-6 6' />
				</svg>
			</span>
		</div>
	)
}

export default function CommitteesPage() {
	const dataset = getCommitteesDataset()
	const { committees, stats } = dataset
	const first = getFirstParliament()
	// The committees as they stand now: each one's record (what it covers, what was referred to it) under the
	// First Parliament's name and chair. The Transition Authority's roster is history, on each committee's page.
	const current: Committee[] = first.committees.flatMap((c) => {
		const record = committees.find((old) => old.slug === c.slug)
		if (!record) return []
		const chair = c.chair
		return [{
			...record,
			name: c.name || record.name,
			chairperson: chair
				? { rosterName: chair.name, displayName: chair.member?.displayName ?? chair.name, slug: chair.member?.slug, initials: '', role: 'Chairperson' as Committee['seats'][number]['role'], photoUrl: chair.member?.photoUrl }
				: undefined,
			// Seated means seated now: the Transition Authority's roster is on the committee's own page.
			memberCount: c.members.length ? c.members.length + c.viceChairs.length + 1 : 0,
		}]
	})
	const listed = current.length ? current : committees

	// Two kinds of committee, and a reader looking for "who handles hospitals" wants the first.
	const groups = [
		{
			key: 'subject',
			title: 'Subject committees',
			note: `The ${stats.statutory} statutory committees the Organic Law and the Standing Orders provide for (Order 86). Between them they cover what the Parliament can make laws on, so almost every bill lands in one of them.`,
			committees: listed.filter((committee) => committee.statutory),
		},
		{
			key: 'house',
			title: 'Committees that run the Parliament',
			note: 'Its rules, its accounts, its ethics, its revenue measures, investigations of officials, and the special committee on Marawi. The Standing Orders, in force from 10 December 2026, rename the Committee on Rules the Committee on Standing Orders and Procedures, chaired by the Speaker, and add a Special Committee on the Special Geographic Area (Order 87); Parliament’s site does not list either yet.',
			committees: listed.filter((committee) => !committee.statutory),
		},
	]

	const postedMembers = first.committees.filter((c) => c.members.length).length
	const roles = [
		{
			title: 'Chairperson',
			Icon: CrownIcon,
			detail: 'One for each committee. Leads it and presides over its meetings and hearings.',
			figure: `In the First Parliament, ${first.committees.filter((c) => c.chair).length} of ${first.committees.length} committees have a chair named.`,
		},
		{
			title: 'Vice-chairpersons',
			Icon: IdentificationBadgeIcon,
			detail: 'Stand in for the chair, and share in leading the committee’s work.',
			figure: postedMembers ? '' : 'Not yet posted for the First Parliament.',
		},
		{
			title: 'Members',
			Icon: UsersIcon,
			detail:
				'Study each measure and vote on the committee’s report, signing it in favour, with reservation, or against.',
			figure: postedMembers ? `Posted for ${postedMembers} of ${first.committees.length} committees so far.` : 'Not yet posted for the First Parliament.',
		},
		{
			title: 'Ex-officio members',
			Icon: UserCircleIcon,
			detail: 'Seated by the office they hold rather than chosen for the subject. Under the Standing Orders the Speaker, both Whips and the Leader of the Loyal Opposition sit on every committee with a vote.',
			figure: '',
		},
	]

	return (
		<>
			<RegistryBand
				label='Where a bill is worked on, before anyone votes on it'
				title='Committees'
				lead={
					<>
						<span className='font-semibold text-[var(--ink)]'>{first.committees.length || stats.total} committees of the First Parliament. </span>
						{`A committee takes charge of one subject — health, public works, the budget — and does the detailed work on every measure under it; most of a bill’s life happens here, not on the floor. ${stats.statutory} are statutory committees and the rest run the Parliament. Parliament’s site lists ${first.committees.length || stats.total}; the Standing Orders, in force from 10 December 2026, provide for 25. In the Transition Authority the same committees took ${stats.referrals.toLocaleString()} referred measures and filed ${stats.reports} reports.`}
					</>
				}
			/>

			{/* ---- The committees, by kind ----

			    Interior rules only: every cell draws its own top and left edge, and
			    the grid is nudged a pixel up and left so the outermost of those are
			    clipped away. That separates the cells at every breakpoint without
			    hand-counting which one starts a row or a column. */}
			{groups.map((group, groupIndex) => (
				<section
					key={group.key}
					aria-labelledby={`group-${group.key}`}
					className={groupIndex ? 'tv-wash' : ''}
				>
					<div className='bb-container py-[clamp(4.5rem,9vw,8rem)]'>
						<BandSectionTitle title={group.title} count={group.committees.length} lead={group.note} />
						<div className='mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3'>
							{group.committees.map((committee, index) => (
								<CommitteeCard key={committee.slug} committee={committee} index={index} />
							))}
						</div>
					</div>
				</section>
			))}

			{/* ---- What a committee does ----

			    On a tinted band, so it reads as the explainer between two registers
			    rather than another one. The six verbs are what a committee is for and
			    fit on one screen; the steps further down are what it does to one
			    measure and take longer to read. */}
			<section>
				<div className='bb-container py-[clamp(4.5rem,9vw,8rem)]'>
					<Reveal>
						<div className='grid items-center gap-10 lg:grid-cols-[1fr_auto]'>
							<div>
								<p className='pg-hero-kicker !text-[var(--accent)]'>What a committee does</p>
								<h2 className='dv-title mt-4 max-w-3xl'>Six jobs, on one subject each.</h2>
								<p className='mt-5 max-w-2xl bb-body text-[var(--ink-2)]'>
									A committee is a group of Members of the Parliament organised around one area of
									concern, sitting around one table with whoever it has called to be heard. Every
									committee does the same six things within its subject.
								</p>
							</div>
							<div className='hidden justify-self-end lg:block'>
								<CommitteeTable />
							</div>
						</div>
					</Reveal>

					<div className='mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3'>
						{functions.map(({ verb, detail, Icon }, index) => (
							<Reveal key={verb} delay={index * 50}>
								<div className='tv-card h-full !flex-row gap-5 sm:!p-7'>
									<span className='grid size-12 shrink-0 place-items-center rounded-2xl bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] text-[var(--accent)]'>
										<Icon size={22} weight='duotone' aria-hidden='true' />
									</span>
									<div>
										<p className='item-title font-title'>{verb}</p>
										<p className='mt-1 bb-body text-[var(--ink-2)]'>{detail}</p>
									</div>
								</div>
							</Reveal>
						))}
					</div>
				</div>
			</section>

			{/* ---- Who sits on a committee ---- */}
			<section className='tv-wash-flip'>
				<div className='bb-container py-[clamp(4.5rem,9vw,8rem)]'>
				<Reveal>
					<div>
						<p className='pg-hero-kicker !text-[var(--accent)]'>Who sits on a committee</p>
						<h2 className='dv-title mt-4 max-w-3xl'>A chair, vice-chairs, members, and the leadership.</h2>
					</div>
				</Reveal>

				<div className='mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4'>
					{roles.map(({ title, Icon, detail, figure }, index) => (
						<Reveal key={title} delay={index * 60}>
							<div className='tv-card h-full sm:!p-7'>
								<span className='grid size-12 place-items-center rounded-2xl bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] text-[var(--accent)]'>
									<Icon size={24} weight='duotone' aria-hidden='true' />
								</span>
								<p className='item-title mt-5 font-title'>{title}</p>
								<p className='mt-2 bb-body text-[var(--ink-2)]'>{detail}</p>
								{figure ? <p className='mt-auto pt-4 meta'>{figure}</p> : null}
							</div>
						</Reveal>
					))}
				</div>
				</div>
			</section>

			{/* ---- What happens to a measure ---- */}
			<section className='bb-container py-[clamp(4.5rem,9vw,8rem)]'>
				<Reveal>
					<div>
						<p className='pg-hero-kicker !text-[var(--accent)]'>What happens to a measure</p>
						<h2 className='dv-title mt-4 max-w-3xl'>From referral to the report, and after it.</h2>
					</div>
				</Reveal>

				<div className='mt-12 grid gap-5 sm:grid-flow-col sm:grid-cols-2 sm:grid-rows-(--rows-sm) lg:grid-cols-3 lg:grid-rows-(--rows-lg)' style={byColumns(stages.length, { sm: 2, lg: 3 })}>
					{stages.map((stage, index) => (
						<Reveal key={stage.label} delay={index * 60}>
							<div className='tv-card h-full sm:!p-7'>
								{/* The numeral leads the label on one line — it counts the
								    step, so it belongs to the heading rather than sitting
								    above it as a label of its own. */}
								<span className='num font-[family-name:var(--font-display)] text-[2rem] font-extrabold leading-none tracking-[-0.04em] text-[var(--accent)]'>{String(index + 1).padStart(2, '0')}</span>
								<p className='item-title mt-4 font-title'>{stage.label}</p>
								<p className='mt-2.5 bb-body text-[var(--ink-2)]'>{stage.detail}</p>
							</div>
						</Reveal>
					))}
				</div>

				{/* The one thing on this page a reader can act on, so it is set apart
				    from the steps rather than being the sixth of them. */}
				<Reveal>
					<div className='mt-12 rounded-[var(--dv-r)] bg-[var(--accent-fill)] px-7 py-7 text-white sm:px-10 sm:py-9 [&_.bb-body]:!text-white/85'>
						<p className='pg-hero-kicker'>You can go</p>
						<p className='mt-3 bb-body text-[var(--ink-2)]'>
							Committee hearings and consultations are open to the general public. A committee holds
							them to gather facts and hear views on a measure before it reports back, which makes this
							the stage where somebody outside the Parliament can still change what a law says.
							Schedules are announced by the Parliament rather than here.
						</p>
					</div>
				</Reveal>
			</section>
		</>
	)
}
