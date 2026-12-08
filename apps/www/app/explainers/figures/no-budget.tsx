import {
	BankIcon,
	BriefcaseIcon,
	BuildingsIcon,
	CalendarCheckIcon,
	CalendarXIcon,
	CaretDownIcon,
	ChalkboardTeacherIcon,
	CheckIcon,
	CraneIcon,
	FileTextIcon,
	HandCoinsIcon,
	HandshakeIcon,
	LockIcon,
	PathIcon,
	PauseCircleIcon,
	PauseIcon,
	ReceiptIcon,
	ScalesIcon,
	ScrollIcon,
	SealCheckIcon,
	SignatureIcon,
	StudentIcon,
	WalletIcon,
	XIcon,
} from '@phosphor-icons/react/ssr'
import type { ReactNode } from 'react'

/* ============================================================
   Graphics for "What happens if no budget is passed by the end of 2026?"

   The article is told mostly in these; the Markdown around them is a line
   or two a section. A new budget's months are solid, a re-enacted budget's
   are hatched, and each says in words which is which, so nothing rests on
   colour alone. Text sits in divs, not p: the article's `p + p` and list
   rules are unlayered and would beat the utilities here.
   ============================================================ */

type Icon = typeof CheckIcon

const FIG = 'bb-graphic my-12 rounded-[1.25rem] bg-[var(--paper-2)] p-5 leading-[1.6] sm:p-8'
const CARD = 'rounded-xl bg-[var(--paper)] p-5'
const KICKER = 'text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-[var(--brass)]'
const TITLE = 'mt-2 max-w-[36rem] font-[family-name:var(--font-display)] text-[1.25rem] font-extrabold leading-[1.25] tracking-[-0.02em] text-[var(--ink)]'
const CAPTION = 'mt-6 text-[0.78125rem] leading-[1.6] text-[var(--ink-3)]'
const HEAD = 'text-[0.9375rem] font-bold leading-snug text-[var(--ink)]'
const BODY = 'text-[0.875rem] leading-[1.6] text-[var(--ink-2)]'
const NEW = 'bg-[var(--accent-fill)]'
const OLD = 'border border-dashed border-[var(--accent)] bg-[repeating-linear-gradient(135deg,var(--accent)_0_1.5px,transparent_1.5px_6px)] opacity-70'

function Fig({ kicker, title, caption, children }: { kicker?: string; title?: string; caption?: ReactNode; children: ReactNode }) {
	return (
		<figure className={FIG}>
			{kicker ? <div className={KICKER}>{kicker}</div> : null}
			{title ? <div className={TITLE}>{title}</div> : null}
			<div className={kicker || title ? 'mt-7' : ''}>{children}</div>
			{caption ? <figcaption className={CAPTION}>{caption}</figcaption> : null}
		</figure>
	)
}

function Tile({ icon: I, solid = false }: { icon: Icon; solid?: boolean }) {
	return (
		<span
			aria-hidden='true'
			className={`grid size-11 shrink-0 place-items-center rounded-full ${solid ? 'bg-white/15 text-white' : 'bg-[color-mix(in_srgb,var(--accent)_11%,var(--paper))] text-[var(--accent)]'}`}
		>
			<I size={22} weight='duotone' />
		</span>
	)
}

/** "Goes on" or "Waits", in words beside the mark. */
function Status({ go }: { go: boolean }) {
	return go ? (
		<span className='inline-flex items-center gap-1 rounded-full bg-[var(--accent-fill)] px-2.5 py-0.5 text-[0.6875rem] font-semibold text-white'>
			<CheckIcon size={11} weight='bold' aria-hidden='true' />
			Goes on
		</span>
	) : (
		<span className='inline-flex items-center gap-1 rounded-full border border-dashed border-[var(--accent)] px-2.5 py-0.5 text-[0.6875rem] font-semibold text-[var(--accent)]'>
			<PauseIcon size={10} weight='fill' aria-hidden='true' />
			Waits
		</span>
	)
}

