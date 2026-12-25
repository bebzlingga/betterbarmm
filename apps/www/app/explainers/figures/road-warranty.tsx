import {
	AmbulanceIcon,
	ArrowDownIcon,
	ArrowRightIcon,
	BinocularsIcon,
	BusIcon,
	CalendarCheckIcon,
	CameraIcon,
	EnvelopeSimpleIcon,
	GrainsIcon,
	HardHatIcon,
	MagnifyingGlassIcon,
	MotorcycleIcon,
	PencilRulerIcon,
	ShovelIcon,
	SignpostIcon,
	StorefrontIcon,
	StudentIcon,
	TruckIcon,
	WarningCircleIcon,
} from '@phosphor-icons/react/ssr'
import Image from 'next/image'
import type { ReactNode } from 'react'

/* ============================================================
   Graphics for "When a new road falls apart, an entire community pays"

   Counts are from datasets/public-works/mpw.json (E-BARMM, read
   5 December 2026): projects whose kind is Road, by fund year, one
   test entry left out. Budget amounts are the projects the seven Acts name
   (datasets/budget), sorted by the first kind their title gives, as the
   Public Works workspace sorts them. One hue and a neutral throughout, with
   each amount written out, so nothing rests on colour alone.
   ============================================================ */

const FIG = 'bb-graphic my-12 rounded-[1.25rem] bg-[var(--paper-2)] p-5 leading-[1.6] sm:p-8'
const KICKER = 'text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-[var(--brass)]'
const TITLE = 'mt-2 max-w-[36rem] font-[family-name:var(--font-display)] text-[1.25rem] font-extrabold leading-[1.25] tracking-[-0.02em] text-[var(--ink)]'
const HATCH = 'border border-dashed border-[var(--accent)] bg-[repeating-linear-gradient(135deg,var(--accent)_0_1.5px,transparent_1.5px_6px)] opacity-70'

function Fig({ kicker, title, caption, children }: { kicker: string; title: string; caption: ReactNode; children: ReactNode }) {
	return (
		<figure className={FIG}>
			<div className={KICKER}>{kicker}</div>
			<div className={TITLE}>{title}</div>
			<div className='mt-7'>{children}</div>
			<figcaption className='mt-6 text-[0.78125rem] leading-[1.6] text-[var(--ink-3)]'>{caption}</figcaption>
		</figure>
	)
}

const CARD = 'rounded-xl bg-[var(--paper)] p-5'
const HEAD = 'text-[1rem] font-bold leading-snug text-[var(--ink)]'
const BODY = 'text-[0.9375rem] leading-[1.6] text-[var(--ink-2)]'
const LINK = 'font-semibold text-[var(--ink)] underline decoration-[var(--brass)] underline-offset-4'

function Tile({ icon: I }: { icon: typeof TruckIcon }) {
	return (
		<span aria-hidden='true' className='grid size-11 shrink-0 place-items-center rounded-full bg-[color-mix(in_srgb,var(--accent)_11%,var(--paper))] text-[var(--accent)]'>
			<I size={22} weight='duotone' />
		</span>
	)
}

/* ---- Who a broken road hurts ---- */

const PEOPLE = [
	{ icon: AmbulanceIcon, who: 'The mother in labor', what: 'Every pothole slows the ride to the hospital. Minutes she does not have.' },
	{ icon: GrainsIcon, who: 'The farmer', what: 'The buyer’s truck stops coming, or pays less. The harvest cannot wait.' },
	{ icon: StudentIcon, who: 'The student', what: 'When it rains, the way to school is mud. Some days, the class goes on without them.' },
	{ icon: MotorcycleIcon, who: 'The tricycle driver', what: 'Less money each day, more spent on repairs, and a real danger after dark.' },
	{ icon: BusIcon, who: 'The commuter', what: 'The fare goes up. The pay does not.' },
	{ icon: StorefrontIcon, who: 'The small business', what: 'Every delivery costs more, and fewer customers make the trip.' },
]

