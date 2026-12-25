import { YearLink } from './year-link'

/* What every page under its opening block (year-hero.tsx) is laid out with: a section's heading, and a list drawn as
   bars. One place, so every page of the budget sets them alike. */

/** A section's heading: the title, what it holds under it (user decision), and anything handed in, such as the colour labels, centred at the right. */
export function SectionTitle({ title, lead, children, className = '' }: { title: string; lead?: string; children?: React.ReactNode; className?: string }) {
	return (
		<div className={`flex flex-col gap-x-10 gap-y-5 lg:flex-row lg:items-center lg:justify-between ${className}`}>
			<div className='min-w-0'>
				<h2 className='dv-title'>{title}</h2>
				{lead ? <p className='mt-3 max-w-3xl text-[0.9375rem] leading-[1.7] text-[var(--ink-3)]'>{lead}</p> : null}
			</div>
			{children}
		</div>
	)
}

export type BarRow = { key: string; name: string; href?: string; bar: React.ReactNode; note?: React.ReactNode; value: string; /** The exact amount, on hover. */ title?: string; right?: React.ReactNode }

/**
 * A list as bars on one card, as the national budget page lists its provinces: the name, the bar with a line under it,
 * the amount. `narrow`: the bar goes under the name at every width, for a list in half the page. `head`: the card's title.
 */
export function BarRows({ rows, head, narrow = false }: { rows: BarRow[]; head?: string; narrow?: boolean }) {
	return (
		<div className='overflow-hidden rounded-[var(--dv-r)] border border-[var(--rule)] bg-[var(--paper)]'>
			{head ? <h3 className='px-5 pt-6 pb-3 font-[family-name:var(--font-display)] text-[1.0625rem] font-bold text-[var(--ink)] sm:px-7'>{head}</h3> : null}
			<ul>
				{rows.map((r) => (
					<li key={r.key} className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-3 border-t border-[var(--rule-soft)] px-5 py-5 sm:px-7 ${head ? '' : 'first:border-t-0'} last:pb-7 ${narrow ? '' : 'lg:grid-cols-[15rem_minmax(0,1fr)_9rem]'}`}>
						<span className='font-[family-name:var(--font-display)] text-[1rem] font-bold leading-snug text-[var(--ink)]'>
							{r.href ? <YearLink href={r.href} className='hover:text-[var(--accent)]'>{r.name}</YearLink> : r.name}
						</span>
						<span className={`order-last col-span-2 min-w-0 ${narrow ? '' : 'lg:order-none lg:col-span-1'}`}>
							{r.bar}
							{r.note ? <span className='mt-2 block text-[0.8125rem] leading-snug text-[var(--ink-3)]'>{r.note}</span> : null}
						</span>
						<span className='text-right'>
							<span className='num block text-[1rem] font-black text-[var(--ink)]' title={r.title}>{r.value}</span>
							{r.right}
						</span>
					</li>
				))}
			</ul>
		</div>
	)
}