/* ---- The short answer ---- */

const GLANCE: { icon: Icon; head: string; text: string }[] = [
	{ icon: SealCheckIcon, head: 'No shutdown', text: 'The law always leaves a budget in force.' },
	{ icon: WalletIcon, head: 'Pay goes on', text: 'Salaries, pensions and the running costs of ongoing programs continue.' },
	{ icon: PauseCircleIcon, head: 'New things wait', text: 'New roads, buildings and programs start only with the new budget.' },
	{ icon: CalendarCheckIcon, head: 'It can still pass late', text: 'What was spent in the meantime counts as part of it.' },
]

export function Glance() {
	return (
		<Fig kicker='The short answer' title='The government runs on last year’s budget, trimmed, until the new one passes.'>
			<div className='grid gap-3 sm:grid-cols-2'>
				{GLANCE.map((g) => (
					<div key={g.head} className={`${CARD} flex items-start gap-4`}>
						<Tile icon={g.icon} />
						<div>
							<div className={HEAD}>{g.head}</div>
							<div className={`mt-1 ${BODY}`}>{g.text}</div>
						</div>
					</div>
				))}
			</div>
		</Fig>
	)
}

/* ---- Three words ---- */

const TERMS: { icon: Icon; term: string; text: string }[] = [
	{ icon: ScrollIcon, term: 'Re-enacted budget', text: 'Last year’s budget, kept in force in a trimmed form until the new one is law.' },
	{ icon: CraneIcon, term: 'Capital outlay', text: 'Money for things that last: roads, buildings, vehicles, equipment.' },
	{ icon: SignatureIcon, term: 'Notice of Award', text: 'The notice that names a contract’s winning bidder. Building starts after it.' },
]

export function Terms() {
	return (
		<figure className='bb-graphic my-12'>
			<div className={KICKER}>Three words you will see</div>
			<dl className='mt-5 grid gap-6 border-t border-[var(--rule)] pt-6 sm:grid-cols-3'>
				{TERMS.map((t) => (
					<div key={t.term} className='flex items-start gap-3'>
						<t.icon size={22} weight='duotone' aria-hidden='true' className='mt-0.5 shrink-0 text-[var(--accent)]' />
						<div>
							<dt className={HEAD}>{t.term}</dt>
							<dd className={`mt-1 ${BODY}`}>{t.text}</dd>
						</div>
					</div>
				))}
			</dl>
		</figure>
	)
}

/* ---- One budget, one year ---- */

const YEAR = [
	{ date: '30 Sep', text: 'The Chief Minister sends the proposed budget, “as far as practicable”.' },
	{ date: 'Oct to Dec', text: 'Parliament can cut and move amounts, but never raise the total.' },
	{ date: '31 Dec', text: 'The deadline. This year’s budget runs out.', mark: true },
	{ date: '1 Jan', text: 'The new budget year begins.' },
]

export function Year() {
	return (
		<Fig kicker='The budget year' title='Each budget lasts one year, so the next must be law by 31 December.' caption='BAA 84, Sections 23, 25 and 31.'>
			<ol className='grid gap-6 sm:grid-cols-4 sm:gap-4'>
				{YEAR.map((y) => (
					<li
						key={y.date}
						className={`relative border-l-2 pl-5 sm:border-l-0 sm:border-t-2 sm:pl-0 sm:pt-5 ${y.mark ? 'border-[var(--accent-fill)]' : 'border-[var(--rule)]'}`}
					>
						<span
							aria-hidden='true'
							className={`absolute -left-[7px] top-0 size-3 rounded-full sm:-top-[7px] sm:left-0 ${y.mark ? 'bg-[var(--accent-fill)] ring-4 ring-[color-mix(in_srgb,var(--accent)_20%,transparent)]' : 'border-2 border-[var(--ink-mute)] bg-[var(--paper-2)]'}`}
						/>
						<div className={`font-[family-name:var(--font-display)] text-[1.125rem] font-extrabold ${y.mark ? 'text-[var(--accent)]' : 'text-[var(--ink)]'}`}>{y.date}</div>
						<div className={`mt-1 ${BODY}`}>{y.text}</div>
					</li>
				))}
			</ol>
		</Fig>
	)
}