function People() {
	return (
		<Fig kicker='Who pays first' title='Long before anyone counts the cost, these people are already paying it.' caption='Examples of how a broken road can affect daily life, not accounts of particular people.'>
			<div className='grid gap-3 sm:grid-cols-2'>
				{PEOPLE.map((p) => (
					<div key={p.who} className={`flex gap-4 ${CARD}`}>
						<Tile icon={p.icon} />
						<div>
							<div className={HEAD}>{p.who}</div>
							<div className={`mt-1 ${BODY}`}>{p.what}</div>
						</div>
					</div>
				))}
			</div>
		</Fig>
	)
}

/* ---- One street, 2 roads: the ages come from BetterBARMM, which took the photo ---- */

const AGE = 'absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-4 py-1.5 text-[0.8125rem] font-bold shadow-[0_2px_10px_rgb(0_0_0/.35)] sm:text-[0.9375rem]'

function Worn() {
	return (
		<Fig
			kicker='One street, 2 roads'
			title='The older road has lasted about 10 years. The new one, less than a year old, is already down to its stones.'
			caption='Photo and ages of the roads: BetterBARMM. A photo alone cannot show why the new one wore out first; that takes an inspection. The van’s plate is blurred.'
		>
			<div className='relative'>
				<Image
					src='/explainers/what-a-failed-road-costs-barmm-worn-road.jpg'
					alt='A concrete street. The older stretch, farther away, is still smooth. The newer stretch, in front, has lost its surface, and round stones show through the concrete.'
					width={1800}
					height={1582}
					sizes='(min-width: 1000px) 836px, 100vw'
					className='h-auto w-full rounded-xl'
				/>
				<span className={`${AGE} top-[24%] bg-white text-[#1c1a17]`}>About 10 years old</span>
				<span className={`${AGE} top-[80%] bg-[var(--accent-fill)] text-white`}>Less than 1 year old</span>
			</div>
		</Fig>
	)
}

/* ---- What is under the road ---- */

const SOIL = 'color-mix(in srgb, var(--brass) 26%, var(--paper))'
const BASE = 'color-mix(in srgb, var(--brass) 62%, var(--paper))'
const WATER = 'color-mix(in srgb, #3b7ea1 75%, var(--paper))'

const BUILDS = [
	{
		name: 'Built to last',
		points: [['Concrete', 'as thick and strong as the plan says'], ['Base', 'packed hard, so it does not sink'], ['Water', 'drains away at the side']],
		art: (
			<>
				<path d='M0 104H262L276 150H302L316 104H320V190H0Z' fill={SOIL} />
				<rect x='0' y='76' width='262' height='46' fill={BASE} />
				<rect x='0' y='40' width='256' height='36' fill='var(--accent-fill)' />
				<path d='M270.3 130H308.5L302 150H276Z' fill={WATER} />
			</>
		),
	},
	{
		name: 'Built to fail',
		points: [['Concrete', 'too thin, or a weak mix'], ['Base', 'thin and loose, so it sinks'], ['Water', 'has nowhere to go but under the road']],
		art: (
			<>
				<path d='M0 54H320V190H0Z' fill={SOIL} />
				<path d='M0 54H262V72H214L166 98H154L106 72H0Z' fill={BASE} />
				<path d='M112 54H208L166 92H154Z' fill='var(--paper)' />
				<path d='M126 66H194L166 92H154Z' fill={WATER} />
				<path d='M92 78Q160 142 228 78L166 104H154Z' fill={WATER} opacity='.45' />
				<path d='M0 40H104L110 46L105 54H0Z M118 47L155 74L149 86L111 58Z M202 47L165 74L171 86L209 58Z M216 40H262V54H215L210 47Z' fill='var(--accent-fill)' />
			</>
		),
	},
]

