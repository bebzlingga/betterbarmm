import { CheckIcon, MinusIcon, QuestionIcon } from '@phosphor-icons/react/ssr'

/* ============================================================
   Graphics for "Who sets the rules for AI in the Bangsamoro?"

   Plain HTML on the site's tokens, as the other explainers' graphics are,
   so they read in both themes and print. Whether a rule reaches someone is
   told by its mark and its word, never by color alone.
   ============================================================ */

const FIG = 'bb-graphic my-10 leading-[1.7] border border-[var(--rule)] bg-[var(--paper)] p-5 sm:p-7'
const CAPTION = 'mt-5 text-[0.78125rem] leading-[1.7] text-[var(--ink-3)]'
const KICKER = 'text-[0.65625rem] font-semibold uppercase tracking-[0.14em] text-[var(--brass)]'
const TITLE = 'mt-2 text-[0.9375rem] font-bold leading-snug text-[var(--ink)]'

/* ---- 1. The rules, in order ---- */

const TIMELINE = [
	{ when: 'Aug 2012', what: 'Data Privacy Act', note: 'Covers any system that handles personal data, AI included.', ai: false },
	{ when: 'Sep 2024', what: 'COMELEC Resolution No. 11064', note: 'AI campaign material labelled, deepfakes banned, online accounts registered.', ai: true },
	{ when: 'Dec 2024', what: 'Privacy Commission Advisory No. 2024-04', note: 'How the privacy law applies to AI: explain it, check it for bias, let people contest it.', ai: true },
	{ when: 'Jun 2026', what: 'DICT–CSC Joint Memorandum Circular No. 003', note: 'Principles and duties for every public servant who builds, buys or uses AI.', ai: true },
	{ when: 'Nov 2026', what: 'Executive Order No. 131', note: 'A national AI Governance Framework and a National AI Council under the Executive Secretary.', ai: true },
	{ when: 'Not yet', what: 'An AI law', note: 'Bills in the House and Senate; none passed.', ai: false },
] as const

export function Timeline() {
	return (
		<figure className={FIG}>
			<p className={KICKER}>The rules so far</p>
			<p className={TITLE}>A privacy law for 14 years; rules written for AI only since 2024, and no AI law yet.</p>
			<ol className='!mt-6 !list-none space-y-0 border-l border-[var(--rule)] !pl-0 [&>li+li]:!mt-0'>
				{TIMELINE.map((t) => (
					<li key={t.what} className='relative grid gap-1 py-3 pl-6 sm:grid-cols-[6.5rem_1fr] sm:gap-4'>
						<span
							aria-hidden='true'
							className={`absolute -left-[5px] top-[1.15rem] size-[9px] rounded-full ${t.when === 'Not yet' ? 'border border-[var(--ink-3)] bg-[var(--paper)]' : 'bg-[var(--accent)]'}`}
						/>
						<span className='font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-[var(--ink-3)] sm:pt-[0.2rem]'>{t.when}</span>
						<span className='min-w-0'>
							<span className='block text-[0.90625rem] font-bold text-[var(--ink)]'>
								{t.what}
								{t.ai ? <span className='ml-2 font-mono text-[0.5625rem] font-semibold uppercase tracking-[0.12em] text-[var(--accent)]'>About AI</span> : null}
							</span>
							<span className='mt-0.5 block text-[0.8125rem] leading-[1.55] text-[var(--ink-2)]'>{t.note}</span>
						</span>
					</li>
				))}
			</ol>
			<figcaption className={CAPTION}>As of 25 November 2026, from the sources listed at the end of this explainer.</figcaption>
		</figure>
	)
}

/* ---- 2. What the June circular asks ---- */

const DUTIES = [
	{ duty: 'A person decides', detail: 'Where lives or hard-to-reverse harm are at stake, AI may advise; a human makes the final decision.' },
	{ duty: 'Say AI was used', detail: 'Disclose to the public whether AI was used in the office’s work and services.' },
	{ duty: 'A right to object', detail: 'Anyone affected may contest an AI-assisted decision, ask for a human review and get redress.' },
	{ duty: 'Check for bias', detail: 'Bias audits; systems that respect many languages and cultures.' },
	{ duty: 'Privacy first', detail: 'A privacy impact assessment before deployment, and periodically after.' },
	{ duty: 'Someone answers', detail: 'An internal committee advises; the head of office is accountable, even when a contractor built it.' },
	{ duty: 'In the contracts', detail: 'The principles written into each office’s ICT plan, terms of reference and contracts.' },
	{ duty: 'Consult and train', detail: 'Staff consulted when AI changes their work; training in AI ethics, security and governance.' },
] as const