/* ---- The sentence in the law ---- */

export function Law() {
	return (
		<figure className='bb-graphic my-12 border-l-[3px] border-[var(--accent-fill)] pl-6 sm:pl-8'>
			<blockquote className='!m-0 !border-0 !p-0 !font-[family-name:var(--font-display)] text-[1.375rem] font-bold leading-[1.3] tracking-[-0.015em] text-[var(--ink)] sm:text-[1.5rem]'>
				“The GAAB for the preceding fiscal year shall be deemed re-enacted and shall remain in force and effect until the Parliament passes” the new one.
			</blockquote>
			<figcaption className='mt-4 text-[0.8125rem] text-[var(--ink-3)]'>
				The Bangsamoro Budget System Act, <a href='https://legislation.betterbarmm.com/acts/84'>BAA 84</a>, Section 33
			</figcaption>
		</figure>
	)
}

/* ---- What a re-enacted budget keeps, and what it holds back ---- */

const KEEPS: { icon: Icon; text: string }[] = [
	{ icon: PathIcon, text: 'Programs and projects already under way, except their capital outlays' },
	{ icon: WalletIcon, text: 'Salaries, benefits, pensions and terminal leave' },
	{ icon: HandCoinsIcon, text: 'Local governments’ shares, the Contingent Fund and other special funds' },
	{ icon: BankIcon, text: 'Support to government corporations' },
	{ icon: HandshakeIcon, text: 'Newly approved foreign-assisted projects' },
]

const WAITS: { icon: Icon; text: string }[] = [
	{ icon: CraneIcon, text: 'Capital outlays: roads, buildings, vehicles, equipment. None is paid from the re-enacted budget.' },
	{ icon: FileTextIcon, text: 'New programs, except newly approved foreign-assisted projects' },
	{ icon: SignatureIcon, text: 'Notices of Award. Bidding can go as far as recommending a winner.' },
	{ icon: LockIcon, text: 'Shifting unused items to other uses as savings' },
]

function Side({ go, items }: { go: boolean; items: { icon: Icon; text: string }[] }) {
	return (
		<div className={`${CARD} ${go ? '' : 'border border-dashed border-[var(--accent)]/50'}`}>
			<div className='flex items-center gap-3'>
				<span
					aria-hidden='true'
					className={`grid size-7 place-items-center rounded-full ${go ? 'bg-[var(--accent-fill)] text-white' : 'border-2 border-dashed border-[var(--accent)] text-[var(--accent)]'}`}
				>
					{go ? <CheckIcon size={14} weight='bold' /> : <PauseIcon size={12} weight='fill' />}
				</span>
				<span className='text-[1rem] font-bold text-[var(--ink)]'>{go ? 'Keeps going' : 'Waits for the new budget'}</span>
			</div>
			<ul className='!mt-4 grid gap-3'>
				{items.map((it) => (
					<li key={it.text} className='flex items-start gap-3'>
						<it.icon size={20} weight='duotone' aria-hidden='true' className={`mt-px shrink-0 ${go ? 'text-[var(--accent)]' : 'text-[var(--ink-mute)]'}`} />
						<span className={BODY}>{it.text}</span>
					</li>
				))}
			</ul>
		</div>
	)
}