function Layers() {
	return (
		<Fig kicker='Cut the road open' title='On opening day, these 2 roads look the same from above.' caption='A simplified drawing. Only a test of the concrete and the base can show whether a road follows its plan.'>
			<div className='grid gap-3 md:grid-cols-2'>
				{BUILDS.map((b) => (
					<div key={b.name} className={CARD}>
						<div className={HEAD}>{b.name}</div>
						<svg viewBox='0 34 320 136' aria-hidden='true' className='mt-3 w-full rounded-lg'>{b.art}</svg>
						<dl className='mt-4 space-y-1.5'>
							{b.points.map(([k, v]) => (
								<div key={k} className='grid grid-cols-[5.25rem_1fr] text-[0.9375rem] leading-[1.5]'>
									<dt className='font-bold text-[var(--ink)]'>{k}</dt>
									<dd className='text-[var(--ink-2)]'>{v}</dd>
								</div>
							))}
						</dl>
					</div>
				))}
			</div>
		</Fig>
	)
}

/* ---- How one bad road holds back the next ---- */

const CHAIN = ['The new road breaks', 'The repair takes the money for the next road', 'The next community keeps waiting', 'Traders, clinics and jobs stay away']

function Delay() {
	return (
		<Fig kicker='Development, delayed' title='One bad road holds back more than one community.' caption='What can happen when the public, not the contractor, pays for the repair.'>
			<ol className='grid gap-2 md:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] md:items-stretch'>
				{CHAIN.map((c, i) => (
					<li key={c} className='contents'>
						{i ? (
							<span aria-hidden='true' className='grid place-items-center text-[var(--accent)]'>
								<ArrowDownIcon size={20} weight='bold' className='md:hidden' />
								<ArrowRightIcon size={20} weight='bold' className='hidden md:block' />
							</span>
						) : null}
						<span className={`block rounded-xl p-5 ${i ? 'bg-[var(--paper)] text-[var(--ink)]' : 'bg-[var(--accent-fill)] text-white'}`}>
							<span className={`num block text-[0.8125rem] font-semibold ${i ? 'text-[var(--ink-3)]' : 'text-white/85'}`}>{i + 1}</span>
							<span className='mt-1 block text-[1rem] font-bold leading-snug'>{c}</span>
						</span>
					</li>
				))}
			</ol>
		</Fig>
	)
}

/* ---- Where families stand ---- */

function Families() {
	const bars = [
		{ title: 'Families living in poverty', note: 'BARMM', rows: [['2023', 26, '26%'], ['2025', 12.8, '12.8%']], max: 26, lead: 1 },
		{ title: 'What an average family earns in a year', note: '2025', rows: [['BARMM', 246050, '₱246,050'], ['Philippines', 411350, '₱411,350']], max: 411350, lead: 0 },
	] as const
	return (
		<Fig kicker='Better, but still behind' title='Poverty was cut in half in 2 years. Family income is still the lowest of all regions.' caption='Philippine Statistics Authority, as reported by the Bangsamoro Information Office on 3 September 2026. Without Sulu, which has left BARMM.'>
			<div className='grid gap-3 md:grid-cols-2'>
				{bars.map((b) => (
					<div key={b.title} className={CARD}>
						<div className={HEAD}>{b.title}</div>
						<div className='text-[0.8125rem] text-[var(--ink-3)]'>{b.note}</div>
						<div className='mt-4 space-y-3'>
							{b.rows.map(([label, v, show], i) => (
								<div key={label}>
									<div className='flex justify-between text-[0.875rem] text-[var(--ink-2)]'>
										<span>{label}</span>
										<b className='num text-[var(--ink)]'>{show}</b>
									</div>
									<div aria-hidden='true' className='mt-1 h-4'>
										<div className={`h-full rounded-r-[4px] ${i === b.lead ? 'bg-[var(--accent-fill)]' : 'bg-[var(--ink-mute)] opacity-45'}`} style={{ width: `${(v / b.max) * 100}%` }} />
									</div>
								</div>
							))}
						</div>
					</div>
				))}
			</div>
		</Fig>
	)
}

/* ---- Roads in each year's budget ---- */

/** [year, roads, every named infrastructure project], in ₱ billions. */
const BUDGET = [
	[2020, 2.68, 3.39],
	[2021, 11.21, 15.0],
	[2022, 11.31, 15.56],
	[2023, 10.65, 15.07],
	[2024, 12.24, 16.29],
	[2025, 6.62, 10.2],
	[2026, 2.94, 4.77],
] as const
const TOP = Math.max(...BUDGET.map(([, , all]) => all))

