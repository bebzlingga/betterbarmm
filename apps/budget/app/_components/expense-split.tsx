import type { Totals } from '@betterbarmm/budget-data'
import { EXPENSE_CLASSES, percent, peso } from '@betterbarmm/budget-data/format'
import { Money } from './money'

/* ---- The three expense classes ---------------------------------------- */

/**
 * The stacked bar every total on this site is split into, with its legend.
 *
 * Legend always, direct labels on every segment wide enough to hold one: the
 * three classes are told apart by their position and their printed share as
 * well as by color, so the bar still works for a reader who cannot separate
 * the blue from the orange, or who prints it.
 *
 * `layout='inline'` drops the legend to one line for a table cell or a row in
 * a list, where the full legend would be four lines of chrome around three
 * numbers.
 */
export function ExpenseSplit({
	totals,
	layout = 'block',
	label,
}: {
	totals: Totals
	layout?: 'block' | 'inline'
	label?: string
}) {
	const whole = totals.total || 1
	const parts = EXPENSE_CLASSES.map((one) => ({
		...one,
		amount: totals[one.key],
		share: (totals[one.key] / whole) * 100,
	})).filter((one) => one.amount > 0)

	if (parts.length === 0) return null


	/* The bar in both layouts (user decision, reverting the pie). A length is
	   easier to compare than an angle, and the bar carries its own labeling —
	   each class is a width as well as a color, so it still works for a reader
	   who cannot separate the blue from the olive, or who prints it. The two
	   layouts differ only in how much legend they hang under it. */
	return (
		<div>
			{label ? <p className='bb-label mb-3'>{label}</p> : null}

			<div
				/* Capped and centerd in the inline layout (user decision): in a list
				   row the bar had the whole middle column to run in, which made a
				   three-part split of one office read as a chart of the whole page.
				   22rem is the width the province tracks on the home page use. */
				className={`split-bar ${layout === 'inline' ? 'split-bar-sm mx-auto max-w-[22rem]' : ''}`}
				role='img'
				aria-label={`Split by expense class: ${parts
					.map((one) => `${one.label}, ${peso(one.amount)}, ${percent(one.share)}`)
					.join('; ')}`}
			>
				{parts.map((one) => (
					<div
						key={one.key}
						className='split-bar-seg'
						style={{ width: `${one.share}%`, background: one.tone }}
						title={`${one.label} — ${peso(one.amount)} (${percent(one.share)})`}
					/>
				))}
			</div>

			{layout === 'inline' ? (
				<p className='mt-2.5 flex flex-wrap justify-center gap-x-5 gap-y-1 font-mono text-[0.625rem] font-semibold uppercase tracking-[0.1em] text-[var(--ink-3)]'>
					{parts.map((one) => (
						<span key={one.key} className='flex items-center gap-1.5'>
							<span
								aria-hidden='true'
								className='size-2 shrink-0 rotate-45'
								style={{ background: one.tone }}
							/>
							{/* The share, then the class (user decision): the row already
							    prints this office's total one column to the right, so what the
							    legend is for is the proportions. The peso figure behind each
							    share is still in the segment's `title` and in the bar's own
							    `aria-label`, and in full on the office's page. */}
							<span className='money text-[var(--ink)]'>{percent(one.share)}</span>
							{one.short}
						</span>
					))}
				</p>
			) : (
				<dl
					/* A wide gutter between the three. Each column ends on a percentage
					   ranged hard right, so at 2rem that figure sat against the next
					   column's mark and the row read as six columns rather than three. */
					className='mt-5 grid gap-x-16 gap-y-5 sm:grid-cols-3'
				>
					{parts.map((one) => (
						<div key={one.key}>
							<dt className='flex items-center gap-2'>
								<span
									aria-hidden='true'
									className='size-2.5 shrink-0 rotate-45'
									style={{ background: one.tone }}
								/>
								<span className='text-[0.8125rem] font-semibold leading-tight text-[var(--ink)]'>
									{one.short}
								</span>
								<span className='money ml-auto text-[0.8125rem] font-semibold text-[var(--ink)]'>
									{percent(one.share)}
								</span>
							</dt>
							<dd className='mt-2'>
								<p className='money text-[0.9375rem] font-semibold tracking-[-0.02em] text-[var(--ink)]'>
									<Money amount={one.amount} />
								</p>
								<p className='mt-1.5 text-[0.78125rem] leading-6 text-[var(--ink-2)]'>{one.plain}</p>
							</dd>
						</div>
					))}
				</dl>
			)}
		</div>
	)
}