export function Covered() {
	return (
		<Fig kicker='A re-enacted budget' title='It keeps what is already running and holds back what is new.' caption='BAA 84, Sections 33 and 45.'>
			<div className='grid gap-3 sm:grid-cols-2'>
				<Side go items={KEEPS} />
				<Side go={false} items={WAITS} />
			</div>
			<div className='mt-3 flex items-start gap-3 rounded-xl bg-[color-mix(in_srgb,var(--accent)_8%,var(--paper))] px-5 py-4'>
				<ScalesIcon size={20} weight='duotone' aria-hidden='true' className='mt-px shrink-0 text-[var(--accent)]' />
				<div className={BODY}>
					<strong className='text-[var(--ink)]'>A ceiling on everything kept:</strong> last year’s amount, or the Chief Minister’s new proposal if that is lower.
				</div>
			</div>
		</Fig>
	)
}

/* ---- Three ways the year can end ---- */

const MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']

const PATHS = [
	{ name: 'On time', note: 'The new budget from 1 January.', old: 0 },
	{ name: 'Passes in March', note: 'Re-enacted until March, then the new one.', old: 3 },
	{ name: 'Not for months', note: 'Re-enacted for as long as it takes.', old: 12 },
]

export function Paths() {
	return (
		<Fig kicker='Month by month' title='The later it passes, the longer the region runs on the narrower budget.' caption='March is only an example: a late budget can pass in any month. BAA 84, Section 33.'>
			<div className='grid gap-5'>
				<div aria-hidden='true' className='grid grid-cols-12 gap-[3px] sm:ml-[12rem]'>
					{MONTHS.map((m, i) => (
						<span key={i} className='text-center font-mono text-[0.625rem] font-semibold text-[var(--ink-3)]'>
							{m}
						</span>
					))}
				</div>
				{PATHS.map((p) => (
					<div key={p.name} className='grid gap-2 sm:grid-cols-[11rem_1fr] sm:items-center sm:gap-4'>
						<div>
							<div className={HEAD}>{p.name}</div>
							<div className='mt-0.5 text-[0.8125rem] leading-[1.45] text-[var(--ink-3)]'>{p.note}</div>
						</div>
						<div aria-hidden='true' className='grid h-8 grid-cols-12 gap-[3px]'>
							{MONTHS.map((_, i) => (
								<span key={i} className={`rounded-[4px] ${i < p.old ? OLD : NEW}`} />
							))}
						</div>
					</div>
				))}
			</div>
			<div className='mt-7 flex flex-wrap gap-x-6 gap-y-2 text-[0.8125rem] text-[var(--ink-2)]'>
				<span className='flex items-center gap-2'>
					<span aria-hidden='true' className={`inline-block h-3.5 w-6 rounded-[3px] ${NEW}`} />
					New budget: new projects too
				</span>
				<span className='flex items-center gap-2'>
					<span aria-hidden='true' className={`inline-block h-3.5 w-6 rounded-[3px] ${OLD}`} />
					Re-enacted: running programs only
				</span>
			</div>
		</Fig>
	)
}

/* ---- The March example, item by item ---- */

const QUARTER: { icon: Icon; head: string; go: boolean; text: string }[] = [
	{ icon: ChalkboardTeacherIcon, head: 'Salaries and pensions', go: true, text: 'A teacher’s or a nurse’s pay arrives as usual.' },
	{ icon: BriefcaseIcon, head: 'A program already running', go: true, text: 'At last year’s level at most. Say it spends ₱3 million by March.' },
	{ icon: PathIcon, head: 'A road already under contract', go: true, text: 'Not from the re-enacted budget: it cannot pay for capital outlays. If last year’s budget funded the contract, that money stays valid a second year, under the usual procurement and audit rules.' },
	{ icon: BuildingsIcon, head: 'A new school building', go: false, text: 'It can be bid out and the bids evaluated, but no Notice of Award is issued.' },
	{ icon: StudentIcon, head: 'A new scholarship', go: false, text: 'It cannot start. There is no money for it yet.' },
]