function Budget() {
	return (
		<Fig
			kicker='Projects named in the budget'
			title='Roads take the biggest share every year.'
			caption='2026 looks small because ₱17.5 billion for infrastructure sits in a separate fund that the budget does not list project by project.'
		>
			<div className='mb-5 flex flex-wrap gap-x-6 gap-y-2 text-[0.8125rem] text-[var(--ink-2)]'>
				<span className='flex items-center gap-2'><span aria-hidden='true' className='size-3.5 rounded-[3px] bg-[var(--accent-fill)]' /> Roads</span>
				<span className='flex items-center gap-2'><span aria-hidden='true' className='size-3.5 rounded-[3px] bg-[var(--ink-mute)] opacity-45' /> Other projects</span>
			</div>
			<div className='space-y-3.5'>
				{BUDGET.map(([year, roads, all]) => (
					<div key={year} className='grid grid-cols-[2.75rem_1fr] items-center gap-x-3 gap-y-1 sm:grid-cols-[2.75rem_1fr_13rem]'>
						<span className='num text-[0.875rem] font-bold text-[var(--ink)]'>{year}</span>
						<span aria-hidden='true' className='flex h-6 gap-[3px]'>
							<span className='rounded-[4px] bg-[var(--accent-fill)]' style={{ width: `${(roads / TOP) * 100}%` }} />
							<span className='rounded-[4px] bg-[var(--ink-mute)] opacity-45' style={{ width: `${((all - roads) / TOP) * 100}%` }} />
						</span>
						<span className='num col-start-2 text-[0.8125rem] text-[var(--ink-2)] sm:col-start-3'>
							<b className='text-[var(--ink)]'>₱{roads.toFixed(1)}B</b> roads, of ₱{all.toFixed(1)}B
						</span>
					</div>
				))}
			</div>
		</Fig>
	)
}

/* ---- 1. What the money figures leave out ---- */

function Note() {
	return (
		<aside className='bb-graphic my-10 flex gap-4 rounded-[1.25rem] border border-[var(--rule)] bg-[var(--paper)] p-5 sm:p-6'>
			<WarningCircleIcon size={26} weight='duotone' aria-hidden='true' className='mt-0.5 shrink-0 text-[var(--accent)]' />
			<div className='text-[0.875rem] italic leading-[1.7] text-[var(--ink-2)]'>
				<div className='font-bold text-[var(--ink)]'>These budget figures may be incomplete or need correction</div>
				<div className='mt-1.5'>
					Some records are not yet published. We counted only the projects named in each year&rsquo;s budget, and sorted them by their titles. That leaves
					out money not listed project by project, such as the ₱17.5 billion infrastructure fund in the 2026 budget, and roads built by DPWH or
					local governments. A budget is also what may be spent, not what was spent. Early years include Sulu, which has since left BARMM.
				</div>
				<div className='mt-1.5'>
					Have a document that corrects a figure?{' '}
					<a href='https://betterbarmm.com/contribute' className='font-semibold text-[var(--ink)] underline decoration-[var(--brass)] underline-offset-4'>
						Send it to us
					</a>{' '}
					and we will update this page.
				</div>
			</div>
		</aside>
	)
}

/* ---- 2. Road projects by the year they were funded ---- */

const YEARS = [
	[2020, 328, 69],
	[2021, 443, 169],
	[2022, 368, 265],
	[2023, 294, 287],
	[2024, 235, 436],
	[2025, 76, 271],
] as const
const MOST = Math.max(...YEARS.map(([, done, open]) => done + open))

