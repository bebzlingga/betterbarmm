import type { Metadata } from 'next'
import Link from 'next/link'
import { QuestionIcon } from '@phosphor-icons/react/dist/ssr'
import { Head, SourcePill } from '../_components/explainer'
import { PageHeader } from '../_components/page-header'
import { ReadingColumn } from '../_components/reading-column'
import { Reveal } from '../_components/reveal'
import type { TocItem } from '@betterbarmm/editorial'

export const metadata: Metadata = {
	title: 'Common questions',
	description:
		'Short answers about the Bangsamoro Parliament — who its members are, how a law is made, why so few votes are on the record, what a committee can compel, and how an ordinary person can take part.',
}

/* ============================================================
   Common questions

   This began as the opening section of "How Parliament works" and outgrew
   it. The two pages do different jobs and should stay that way: this one
   answers the question someone arrived with, in a line or two, and hands
   them off. The other one is the reference, where every claim carries the
   rule it came from.

   So the discipline here is brevity and the link. An answer that grows past
   three sentences belongs on the reference page, and this one should point
   at it rather than reproduce it — otherwise the site is back to two pages
   saying the same thing in different words, which is the problem the merge
   was undoing.

   Several of these exist to correct an assumption rather than fill a gap:
   Manila gets notice and not a veto, refusing to sign passes the bill,
   Question Hour has no public microphone, and a committee can compel you.
   ============================================================ */

const POSITION_PAPERS = 'https://parliament.bangsamoro.gov.ph/position-papers/'
const SCHEDULES = 'https://parliament.bangsamoro.gov.ph/schedules/'

/** A question and its short answer. */
function Question({ ask, children }: { ask: string; children: React.ReactNode }) {
	return (
		<div className='flex gap-4 rounded-[var(--dv-r)] border border-[var(--rule)] bg-[var(--paper)] p-6 sm:p-7'>
			<span className='grid size-9 shrink-0 place-items-center rounded-full bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] text-[var(--accent)]'>
				<QuestionIcon size={19} weight='duotone' aria-hidden='true' />
			</span>
			<div className='min-w-0'>
				<h3 className='font-[family-name:var(--font-display)] text-[1.0625rem] font-bold leading-snug tracking-[-0.01em] text-[var(--ink)]'>{ask}</h3>
				<div className='copy mt-2 text-[var(--ink-2)]'>{children}</div>
			</div>
		</div>
	)
}

/**
 * Where the whole answer lives, with the rule it comes from. Every question
 * ends in one of these — an answer here that stands alone is an answer that
 * has grown too long for this page.
 */
function Full({ href, children }: { href: string; children: React.ReactNode }) {
	return (
		<Link href={href} className='rule-link'>
			{children}
		</Link>
	)
}

function Outside({ href, children }: { href: string; children: React.ReactNode }) {
	return (
		<a href={href} target='_blank' rel='noreferrer' className='rule-link'>
			{children}
		</a>
	)
}

/* The page's sections, in the order they appear, and the index in the margin
   beside them. Kept in one place so the two cannot drift apart. */
const SECTIONS: TocItem[] = [
	{ id: 'the-parliament', label: 'The Parliament itself' },
	{ id: 'measures', label: 'Bills, acts, resolutions' },
	{ id: 'the-record', label: 'Votes and the record' },
	{ id: 'taking-part', label: 'Taking part' },
	{ id: 'powers', label: 'Powers people miss' },
]

/**
 * A section, headed the way "How Parliament works" is: the kicker in the
 * accent and the claim under it, both ranged left, so the heading shares an
 * edge with the questions beneath it and with the index in the margin.
 */
function Block({
	id,
	label,
	title,
	lead,
	children,
}: {
	id: string
	label: string
	title: string
	lead?: string
	children: React.ReactNode
}) {
	return (
		<Reveal>
			{/* DM Sans below the masthead, and `scroll-mt` to clear the sticky
			    header — see the notes on the same section in `how-parliament-works`. */}
			<section id={id} className='scroll-mt-24 font-sans'>
				<Head label={label} title={title} lead={lead} />
				<div className='mt-10 grid grid-cols-1 gap-4 lg:grid-cols-2 [&>*]:min-w-0'>{children}</div>
			</section>
		</Reveal>
	)
}

