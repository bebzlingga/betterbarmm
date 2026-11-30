import Link from 'next/link'
import type { StatusTone } from '../_lib/labels'

/* ============================================================
   The path a bill takes

   Parliament publishes this as thirteen steps written in rules citations —
   "Sec. 2(c), Rule XXI" — which is precise and unreadable. This is the same
   path in seven steps and plain sentences, with the one stage a member of
   the public can actually enter marked as such, because that is the fact a
   reader is looking for and Parliament's own text states it.

   Every claim here comes from that page: the thirty days the Chief Minister
   has, the fifteen days to effectivity, the three days bills must sit before
   a third-reading vote, and the committee's power to solicit opinions from
   the public.

   The data lives apart from the two views of it: the home page shows the
   seven labels as an interactive rail, the legislative process page walks
   the whole thing down the page.
   ============================================================ */

export type BillStep = {
	label: string
	/** One line, said the way you would say it aloud. */
	summary: string
	/**
	 * The whole stage in one paragraph: who is acting, what can still change,
	 * what the clock is, and how it ends. This was four labeled parts once,
	 * and reading it back the labels were doing the work of full stops —
	 * chopping one continuous account of a stage into headings a reader had to
	 * reassemble.
	 */
	detail: React.ReactNode
	tone: StatusTone
	/** Where a member of the public can act at this stage, if anywhere. */
	publicAction?: { text: string; href: string; label: string }
}