function Years() {
	return (
		<Fig
			kicker='Road projects, 2020 to 2025'
			title='1,744 of 3,241 road projects are marked completed. 1,497 are not.'
			caption='By the year each project was funded, as E-BARMM listed them on 5 December 2026. The tracker may be behind the work on the ground.'
		>
			<div className='mb-5 flex flex-wrap gap-x-6 gap-y-2 text-[0.8125rem] text-[var(--ink-2)]'>
				<span className='flex items-center gap-2'><span aria-hidden='true' className='size-3.5 rounded-[3px] bg-[var(--accent-fill)]' /> Completed</span>
				<span className='flex items-center gap-2'><span aria-hidden='true' className={`size-3.5 rounded-[3px] ${HATCH}`} /> Not marked completed</span>
			</div>
			<div className='space-y-3.5'>
				{YEARS.map(([year, done, open]) => (
					<div key={year} className='grid grid-cols-[2.75rem_1fr] items-center gap-x-3 gap-y-1 sm:grid-cols-[2.75rem_1fr_11.5rem]'>
						<span className='num text-[0.875rem] font-bold text-[var(--ink)]'>{year}</span>
						<span aria-hidden='true' className='flex h-6 gap-[3px]'>
							<span className='rounded-[4px] bg-[var(--accent-fill)]' style={{ width: `${(done / MOST) * 100}%` }} />
							<span className={`rounded-[4px] ${HATCH}`} style={{ width: `${(open / MOST) * 100}%` }} />
						</span>
						<span className='num col-start-2 text-[0.8125rem] text-[var(--ink-2)] sm:col-start-3'>
							<b className='text-[var(--ink)]'>{done}</b> completed, <b className='text-[var(--ink)]'>{open}</b> not
						</span>
					</div>
				))}
			</div>
		</Fig>
	)
}

/* ---- 3. How long a road is covered ---- */

const STAGES = [
	{ when: 'While it is being built', who: 'The contractor answers for everything', what: 'Any damage to the work, except from disasters beyond its control.' },
	{ when: 'First year after completion', who: 'The contractor repairs defects for free', what: 'Within 90 days of being ordered to. The road gets its final acceptance after this.', now: true },
	{ when: '5 years after final acceptance', who: 'Whoever caused a structural defect pays', what: 'For concrete and asphalt roads. It can be the contractor, the designer or the supervisor.' },
]

function Warranty() {
	return (
		<Fig
			kicker='A concrete or asphalt road'
			title='A road that cracks at 10 months is still in its first year. The contractor can be ordered to fix it.'
			caption='Section 90.2 of the rules of Republic Act No. 12009, as of 30 March 2026. The contract and the date of final acceptance settle the exact dates. Qualifying steel and concrete bridges are covered for 15 years.'
		>
			<div className='grid gap-3 md:grid-cols-3'>
				{STAGES.map((s, i) => (
					<div key={s.when} className={`rounded-xl p-5 ${s.now ? 'bg-[var(--accent-fill)] text-white' : 'bg-[var(--paper)]'}`}>
						<div className={`text-[0.8125rem] font-semibold ${s.now ? 'text-white/85' : 'text-[var(--ink-3)]'}`}>
							<span className='num'>{i + 1}.</span> {s.when}
						</div>
						<div className={`mt-2 text-[1rem] font-bold leading-snug ${s.now ? '' : 'text-[var(--ink)]'}`}>{s.who}</div>
						<div className={`mt-2 text-[0.875rem] leading-[1.6] ${s.now ? 'text-white/90' : 'text-[var(--ink-2)]'}`}>{s.what}</div>
					</div>
				))}
			</div>
		</Fig>
	)
}

/* ---- Unfinished, substandard, ghost ---- */

const Road = ({ x = 0, w = 240 }: { x?: number; w?: number }) => <rect x={x} y='24' width={w} height='48' fill='var(--accent-fill)' />
const Dashes = ({ to }: { to: number }) => <path d={`M8 48H${to}`} stroke='#fff' strokeWidth='3' strokeDasharray='16 12' />
const EMPTY = { fill: 'none', stroke: 'var(--accent)', strokeWidth: 2, strokeDasharray: '7 6' }

