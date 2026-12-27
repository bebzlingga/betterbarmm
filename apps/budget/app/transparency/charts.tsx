import { percent, peso, pesoShort } from '@betterbarmm/budget-data'
import { asOfDate, quarterOf, type Spending } from './seal'

/* ============================================================
   The figures in an office's Transparency Seal reports, drawn

   One hue throughout, the brand's accent: what was committed is
   the accent at a third, what was paid out is the accent solid,
   and paid sits inside committed because nothing is paid that was
   not first committed. Every bar prints its own figure, so none of
   them is read by colour or length alone, and each carries its
   figures in its accessible label. Server components: no
   JavaScript ships for any of them.
   ============================================================ */

const LIGHT = 'color-mix(in srgb, var(--accent) 32%, transparent)'
const TRACK = 'bg-[var(--paper-2)]'

/** The two tones, named once above the charts that use them. */
export function Legend() {
	return (
		<p className='flex flex-wrap gap-x-6 gap-y-2 font-mono text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-[var(--ink-3)]'>
			<span className='flex items-center gap-2'>
				<span aria-hidden='true' className='size-2.5 rounded-sm' style={{ background: LIGHT }} />
				Committed
			</span>
			<span className='flex items-center gap-2'>
				<span aria-hidden='true' className='size-2.5 rounded-sm bg-[var(--accent)]' />
				Paid out
			</span>
		</p>
	)
}

/**
 * One year's money from the Act to the cheque: what was appropriated, released, committed and paid, each as a bar
 * against what was appropriated.
 */
export function Flow({ report }: { report: Spending }) {
	const whole = report.appropriations || 1
	const steps = [
		{ label: 'Appropriated', note: 'What the Act gives, with any transfers in', amount: report.appropriations },
		{ label: 'Released', note: 'Allotments: what it may now commit', amount: report.allotments },
		{ label: 'Committed', note: 'Obligations: payroll, contracts, orders signed', amount: report.obligations },
		{ label: 'Paid out', note: 'Disbursements: money that has left the account', amount: report.disbursements },
	]
	return (
		<dl className='grid gap-y-5'>
			{steps.map((step, i) => (
				<div key={step.label} className='grid items-center gap-x-8 gap-y-2 sm:grid-cols-[12rem_minmax(0,1fr)_minmax(0,11rem)]'>
					<dt>
						<span className='block text-[0.9375rem] font-bold tracking-[-0.02em] text-[var(--ink)]'>{step.label}</span>
						<span className='mt-0.5 block text-[0.75rem] leading-snug text-[var(--ink-3)]'>{step.note}</span>
					</dt>
					<dd className={`h-4 overflow-hidden rounded-full ${TRACK}`} role='img' aria-label={`${step.label}: ${peso(step.amount)}, ${percent((step.amount / whole) * 100)} of what was appropriated`}>
						<span
							className='block h-full rounded-full'
							style={{ width: `${Math.max(0.8, (step.amount / whole) * 100)}%`, background: i < 2 ? 'var(--ink-3)' : i === 2 ? LIGHT : 'var(--accent)', opacity: i === 0 ? 0.35 : i === 1 ? 0.55 : 1 }}
						/>
					</dd>
					<dd className='text-right'>
						<span className='money block text-[0.9375rem] font-semibold text-[var(--ink)]'>{peso(step.amount)}</span>
						<span className='mt-0.5 block font-mono text-[0.6875rem] font-semibold text-[var(--ink-3)]'>{percent((step.amount / whole) * 100)} of the total</span>
					</dd>
				</div>
			))}
		</dl>
	)
}

/**
 * How fast each year's money went: a row to a fiscal year, a cell to a quarter, each holding how much of the year's
 * appropriation had been committed and paid by the end of that quarter. A quarter with no report is left blank and says so.
 */