export function Duties() {
	return (
		<figure className={FIG}>
			<p className={KICKER}>Joint Memorandum Circular No. 003, s. 2026</p>
			<p className={TITLE}>Eight things the circular asks of a government office that uses AI.</p>
			<ol className='!mt-6 grid !list-none gap-px border border-[var(--rule)] bg-[var(--rule)] !pl-0 sm:grid-cols-2 [&>li+li]:!mt-0'>
				{DUTIES.map((d, i) => (
					<li key={d.duty} className='flex gap-3 bg-[var(--paper)] p-4'>
						<span className='num w-5 shrink-0 pt-[0.1rem] text-[0.75rem] font-semibold text-[var(--accent)]'>{String(i + 1).padStart(2, '0')}</span>
						<span className='min-w-0'>
							<span className='block text-[0.90625rem] font-bold text-[var(--ink)]'>{d.duty}</span>
							<span className='mt-1 block text-[0.8125rem] leading-[1.55] text-[var(--ink-2)]'>{d.detail}</span>
						</span>
					</li>
				))}
			</ol>
			<figcaption className={CAPTION}>Sections 5, 6, 7, 8 and 10 of the circular, signed by the DICT and the Civil Service Commission on 9 June 2026.</figcaption>
		</figure>
	)
}

/* ---- 3. Who in the Bangsamoro it reaches ---- */

type Reach = 'named' | 'not named' | 'none'

const REACH: { who: string; reach: Reach; detail: string }[] = [
	{ who: 'Provinces, cities, municipalities and barangays', reach: 'named', detail: 'Local government units are named in the circular’s scope, so their officials and employees are covered.' },
	{ who: 'State universities and colleges in the region', reach: 'named', detail: 'Named in the scope, as are national agencies and their offices in the region.' },
	{ who: 'The Bangsamoro ministries and offices', reach: 'not named', detail: 'Neither a national agency nor a local government unit, and autonomous regions are not named. The circular does not say.' },
	{ who: 'A Bangsamoro policy of its own', reach: 'none', detail: 'None found. Bill No. 116 on digital services stopped at first reading; the 2026–2028 agenda does not mention AI.' },
]

const MARK: Record<Reach, { label: string; mark: React.ReactNode }> = {
	named: {
		label: 'Covered',
		mark: (
			<span className='grid size-6 shrink-0 place-items-center rounded-full bg-[var(--accent-fill)] text-white'>
				<CheckIcon size={13} weight='bold' aria-hidden='true' />
			</span>
		),
	},
	'not named': {
		label: 'Not named',
		mark: (
			<span className='grid size-6 shrink-0 place-items-center rounded-full border border-[var(--accent)] text-[var(--accent)]'>
				<QuestionIcon size={13} weight='bold' aria-hidden='true' />
			</span>
		),
	},
	none: {
		label: 'Not yet',
		mark: (
			<span className='grid size-6 shrink-0 place-items-center rounded-full border border-[var(--rule)] text-[var(--ink-3)]'>
				<MinusIcon size={13} weight='bold' aria-hidden='true' />
			</span>
		),
	},
}

export function ReachFigure() {
	return (
		<figure className={FIG}>
			<p className={KICKER}>Who the circular reaches</p>
			<p className={TITLE}>The region’s local governments are covered. Its regional government is not named, and has no AI policy of its own.</p>
			<ul className='!mt-6 grid !list-none gap-px border border-[var(--rule)] bg-[var(--rule)] !pl-0 sm:grid-cols-2 [&>li+li]:!mt-0'>
				{REACH.map((r) => {
					const m = MARK[r.reach]
					return (
						<li key={r.who} className='flex gap-3 bg-[var(--paper)] p-4'>
							<span className='mt-0.5'>{m.mark}</span>
							<span className='min-w-0'>
								<span className='block font-mono text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-[var(--accent)]'>{m.label}</span>
								<span className='mt-0.5 block text-[0.90625rem] font-bold text-[var(--ink)]'>{r.who}</span>
								<span className='mt-1 block text-[0.8125rem] leading-[1.55] text-[var(--ink-2)]'>{r.detail}</span>
							</span>
						</li>
					)
				})}
			</ul>
			<figcaption className={CAPTION}>Section 3 of Joint Memorandum Circular No. 003, s. 2026, read as of 25 November 2026.</figcaption>
		</figure>
	)
}

export const AI_GOVERNANCE_FIGURES = {
	timeline: <Timeline />,
	duties: <Duties />,
	reach: <ReachFigure />,
}