export function Quarter() {
	return (
		<Fig kicker='January to March' title='On the re-enacted budget, what runs and what waits.' caption='Example items and amounts. BAA 84, Sections 33 and 45; BAA 85, Section 58.'>
			<div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
				{QUARTER.map((q) => (
					<div key={q.head} className={`${CARD} flex flex-col gap-3`}>
						<div className='flex items-start justify-between gap-3'>
							<Tile icon={q.icon} />
							<Status go={q.go} />
						</div>
						<div className={HEAD}>{q.head}</div>
						<div className={BODY}>{q.text}</div>
					</div>
				))}
				<div className='flex flex-col gap-3 rounded-xl bg-[var(--accent-fill)] p-5 text-white'>
					<Tile icon={CalendarCheckIcon} solid />
					<div className='text-[0.9375rem] font-bold leading-snug'>Then, in March, the new budget passes</div>
					<div className='text-[0.875rem] leading-[1.6] text-white/85'>It takes over for the rest of the year. The scholarship can start and the school can be awarded.</div>
				</div>
			</div>
		</Fig>
	)
}

/* ---- The March example: what January to March counts as ---- */

const SUM = [
	{ amount: '₱15M', what: 'The program’s new budget' },
	{ sign: '−', amount: '₱3M', what: 'Spent January to March' },
	{ sign: '=', amount: '₱12M', what: 'Left for April to December', total: true },
]

export function March() {
	return (
		<Fig
			kicker='The money spent January to March'
			title='It counts as part of the new budget, not on top of it.'
			caption='Example amounts, assuming the ₱3 million was spent on that same item within the re-enacted budget’s rules. Releases that follow those rules are “charged against” the new budget once it passes. BAA 84, Sections 33 and 34.'
		>
			<div className='grid items-stretch gap-3 sm:grid-cols-[1fr_auto_1fr_auto_1fr]'>
				{SUM.map((s) => (
					<div key={s.what} className='contents'>
						{s.sign ? (
							<span aria-hidden='true' className='hidden self-center font-[family-name:var(--font-display)] text-[1.75rem] font-bold text-[var(--ink-mute)] sm:block'>
								{s.sign}
							</span>
						) : null}
						<div className={`rounded-xl p-5 ${s.total ? 'bg-[var(--accent-fill)] text-white' : 'bg-[var(--paper)]'}`}>
							<div className={`num font-[family-name:var(--font-display)] text-[2.25rem] font-extrabold leading-none tracking-[-0.03em] ${s.total ? '' : 'text-[var(--ink)]'}`}>
								<span className='sr-only'>{s.sign === '−' ? 'minus ' : s.sign === '=' ? 'equals ' : ''}</span>
								{s.amount}
							</div>
							<div className={`mt-2 text-[0.8125rem] leading-snug ${s.total ? 'text-white/85' : 'text-[var(--ink-2)]'}`}>{s.what}</div>
						</div>
					</div>
				))}
			</div>
			<div aria-hidden='true' className='mt-6 flex h-3 gap-[3px]'>
				<span className={`flex-[3] rounded-l-full ${OLD}`} />
				<span className={`flex-[12] rounded-r-full ${NEW}`} />
			</div>
			<div aria-hidden='true' className='mt-2 flex justify-between gap-4 text-[0.75rem] text-[var(--ink-3)]'>
				<span>Jan to Mar</span>
				<span>Apr to Dec</span>
			</div>
			<div className='mt-5 flex items-center gap-2 text-[0.8125rem] text-[var(--ink-2)]'>
				<XIcon size={14} weight='bold' aria-hidden='true' className='shrink-0 text-[var(--accent)]' />
				Not ₱15 million on top of the ₱3 million. Nothing is undone or paid back.
			</div>
		</Fig>
	)
}

/* ---- Quick questions ---- */

