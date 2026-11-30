import { ArrowUpRightIcon } from '@phosphor-icons/react/ssr'
import type { Metadata } from 'next'
import { Masthead } from '../_components/parts'
import { bdr2024, fmt, indicators, linkOf, per, plan, type PlanIndicator } from '../_lib/plan'

export const metadata: Metadata = {
	title: 'Against the plan',
	description: 'The 2nd Bangsamoro Development Plan’s targets for mothers’ and children’s deaths, immunisation, stunting, safe water and sanitation, each beside the latest published figure.',
}

const READING = {
	past: { label: 'Past the target', className: 'bg-[var(--ink)] text-[var(--paper)]' },
	short: { label: 'Short of the target', className: 'border border-[var(--accent)] text-[var(--accent)]' },
	none: { label: 'No target published', className: 'border border-[var(--rule)] text-[var(--ink-3)]' },
	'not-compared': { label: 'Not comparable', className: 'border border-[var(--rule)] text-[var(--ink-3)]' },
} as const

function Card({ i }: { i: PlanIndicator }) {
	const r = READING[i.reading]
	const src = linkOf(i.latest?.source) ?? linkOf(i.target?.source)
	return (
		<article className='flex h-full flex-col border border-[var(--rule)] bg-[var(--paper)] p-6'>
			<div className='flex items-start justify-between gap-4'>
				<h3 className='text-[1.0625rem] font-extrabold leading-snug tracking-[-0.01em] text-[var(--ink)]'>{i.name}</h3>
				<span className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[0.71875rem] font-semibold ${r.className}`}>{r.label}</span>
			</div>
			{i.explain ? <p className='mt-2 text-[0.84375rem] leading-6 text-[var(--ink-2)]'>{i.explain}</p> : null}
			<dl className='mt-5 grid grid-cols-3 gap-4 border-t border-[var(--rule)] pt-4'>
				<div>
					<dt className='text-[0.71875rem] text-[var(--ink-3)]'>Latest{i.latest ? `, ${i.latest.year}` : ''}</dt>
					<dd className='num mt-1 font-[family-name:var(--font-display)] text-[1.75rem] font-black leading-none tracking-[-0.03em] text-[var(--ink)]'>{i.latest ? fmt(i, i.latest.value) : '–'}</dd>
				</div>
				<div>
					<dt className='text-[0.71875rem] text-[var(--ink-3)]'>Target{i.against ? `, ${i.against.year}` : ''}</dt>
					<dd className='num mt-1 font-[family-name:var(--font-display)] text-[1.75rem] font-black leading-none tracking-[-0.03em] text-[var(--ink-2)]'>
						{i.against ? (i.against.text ?? fmt(i, i.direction === 'up' ? i.against.low : i.against.high)) : '–'}
					</dd>
				</div>
				<div>
					<dt className='text-[0.71875rem] text-[var(--ink-3)]'>Start{i.baseline ? `, ${i.baseline.year}` : ''}</dt>
					<dd className='num mt-1 font-[family-name:var(--font-display)] text-[1.75rem] font-black leading-none tracking-[-0.03em] text-[var(--ink-3)]'>{i.baseline ? fmt(i, i.baseline.value) : '–'}</dd>
				</div>
			</dl>
			{per(i) ? <p className='mt-2 text-[0.75rem] text-[var(--ink-3)]'>{per(i)}</p> : null}
			{i.reading === 'not-compared' ? <p className='mt-4 text-[0.78125rem] leading-6 text-[var(--ink-3)]'>The target and the figure measure different things, so the 2 are not compared.</p> : null}
			{i.latest?.note ? <p className='mt-4 text-[0.78125rem] leading-6 text-[var(--ink-3)]'>{i.latest.note}</p> : null}
			{src ? (
				<a href={src} target='_blank' rel='noreferrer' className='rule-link mt-auto inline-flex items-center gap-1 self-start pt-4 text-[0.78125rem]'>
					Source
					<ArrowUpRightIcon size={12} weight='bold' aria-hidden='true' />
				</a>
			) : null}
		</article>
	)
}

export default function PlanPage() {
	const short = indicators.filter((i) => i.reading === 'short').length
	const health = indicators.filter((i) => i.area === 'Health')
	const water = indicators.filter((i) => i.area !== 'Health')
	return (
		<>
			<Masthead
				kicker='Health · Bangsamoro'
				name='Against the plan'
				note={`The targets the 2nd Bangsamoro Development Plan sets for health, water and sanitation, each beside the latest figure published for it. ${short} of ${indicators.filter((i) => i.reading === 'past' || i.reading === 'short').length} read against their target are still short of it.`}
			/>
			<section className='bb-container bb-section'>
				<h2 className='text-[1.75rem] font-extrabold leading-tight tracking-[-0.03em] text-[var(--ink)]'>Mothers and children</h2>
				<div className='mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3'>
					{health.map((i) => (
						<Card key={i.id} i={i} />
					))}
				</div>
				<h2 className='mt-16 text-[1.75rem] font-extrabold leading-tight tracking-[-0.03em] text-[var(--ink)]'>Water and sanitation</h2>
				<div className='mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3'>
					{water.map((i) => (
						<Card key={i.id} i={i} />
					))}
				</div>
				<p className='mt-12 text-[0.8125rem] leading-6 text-[var(--ink-3)]'>
					The plan publishes end-of-plan targets only for the economy, jobs and poverty. Its yearly health targets sit in a results matrix
					BPDA has not released; the Bangsamoro Development Report 2024 reprints them in its Table 16, for 2023 to 2025. Each figure is read against
					the target for its own year where the report gives one, else the last year&rsquo;s. A figure that measures something other than
					its target is marked &ldquo;Not comparable&rdquo; and not read. &ldquo;Past the target&rdquo; reads only the direction the plan
					wants: lower for deaths and stunting, higher for immunisation, water and sanitation. From{' '}
					<a href={plan.url} className='rule-link'>
						{plan.title}
					</a>
					, its{' '}
					<a href={plan.midterm_update.url} className='rule-link'>
						midterm update
					</a>
					{bdr2024 ? (
						<>
							{' '}
							and the{' '}
							<a href={bdr2024.url} className='rule-link'>
								{bdr2024.title}, Table 16
							</a>
						</>
					) : null}
					, as gathered for{' '}
					<a href='https://betterbarmm.com/development-plan' className='rule-link'>
						the plan scorecard
					</a>
					.
				</p>
			</section>
		</>
	)
}