export const BILL_PATH_STEPS: BillStep[] = [
	{
		label: 'Filed',
		summary: 'Someone writes it and hands it in.',
		tone: 'filed',
		detail: (
			<>
				A bill can be filed by a member who holds no executive post, by the Chief Minister or a
				cabinet minister, or by a committee that decided through its own inquiries that a law is
				needed — and which of the three it was tells you a good deal about how far it will get.{' '}
				<Link href='/members' className='rule-link'>
					Every member is listed here
				</Link>{' '}
				with what they have filed. The bill goes to the Bills and Index Division, which records it
				and stamps it with a number and the date; that number is what the committee report, the
				Journal, and the eventual act all refer back to. Nothing else happens at this stage — no
				committee holds the bill, no member speaks to it, and no vote is taken. It waits for the
				Majority Floor Leader to put it on the agenda, and far more bills are filed than are ever
				reported out of a committee.
			</>
		),
	},
	{
		label: 'First reading',
		summary: 'Its number, title, and author are read out. Nothing is debated.',
		tone: 'early',
		detail: (
			<>
				The Secretary-General reads the bill’s number, title, and author aloud, and the author says
				whether it is a cabinet bill or a private member bill and may ask for co-authors to be
				added. Then one thing is decided: the Speaker refers the bill to the committee whose subject
				it falls under, which settles who will actually handle it —{' '}
				<Link href='/committees' className='rule-link'>
					every committee is listed here
				</Link>
				. No debate takes place. Nobody speaks to the merits, nobody votes, and a reading is not a
				signal of support. The whole thing takes about as long as reading a title aloud, and the
				committee stage follows quickly once the referral is made.
			</>
		),
	},
	{
		label: 'Committee',
		summary: 'A committee goes through it line by line — and can ask the public in.',
		tone: 'committee',
		detail: (
			<>
				The author opens with a sponsorship speech, and the committee holding the referral takes the
				bill line by line, in meetings and hearings its own members must attend. It may consult and
				ask for views from experts, ministries, the public, and anyone else with an interest — the
				only stage the rules open to an outsider, and one they permit rather than require.
				Everything can change here: the committee can propose amendments or a full rewrite before it
				reports back, which makes this, and not the floor, where a measure is really shaped. It ends
				with a report to the plenary or with nothing at all — a bill that is never reported out
				simply stops, with no vote to lose and no decision anyone has to record.
			</>
		),
		publicAction: {
			text: 'This is the stage where an outsider can change a bill. Parliament calls for position papers and publishes its committee schedules.',
			href: 'https://parliament.bangsamoro.gov.ph/position-papers/',
			label: 'Call for position papers',
		},
	},
	{
		label: 'Second reading',
		summary: 'The whole Parliament argues it out and amends it.',
		tone: 'advancing',
		detail: (
			<>
				The whole Parliament debates the committee’s report on the floor — and what changed between
				the bill as filed and that report is what the committee did. Amendments come from the
				committee and from individual members, each one debated and voted on separately, and a
				member is the only route a change has left by this point. Approval is by <em>viva voce</em>,
				a voice vote: members answer aloud together, so the result goes on the record and who said
				what does not. Most of what Parliament passes goes through exactly this way. The stage ends
				either approved and sent on to third reading, or sent back to committee — which reopens the
				one place the text can properly be reworked.
			</>
		),
	},
	{
		label: 'Third reading',
		summary: 'A final vote, by name. No more changes.',
		tone: 'passed',
		detail: (
			<>
				The text is fixed. No amendments are allowed, because the wording was settled at second
				reading and cannot be touched again. Printed copies must have been in members’ hands for
				three days beforehand — unless the Chief Minister certifies the bill as urgent, which
				cancels that wait and can make the window vanish. The Speaker then calls the roll, each
				member answers by name, and anyone abstaining has to say so aloud without having to give a
				reason. This is the only stage that leaves a record of how individual members stood: the
				rules require the Journal to carry every named vote in full, which is why{' '}
				<Link href='/journal' className='rule-link'>
					a named vote exists
				</Link>{' '}
				for a handful of measures and no others.
			</>
		),
		publicAction: {
			text: 'This is the vote worth watching, because it is the only one taken by name.',
			href: '/journal',
			label: 'Recorded votes',
		},
	},
	{
		label: 'Signed',
		summary: 'The Chief Minister signs — or does nothing, and it passes anyway.',
		tone: 'passed',
		detail: (
			<>
				The approved bill is signed by the Secretary-General and the Speaker on its way out, and
				Parliament’s part is then finished — the decision sits with the Chief Minister alone, the
				only stretch of the path where it does. The clock is thirty days from the day the bill
				arrives. If those days run out with no signature, it becomes law anyway, exactly as if it
				had been signed: silence is not refusal here. Nothing is debated or amended at this stage,
				and the Chief Minister receives the bill exactly as Parliament approved it.
			</>
		),
	},
	{
		label: 'In force',
		summary: 'Published, then law fifteen days later.',
		tone: 'enacted',
		detail: (
			<>
				Publication starts the clock, not the signature: the act takes effect fifteen days after it
				is printed in full in a newspaper circulating in the region. Within ten working days of
				approval the Speaker sends a certified copy to the President and to the Congress of the
				Philippines — that is the national government being kept informed, not a step the act has to
				clear. From here it is a Bangsamoro Autonomy Act with a number every later measure amending
				or repealing it will cite;{' '}
				<Link href='/acts' className='rule-link'>
					every act passed is listed here
				</Link>
				. What is still missing is the implementing rules: an act says comparatively little about
				how it will run day to day, and one issued without them can sit on the books changing
				nothing —{' '}
				<Link href='/irr' className='rule-link'>
					the ones on record are here
				</Link>
				.
			</>
		),
	},
]

/* ============================================================
   The same path under the Standing Orders

   Bangsamoro Parliament Resolution No. 01, adopted 24 November 2026 and in force from 10 December 2026: Order 78,
   with Orders 71 to 83 for the details. The page on how the elected Parliament works walks it, and the home page
   shows its seven labels.
   ============================================================ */