const FAQ = [
	['Can a ministry spend its bigger new amount in January?', 'No. Until the new budget passes, it spends at last year’s level at most. Had ₱10 million and asked for ₱14 million? The extra ₱4 million waits.'],
	['What if the new proposal is lower than last year?', 'Then the lower amount is the limit. ₱10 million last year and ₱8 million proposed means ₱8 million at most.'],
	['A bid was evaluated in December. When is it awarded?', 'Once the new budget takes effect. Under a re-enacted budget, no Notice of Award is issued: the time for awarding contracts is suspended from 1 January.'],
	['Will salaries be delayed?', 'The law keeps salaries and benefits in the re-enacted budget, so pay is provided for. Releases still follow the finance ministry’s guidelines and the cash on hand.'],
	['Will my municipality still get its share?', 'Yes. The shares the law gives local governments are among the items kept.'],
	['What about a project finished last year?', 'Its money is not repeated. Completed projects drop out of the re-enacted budget.'],
]

export function Faq() {
	return (
		<Fig caption='BAA 84, Sections 33 and 45. Amounts are examples.'>
			<div className='grid gap-2'>
				{FAQ.map(([q, a]) => (
					<details key={q} className='group rounded-xl bg-[var(--paper)]'>
						<summary className='flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-[0.9375rem] font-semibold text-[var(--ink)] [&::-webkit-details-marker]:hidden'>
							{q}
							<CaretDownIcon size={16} weight='bold' aria-hidden='true' className='shrink-0 text-[var(--ink-mute)] transition group-open:rotate-180' />
						</summary>
						<div className={`px-5 pb-5 ${BODY}`}>{a}</div>
					</details>
				))}
			</div>
		</Fig>
	)
}

/* ---- How long Parliament can take: each step at its limit, from 30 September ---- */

const DEADLINE = 92 // 31 December, in days after 30 September
const SPAN = 100
const STEPS = [
	{ name: 'First reading', limit: 'within 5 days', by: '5 Oct', from: 0, to: 5 },
	{ name: 'Committee report', limit: 'within 60 days', by: '4 Dec', from: 5, to: 65 },
	{ name: 'Debate closes', limit: 'within 30 days', by: '3 Jan', from: 65, to: 95 },
	{ name: 'Third reading', limit: '3 days later', by: '6 Jan', from: 95, to: 98 },
]
const TICKS = [
	{ d: 1, m: 'Oct' },
	{ d: 32, m: 'Nov' },
	{ d: 62, m: 'Dec' },
	{ d: 93, m: 'Jan' },
]
const pct = (d: number) => `${(d / SPAN) * 100}%`

export function Steps() {
	return (
		<Fig
			kicker='Parliament’s time limits'
			title='At every limit, a budget proposed on 30 September passes in early January.'
			caption='Each step at its longest. A bill can move faster, and one certified as urgent can have its third reading the same day as the second. Past 31 December, the re-enacted budget applies (hatched). BAA 84, Sections 26 and 33.'
		>
			<div className='grid gap-3'>
				<div aria-hidden='true' className='relative h-5 sm:ml-[12rem]'>
					{TICKS.map((t) => (
						<span key={t.m} className='absolute font-mono text-[0.625rem] font-semibold uppercase text-[var(--ink-3)]' style={{ left: pct(t.d) }}>
							{t.m}
						</span>
					))}
				</div>
				{STEPS.map((s) => (
					<div key={s.name} className='grid gap-1.5 sm:grid-cols-[11rem_1fr] sm:items-center sm:gap-4'>
						<div>
							<div className={HEAD}>{s.name}</div>
							<div className='text-[0.8125rem] text-[var(--ink-3)]'>
								{s.limit} · by {s.by}
							</div>
						</div>
						<div aria-hidden='true' className='relative h-6 rounded-full bg-[var(--paper)]'>
							{s.from < DEADLINE ? (
								<span className={`absolute inset-y-0 rounded-full ${NEW}`} style={{ left: pct(s.from), width: `max(6px, ${pct(Math.min(s.to, DEADLINE) - s.from)})` }} />
							) : null}
							{s.to > DEADLINE ? (
								<span className={`absolute inset-y-0 rounded-full ${OLD}`} style={{ left: pct(Math.max(s.from, DEADLINE)), width: `max(6px, ${pct(s.to - Math.max(s.from, DEADLINE))})` }} />
							) : null}
							<span className='absolute -inset-y-1.5 w-0 border-l-2 border-dashed border-[var(--ink)]' style={{ left: pct(DEADLINE) }} />
						</div>
					</div>
				))}
				<div aria-hidden='true' className='relative h-5 sm:ml-[12rem]'>
					<span className='absolute -translate-x-1/2 whitespace-nowrap text-[0.6875rem] font-bold text-[var(--ink)]' style={{ left: pct(DEADLINE) }}>
						31 Dec
					</span>
				</div>
			</div>
		</Fig>
	)
}