export function Pace({ years }: { years: { fy: number; reports: Spending[] }[] }) {
	return (
		<div className='overflow-x-auto'>
			<table className='w-full min-w-[40rem] border-separate border-spacing-x-2 border-spacing-y-3 text-left'>
				<caption className='sr-only'>Share of each year’s appropriation committed and paid by the end of each quarter</caption>
				<thead>
					<tr>
						<th scope='col' className='w-24 font-mono text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]'>Year</th>
						{['By 31 March', 'By 30 June', 'By 30 September', 'By 31 December'].map((q) => (
							<th key={q} scope='col' className='font-mono text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-[var(--ink-3)]'>{q}</th>
						))}
					</tr>
				</thead>
				<tbody>
					{[...years].reverse().map(({ fy, reports }) => (
						<tr key={fy}>
							<th scope='row' className='money text-[0.9375rem] font-semibold text-[var(--ink)]'>FY {fy}</th>
							{['Q1', 'Q2', 'Q3', 'Q4'].map((q) => {
								const r = reports.find((one) => quarterOf(one.asOf) === q)
								if (!r) return <td key={q} className='rounded-[0.75rem] border border-dashed border-[color-mix(in_srgb,var(--accent)_25%,transparent)] px-3 py-3 text-[0.75rem] text-[var(--accent)]'>No readable report</td>
								const committed = (r.obligations / r.appropriations) * 100
								const paid = (r.disbursements / r.appropriations) * 100
								return (
									<td key={q} className='rounded-[0.75rem] border border-[var(--rule)] bg-[var(--paper)] px-3 py-3'>
										<a href={r.source} target='_blank' rel='noreferrer' className='block' title={`FY ${fy} to ${asOfDate(r.asOf)}: committed ${peso(r.obligations)}, paid ${peso(r.disbursements)} of ${peso(r.appropriations)}`}>
											<span className={`relative block h-2.5 overflow-hidden rounded-full ${TRACK}`} role='img' aria-label={`Committed ${percent(committed)}, paid ${percent(paid)}`}>
												<span className='absolute inset-y-0 left-0 rounded-full' style={{ width: `${committed}%`, background: LIGHT }} />
												<span className='absolute inset-y-0 left-0 rounded-full bg-[var(--accent)]' style={{ width: `${paid}%` }} />
											</span>
											<span className='mt-2 flex items-baseline justify-between gap-2 font-mono text-[0.6875rem] font-semibold'>
												<span className='text-[var(--ink-3)]'>{percent(committed, 0)}</span>
												<span className='text-[var(--ink)]'>{percent(paid, 0)} paid</span>
											</span>
										</a>
									</td>
								)
							})}
						</tr>
					))}
				</tbody>
			</table>
		</div>
	)
}

/** Money a year left unspent and carried into the next: how much, and how much of it has since been committed and paid. */
export function Carried({ rows }: { rows: Spending[] }) {
	const high = Math.max(...rows.map((r) => r.appropriations)) || 1
	return (
		<dl className='grid gap-y-4'>
			{[...rows].reverse().map((r) => (
				<div key={r.fy} className='grid items-center gap-x-8 gap-y-2 border-t border-[var(--rule)] pt-4 sm:grid-cols-[11rem_minmax(0,1fr)_minmax(0,15rem)]'>
					<dt className='money text-[0.9375rem] font-semibold text-[var(--ink)]'>
						FY {r.fy} <span className='text-[var(--ink-3)]'>into {Number(r.asOf.slice(0, 4))}</span>
					</dt>
					<dd className={`relative h-3 overflow-hidden rounded-full ${TRACK}`} style={{ width: `${Math.max(6, (r.appropriations / high) * 100)}%` }} role='img' aria-label={`FY ${r.fy}: ${peso(r.appropriations)} carried over; ${peso(r.obligations)} committed and ${peso(r.disbursements)} paid by ${asOfDate(r.asOf)}`}>
						<span className='absolute inset-y-0 left-0 rounded-full' style={{ width: `${(r.obligations / r.appropriations) * 100}%`, background: LIGHT }} />
						<span className='absolute inset-y-0 left-0 rounded-full bg-[var(--accent)]' style={{ width: `${(r.disbursements / r.appropriations) * 100}%` }} />
					</dd>
					<dd className='text-right'>
						<span className='money block text-[0.875rem] font-semibold text-[var(--ink)]'>{peso(r.appropriations)}</span>
						<span className='mt-0.5 block text-[0.75rem] leading-snug text-[var(--ink-3)]'>
							{percent((r.obligations / r.appropriations) * 100, 0)} committed by {asOfDate(r.asOf)}
						</span>
					</dd>
				</div>
			))}
		</dl>
	)
}

/** A ranked list of amounts as bars, each with its exact figure and its share of the whole. */
export function Bars({ rows, total, label }: { rows: { name: string; amount: number; note?: string }[]; total: number; label: string }) {
	const high = Math.max(...rows.map((r) => r.amount)) || 1
	return (
		<dl className='grid gap-y-3' aria-label={label}>
			{rows.map((r) => (
				<div key={r.name} className='grid items-center gap-x-6 gap-y-1.5 sm:grid-cols-[minmax(0,16rem)_minmax(0,1fr)_minmax(0,10rem)]'>
					<dt className='text-[0.875rem] font-semibold leading-snug text-[var(--ink)]'>
						{r.name}
						{r.note ? <span className='mt-0.5 block text-[0.75rem] font-normal text-[var(--ink-3)]'>{r.note}</span> : null}
					</dt>
					<dd className={`h-2.5 overflow-hidden rounded-full ${TRACK}`} role='img' aria-label={`${r.name}: ${peso(r.amount)}, ${percent((r.amount / total) * 100)}`}>
						<span className='block h-full rounded-full bg-[var(--accent)]' style={{ width: `${r.amount > 0 ? Math.max(0.6, (r.amount / high) * 100) : 0}%` }} />
					</dd>
					<dd className='text-right'>
						<span className='money text-[0.875rem] font-semibold text-[var(--ink)]' title={peso(r.amount)}>{pesoShort(r.amount)}</span>
						<span className='ml-2 font-mono text-[0.6875rem] font-semibold text-[var(--ink-3)]'>{r.amount / total < 0.001 ? '<0.1%' : percent((r.amount / total) * 100)}</span>
					</dd>
				</div>
			))}
		</dl>
	)
}