export const STANDING_ORDERS_STEPS: BillStep[] = [
	{
		label: 'Filed',
		summary: 'A member, the government, or one day the people, hands it in.',
		tone: 'filed',
		detail: (
			<>
				The authors sign the bill and file it with the Parliament Secretary, with an electronic
				copy, and it gets a number. A bill can cover one subject only: a rider tucked in on
				something else is not allowed. Before it goes on the agenda the Parliament Secretary checks
				that nothing in it is foreign to its title, and if it spends public money its explanatory
				statement has to say roughly how much.{' '}
				<a href='#kinds-of-bill' className='rule-link'>
					Who can file what is below
				</a>
				.
			</>
		),
	},
	{
		label: 'First reading',
		summary: 'Number, title and author are read, the sponsor speaks, and it goes to a committee.',
		tone: 'early',
		detail: (
			<>
				This is new: the sponsorship speech now comes here, at first reading, before any committee
				has looked at the bill. Nothing is debated and nothing is voted on. The Speaker refers the
				bill to a committee, and the author of a Private Member Bill may ask for co-authors to be
				added. If a committee chair thinks the bill went to the wrong committee, they can ask the
				Committee on Standing Orders and Procedures to move it, and that committee has 5 days to
				decide.
			</>
		),
	},
	{
		label: 'Committee',
		summary: 'A committee goes through it line by line — and anyone it affects can ask to be heard.',
		tone: 'committee',
		detail: (
			<>
				The committee examines the bill in detail, line by line. It may invite experts, ministries
				and the public. And a person a bill particularly affects may petition to be heard, in person
				or through a lawyer, which is a right the Transition Authority&rsquo;s rules never gave. The
				committee can adopt the bill, amend it, revise it or reject it. It cannot swap in a
				substitute bill of its own. Its report has to set out what members and resource persons
				said and every amendment with its reason, and members sign it with support, reservation or
				dissent. The report is made public.
			</>
		),
		publicAction: {
			text: 'This is the stage where an outsider can change a bill. If a bill affects you, you can petition the committee to be heard (Order 81).',
			href: 'https://parliament.bangsamoro.gov.ph/position-papers/',
			label: 'Call for position papers',
		},
	},
	{
		label: 'Second reading',
		summary: 'The whole Parliament questions it and amends it, then approves it by voice.',
		tone: 'advancing',
		detail: (
			<>
				The bill is read in full unless members have had copies for 3 calendar days. The committee
				presents its report, members question the sponsor (interpellation), and then comes the
				period of amendments. An amendment only counts if it was raised during interpellation, page
				and line. And a member&rsquo;s amendment from the floor is now accepted or denied by the
				sponsor, not put to a vote. The bill is approved by a majority of those present, by voice
				&mdash; unless a member calls a division, which makes every member answer by name. Once a
				bill passes or fails here, no bill with substantially the same provisions can come to a
				second-reading vote in the same session period.
			</>
		),
	},
	{
		label: 'Third reading',
		summary: 'A final vote. Only the title is read, and nothing can change.',
		tone: 'passed',
		detail: (
			<>
				Members must have had printed copies for 3 calendar days, unless it is a certified or
				emergency bill, which can be voted on the same day. The Parliament Secretary reads only the
				title. The Speaker then has the roll called &mdash; by voice, by show of hands, or by
				members standing or sitting. Anyone abstaining has to say so aloud and does not have to
				explain. A show of hands is quicker than a call of names, and it may leave no record of who
				voted which way.
			</>
		),
	},
	{
		label: 'Signed',
		summary: 'The Chief Minister signs within 30 days — or it becomes law anyway.',
		tone: 'passed',
		detail: (
			<>
				The Speaker attests the printed bill without delay and presents it to the Chief Minister.
				The Chief Minister has 30 days from receiving it. If those days pass without a signature, it
				becomes law as if it had been signed. Silence is not a veto here.
			</>
		),
	},
	{
		label: 'In force',
		summary: 'Published, then law 15 days later.',
		tone: 'enacted',
		detail: (
			<>
				The act takes effect 15 days after it is published in full in the Bangsamoro Gazette or in a
				newspaper circulating in the region. The Speaker sends certified copies to the President and
				to Congress, which keeps Manila informed. It is not an approval the act has to wait for.{' '}
				<Link href='/acts' className='rule-link'>
					Every act passed is listed here
				</Link>
				.
			</>
		),
	},
]