/* ---- Local governments ---- */

const LOCAL: { icon: Icon; text: string }[] = [
	{ icon: WalletIcon, text: 'Salaries of existing positions' },
	{ icon: ScalesIcon, text: 'Obligations required by law or contract' },
	{ icon: ReceiptIcon, text: 'Essential operating expenses' },
]

export function Local() {
	return (
		<Fig
			kicker='Provinces, cities and municipalities'
			title='Local budgets have their own rule.'
			caption={
				<>
					The Bangsamoro Local Governance Code, <a href='https://legislation.betterbarmm.com/acts/49'>BAA 49</a>, Section 347. Each LGU’s dates are on{' '}
					<a href='https://lgu.betterbarmm.com/local-budgets'>Local budgets</a>.
				</>
			}
		>
			<div className='grid items-start gap-5 sm:grid-cols-[10rem_1fr]'>
				<div className={`${CARD} text-center`}>
					<div className='font-[family-name:var(--font-display)] text-[3.25rem] font-extrabold leading-none tracking-[-0.04em] text-[var(--accent)]'>90</div>
					<div className='mt-2 text-[0.8125rem] font-semibold leading-snug text-[var(--ink-2)]'>days into the year</div>
				</div>
				<div>
					<div className='text-[0.9375rem] leading-[1.65] text-[var(--ink-2)]'>
						A council that misses 31 December keeps sitting, with no extra pay and no other business, until it passes a budget. After 90 days, last year’s ordinance is deemed reenacted, but only for the items below. The 90 days are for local budgets only: the regional budget is re-enacted at once, on 1 January.
					</div>
					<ul className='!mt-4 grid gap-2 sm:grid-cols-3'>
						{LOCAL.map((l) => (
							<li key={l.text} className={`${CARD} flex items-start gap-2.5 !p-4`}>
								<l.icon size={18} weight='duotone' aria-hidden='true' className='mt-px shrink-0 text-[var(--accent)]' />
								<span className='text-[0.8125rem] leading-[1.5] text-[var(--ink-2)]'>{l.text}</span>
							</li>
						))}
					</ul>
				</div>
			</div>
		</Fig>
	)
}

/* ---- What to watch ---- */

const WATCH: { icon: Icon; text: string }[] = [
	{ icon: FileTextIcon, text: 'Whether the proposed budget is in Parliament and published. The re-enacted budget’s limits are read against it.' },
	{ icon: CalendarXIcon, text: 'How many session days Parliament has left in the year.' },
	{ icon: ReceiptIcon, text: 'If the year ends without a budget, the finance ministry’s guidelines on what each office may spend.' },
]

export function Watch() {
	return (
		<Fig>
			<div className='grid gap-3 sm:grid-cols-3'>
				{WATCH.map((w) => (
					<div key={w.text} className={`${CARD} flex flex-col gap-3`}>
						<Tile icon={w.icon} />
						<div className={BODY}>{w.text}</div>
					</div>
				))}
			</div>
		</Fig>
	)
}

export const NO_BUDGET_FIGURES = {
	glance: <Glance />,
	terms: <Terms />,
	year: <Year />,
	law: <Law />,
	covered: <Covered />,
	paths: <Paths />,
	quarter: <Quarter />,
	march: <March />,
	faq: <Faq />,
	steps: <Steps />,
	local: <Local />,
	watch: <Watch />,
}