const PROBLEMS = [
	{
		name: 'Unfinished',
		means: 'Work was funded or started, but is not complete.',
		ask: 'Why has construction stalled, and when will it be completed?',
		art: (
			<>
				<Road w={128} />
				<Dashes to={122} />
				<path d='M130 25H239V71H130' {...EMPTY} />
				<path d='M150 66L160 36L170 66Z' fill='var(--accent)' />
				<path d='M146 67H174' stroke='var(--accent)' strokeWidth='4' strokeLinecap='round' />
				<path d='M155.5 52H164.5' stroke='var(--paper)' strokeWidth='4' />
			</>
		),
	},
	{
		name: 'Substandard',
		means: 'It was finished, but falls short of the quality that was paid for.',
		ask: 'Were the required materials, thickness, strength and specifications followed?',
		art: (
			<>
				<Road />
				<Dashes to={234} />
				<path d='M98 23L108 36L99 46L113 57L105 73H132L126 60L138 50L124 38L132 23Z' fill='var(--paper)' />
				<path d='M99 46L80 40L66 50L46 44M113 57L88 62L76 58M138 50L160 56L176 46L198 52M160 56L168 66' fill='none' stroke='var(--paper)' strokeWidth='3' strokeLinejoin='round' strokeLinecap='round' />
			</>
		),
	},
	{
		name: 'Ghost',
		means: 'It was reported or paid for as built, but does not exist.',
		ask: 'Where is it, who accepted it, and who received payment?',
		art: (
			<>
				<rect x='1' y='25' width='238' height='46' {...EMPTY} />
				<text x='120' y='49' textAnchor='middle' dominantBaseline='central' fontSize='34' fontWeight='800' fontFamily='var(--font-display)' fill='var(--accent)'>?</text>
			</>
		),
	},
]

function Three() {
	return (
		<Fig kicker='What is wrong with the road?' title='Each problem needs its own question.' caption='Drawings, not photos of real roads.'>
			<div className='grid gap-3 md:grid-cols-3'>
				{PROBLEMS.map((p) => (
					<div key={p.name} className={CARD}>
						<svg viewBox='0 0 240 96' aria-hidden='true' className='w-full'>{p.art}</svg>
						<div className={`mt-3 ${HEAD}`}>{p.name}</div>
						<div className={`mt-1 ${BODY}`}>{p.means}</div>
						<div className='mt-4 border-t border-[var(--rule)] pt-3 text-[0.8125rem] font-semibold text-[var(--brass)]'>Ask</div>
						<div className='text-[0.9375rem] font-semibold leading-[1.5] text-[var(--ink)]'>{p.ask}</div>
					</div>
				))}
			</div>
		</Fig>
	)
}

/* ---- Who else can be liable ---- */

const LIABLE = [
	{ icon: HardHatIcon, who: 'The contractor', why: 'if it built the road badly, used poor materials or did not follow the plans' },
	{ icon: PencilRulerIcon, who: 'The designer or consultant', why: 'if the design or the supervision was poor' },
	{ icon: BinocularsIcon, who: 'Government engineers and managers', why: 'if they ignored known defects or allowed poor materials' },
	{ icon: ShovelIcon, who: 'Another company', why: 'if its digging or pipes damaged the road' },
	{ icon: TruckIcon, who: 'The users', why: 'if the road was misused, for example by trucks heavier than it was designed for' },
]

function Liable() {
	return (
		<Fig kicker='Who can be held liable' title='The cause decides who pays.' caption='Section 90.2.3 of the rules of Republic Act No. 12009. Disasters beyond anyone’s control are not covered.'>
			<div className='grid gap-3 sm:grid-cols-2'>
				{LIABLE.map((l, i) => (
					<div key={l.who} className={`flex gap-4 ${CARD} ${i === 0 ? 'sm:col-span-2' : ''}`}>
						<Tile icon={l.icon} />
						<div>
							<div className={HEAD}>{l.who}</div>
							<div className={`mt-1 ${BODY}`}>{l.why}</div>
						</div>
					</div>
				))}
			</div>
		</Fig>
	)
}

/* ---- The cost of a year of road ---- */