const HOW = '/how-parliament-works'
const BTA = '/how-parliament-works/transition-authority'

export default function QuestionsPage() {
	return (
		<>
			<PageHeader
				emphasis='brand'
				align='left'
				size='compact'
				eyebrow='The questions people actually ask'
				title='Short answers first.'
				titleMuted='The long ones are a click away.'
				description='Most people come to a parliament with one specific question, not with an interest in parliamentary procedure. These are the ones that come up, answered in a line or two under the Standing Orders the elected Parliament adopted on 24 November 2026, in force from 10 December 2026 — with a link to the page that gives the whole answer and names the Order it rests on.'
			/>

			<ReadingColumn sections={SECTIONS}>
				<Block
					id='the-parliament'
					label='The Parliament itself'
					title='What this body actually is.'
					lead='It is not a national legislature, and it does more than make laws: it elects the government.'
				>
					<Question ask='Is this the same as Congress?'>
						No. Parliament makes law for the Bangsamoro region only, using powers a national law
						handed it. It sends copies of everything it passes to the President and to Congress, but
						that is notice — nobody in Manila has to approve a Bangsamoro law for it to take effect.{' '}
						<Full href={`${HOW}#limits`}>What holds it back</Full>.
					</Question>
					<Question ask='Did anyone vote for these 80 members?'>
						Yes. The 80 Members of the first Bangsamoro Parliament were elected on 14 September 2026
						and took their seats on 30 October 2026. From 2019 until then, the region&rsquo;s laws
						were made by the appointed Bangsamoro Transition Authority.{' '}
						<Full href='/members/elected'>The First Parliament</Full> ·{' '}
						<Full href={BTA}>How the Transition Authority worked</Full>.
					</Question>
					<Question ask='Who is actually in charge — the Speaker or the Chief Minister?'>
						Both, of different things. The Speaker presides over Parliament and has to stay neutral in
						debate. The Chief Minister, whom Parliament elects, leads the government — and the
						government answers to Parliament, which can remove it by a vote of no confidence of
						two-thirds of all members.{' '}
						<Full href={`${HOW}#what-it-is`}>What it is</Full>.
					</Question>
					<Question ask='Who is the Wali?'>
						The ceremonial head of the Bangsamoro. The Wali opens the first session of a new
						Parliament by striking the agong, and does not run its business.{' '}
						<Full href={`${HOW}#glossary`}>The words they use</Full>.
					</Question>
					<Question ask='Can Parliament simply change its own rules?'>
						Most of them, yes. 41 members can amend any Standing Order except a provision that comes
						from the Organic Law, which Parliament cannot touch, and an amendment takes effect 15 days
						after it is published. A majority of the members present can also suspend a Standing Order
						to pass a measure.{' '}
						<Full href={`${HOW}#limits`}>What holds it back</Full>.
					</Question>
				</Block>

				<Block
					id='measures'
					label='Bills, acts, resolutions'
					title='What Parliament produces.'
					lead='Three words that get used interchangeably in the news and mean quite different things here.'
				>
					<Question ask='What is the difference between a bill, an act, and a resolution?'>
						A bill is a proposal. An act is a bill that made it all the way through and became law —
						here they are called Bangsamoro Autonomy Acts. A resolution is Parliament stating a
						position: it never becomes law.{' '}
						<Full href={`${HOW}#the-bill-path`}>The path a bill takes</Full>.
					</Question>
					<Question ask='Who is allowed to file a bill?'>
						The Government of the Day files Government Bills, which go first. A member who is not a
						minister files a Private Member Bill. The Standing Orders also name a Popular Initiative,
						a bill proposed by the people, but it cannot be used until Parliament provides for it.{' '}
						<Full href={`${HOW}#kinds-of-bill`}>Kinds of bill</Full>.
					</Question>
					<Question ask='What happens if the Chief Minister refuses to sign a bill?'>
						Refusing changes nothing on its own. 30 days after a passed bill reaches the Chief Minister
						it becomes law whether or not anyone signed it — the deadline works in the bill&rsquo;s
						favor. <Full href={`${HOW}#the-bill-path`}>The path a bill takes</Full>.
					</Question>
					<Question ask='When does a new law actually start to apply to me?'>
						15 days after it is published in full in the Bangsamoro Gazette or in a newspaper
						circulating in the region — not the day it was passed, and not the day it was signed.{' '}
						<Full href={`${HOW}#the-bill-path`}>The path a bill takes</Full>.
					</Question>
					<Question ask='Why are there so many resolutions and so few acts?'>
						Because a resolution is much easier to pass and does much less. Simple and concurrent
						resolutions — on Parliament&rsquo;s own business, or expressing an opinion, sympathy or
						commendation — do not go through the stages of legislation at all.{' '}
						<Full href={`${HOW}#resolutions`}>Resolutions</Full>.
					</Question>
					<Question ask='A law was passed, so why has nothing changed?'>
						Passing a law and putting it into effect are separate things. The detailed rules that
						make an act work in practice — the implementing rules and regulations — are issued
						afterwards, and an act without them can sit on the books doing very little.{' '}
						<Full href='/irr'>Implementing rules on record</Full>.
					</Question>
				</Block>

				<Block
					id='the-record'
					label='Votes and the record'
					title='What you can see, and what was never written down.'
					lead='The honest answer to most questions here is that the record does not exist — and there is a rule that explains why.'
				>
					<Question ask='How do I find out how my member voted on something?'>
						Usually you cannot. Most questions, the final vote on a bill included, can be decided by
						voice, show of hands, or members standing or sitting, which leave no names. A vote is taken
						name by name only when a member calls a division — and in the election of the Chief
						Minister and the Speaker, where every member&rsquo;s vote goes in the Journal.{' '}
						<Full href={`${HOW}#voting-and-the-record`}>Voting and the record</Full>.
					</Question>
					<Question ask='Why are there only a handful of recorded votes on this site?'>
						Because there are only a handful in the source. Parliament has published 52 journals, all
						from the Transition Authority and none after March 2023, and its rules required every
						vote taken name by name to be written down in full. Those are the ones shown; the rest went
						through by voice.{' '}
						<Full href='/journal'>The recorded votes</Full>.
					</Question>
					<Question ask='Where is the official record of a sitting kept?'>
						In the Journal, Parliament&rsquo;s own written record of what happened. It must carry
						every named vote in full, and the names of the members who answered the roll call and of
						those who were absent.{' '}
						<Full href={`${HOW}#voting-and-the-record`}>Voting and the record</Full>.
					</Question>
					<Question ask='Are sittings broadcast?'>
						They have to be. Plenary sittings must be broadcast, recorded and livestreamed with
						captions, and committee meetings streamed too — except executive sessions, which are
						closed.{' '}
						<Full href={`${HOW}#voting-and-the-record`}>Voting and the record</Full>.
					</Question>
					<Question ask='What language is any of this in?'>
						Proceedings are recorded as spoken and translated into Filipino, Arabic, and English. The
						official records are kept in Filipino and English, with Arabic on request.{' '}
						<Full href={`${HOW}#voting-and-the-record`}>Voting and the record</Full>.
					</Question>
				</Block>

				<Block
					id='taking-part'
					label='Taking part'
					title='Where an outsider actually fits.'
					lead='There is one stage, and most effort aimed at the others is wasted. This is the most practical thing on the page.'
				>
					<Question ask='Can I attend a session, or speak at one?'>
						You can watch — sittings are open to the public unless Parliament announces otherwise,
						and they are livestreamed — but you cannot speak on the floor. The place an outsider can
						be heard is a committee.{' '}
						<Full href={`${HOW}#where-you-come-in`}>Where you come in</Full>.
					</Question>
					<Question ask='There is a bill I want changed. Who do I write to?'>
						The committee holding it, while it is still there. On the floor, a member&rsquo;s
						amendment is accepted or denied by the bill&rsquo;s sponsor, and at third reading nothing
						can be changed at all. <Outside href={SCHEDULES}>Committee schedules</Outside> say where a
						bill is being heard.
					</Question>
					<Question ask='What should a position paper actually say?'>
						Name the measure, name the section, and give the wording you want instead. A committee
						can adopt, amend, revise or reject a bill before it reports it back, so a specific
						proposed change is something it can act on; a general statement of support or opposition
						is not. <Outside href={POSITION_PAPERS}>Parliament&rsquo;s call for position papers</Outside>.
					</Question>
					<Question ask='Is a committee obliged to hear me?'>
						Whether to invite the public is up to the committee. But if a bill particularly affects
						you, you can petition the committee to be heard, in person or through a lawyer (Order
						81).{' '}
						<Full href={`${HOW}#where-you-come-in`}>Where you come in</Full>.
					</Question>
					<Question ask='Question Hour sounds like my chance to ask something. Is it?'>
						No. Question Hour belongs to the Loyal Opposition: 60 minutes on the second Thursday of
						each month, with its questions sent in writing to the Parliament Secretary on the first
						Monday. There is no public microphone; the way in is through an opposition member.{' '}
						<Full href={`${HOW}#question-hour`}>Question Hour</Full>.
					</Question>
					<Question ask='Can I just ask my member to do something?'>
						You can, and the rulebook is on your side: a member&rsquo;s listed duties include
						faithfully putting forward the demands and interests of their constituents and making
						information about their legislative work public.{' '}
						<Full href='/members/elected'>Every Member of the First Parliament</Full>.
					</Question>
				</Block>

				<Block
					id='powers'
					label='Powers people miss'
					title='The parts that surprise people.'
					lead='Powers that are in the Standing Orders, are rarely discussed, and can reach an ordinary person directly.'
				>
					<Question ask='Can a committee force me to show up?'>
						Yes. A committee can summon you and order documents produced, by a subpoena its chair signs
						and the Speaker approves. Inside the region the Sergeant-at-Arms serves it; outside it, the
						local police do.{' '}
						<Full href={`${HOW}#committees`}>Committees</Full>.
					</Question>
					<Question ask='And what if I ignore it?'>
						A witness who refuses to testify, lies, or holds back documents can be cited in contempt
						and detained until they comply.{' '}
						<Full href={`${HOW}#committees`}>Committees</Full>.
					</Question>
					<Question ask='Can a member be arrested?'>
						Yes, in most circumstances. The protection is narrow: it applies only while Parliament
						is in session, and only to offences punishable by no more than 6 years.{' '}
						<Full href={`${HOW}#members`}>Rules on members</Full>.
					</Question>
					<Question ask='Can a member vote on something they stand to profit from?'>
						No. A member may not vote on a measure in which they have a personal financial interest,
						and another member can move to have that vote disallowed.{' '}
						<Full href={`${HOW}#members`}>Rules on members</Full>.
					</Question>
					<Question ask='Can Parliament punish its own members?'>
						Yes, without anyone outside being involved. A majority of all members can reprimand or
						censure a member; two-thirds can suspend one for up to 6 months, or expel one.{' '}
						<Full href={`${HOW}#members`}>Rules on members</Full>.
					</Question>
				</Block>

				<Reveal>
					<section>
						<Head label='Where the full answers are' title='The pages behind these answers' />
						<div className='mt-8 flex flex-wrap gap-2.5'>
							<SourcePill href={HOW}>How the elected Parliament works</SourcePill>
							<SourcePill href={`${HOW}#the-bill-path`}>How a bill becomes law</SourcePill>
							<SourcePill href={BTA}>The Transition Authority&rsquo;s rules, 2019–2026</SourcePill>
						</div>
						<p className='mt-8 bb-body text-[var(--ink-3)]'>
							Every answer above is short on purpose. The pages behind it carry the same ground in
							full, and name the Order each point rests on — where they and this page differ, they
							are right.
						</p>
					</section>
				</Reveal>
			</ReadingColumn>
		</>
	)
}