function Cost() {
	const roads = [
		{ name: 'It lasts 20 years', good: 20, each: '₱1 million' },
		{ name: 'It fails after 2 years', good: 2, each: '₱10 million' },
	]
	return (
		<Fig kicker='An example, with made-up numbers' title='The same ₱20 million road, at 10 times the cost for each year of use.' caption='Each block is 1 year. Repairs and upkeep are left out to keep the example simple.'>
			<div className='space-y-3'>
				{roads.map((r) => (
					<div key={r.name} className={`${CARD} sm:grid sm:grid-cols-[1fr_9.5rem] sm:items-center sm:gap-6`}>
						<div>
							<div className={HEAD}>{r.name}</div>
							<div aria-hidden='true' className='mt-3 grid grid-cols-10 gap-[3px] sm:grid-cols-[repeat(20,minmax(0,1fr))]'>
								{Array.from({ length: 20 }, (_, i) => (
									<span key={i} className={`h-7 rounded-[4px] ${i < r.good ? 'bg-[var(--accent-fill)]' : HATCH}`} />
								))}
							</div>
						</div>
						<div className='mt-4 sm:mt-0 sm:text-right'>
							<div className='num font-[family-name:var(--font-display)] text-[1.375rem] font-extrabold leading-tight tracking-[-0.02em] text-[var(--ink)]'>{r.each}</div>
							<div className='text-[0.8125rem] text-[var(--ink-3)]'>for each year of use</div>
						</div>
					</div>
				))}
			</div>
		</Fig>
	)
}

/* ---- How to check a road ---- */

const STEPS: { icon: typeof TruckIcon; name: string; how: ReactNode }[] = [
	{ icon: SignpostIcon, name: 'Find its name', how: 'Look for the project billboard. It may show the project, the contractor, the office in charge, the cost and the dates.' },
	{
		icon: MagnifyingGlassIcon,
		name: 'Look it up',
		how: (
			<>
				Search <a className={LINK} href='https://e-barmm.com/portal/projects'>E-BARMM</a> for regional projects, or our{' '}
				<a className={LINK} href='https://procurement.betterbarmm.com'>Procurement pages</a> for the contract. A national highway is usually under the Department
				of Public Works and Highways (DPWH), not BARMM.
			</>
		),
	},
	{
		icon: CalendarCheckIcon,
		name: 'Find the completion date',
		how: 'Less than 1 year ago? The contractor may still have to repair it for free. Less than 5 years? It may still be covered for structural defects.',
	},
	{ icon: CameraIcon, name: 'Take clear photos', how: 'Take dated photos from a safe place. Include something that shows where it is and how big the damage is.' },
	{
		icon: EnvelopeSimpleIcon,
		name: 'Write to the office that owns the road',
		how: (
			<>
				Find it in our <a className={LINK} href='https://betterbarmm.com/directory'>Directory</a>, and ask:
				<ul className='!mt-2 !list-disc space-y-1 !pl-5 font-semibold text-[var(--ink)]'>
					<li>When was this road completed and formally accepted?</li>
					<li>Is it still covered by its warranty?</li>
					<li>Has an inspection been conducted, and has a repair order been issued?</li>
					<li>Who will shoulder the cost of repairs?</li>
				</ul>
			</>
		),
	},
]

function Check() {
	return (
		<Fig kicker='5 steps' title='What anyone can do about a road that is breaking.' caption='If your municipality has a list of its roads, ask for a copy. If it has none, that is the first thing to ask for.'>
			<ol className='space-y-3'>
				{STEPS.map((s, i) => (
					<li key={s.name} className={`flex gap-4 ${CARD}`}>
						<Tile icon={s.icon} />
						<div className='min-w-0'>
							<div className={HEAD}><span className='num text-[var(--accent)]'>{i + 1}.</span> {s.name}</div>
							<div className={`mt-1 ${BODY}`}>{s.how}</div>
						</div>
					</li>
				))}
			</ol>
		</Fig>
	)
}

export const ROAD_WARRANTY_FIGURES = {
	people: <People />,
	layers: <Layers />,
	worn: <Worn />,
	delay: <Delay />,
	families: <Families />,
	budget: <Budget />,
	note: <Note />,
	years: <Years />,
	three: <Three />,
	warranty: <Warranty />,
	liable: <Liable />,
	cost: <Cost />,
	check: <Check />,
}
