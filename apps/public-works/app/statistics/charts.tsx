/* ============================================================
   The Statistics page's charts, drawn in HTML and SVG on the server: thin marks with rounded data ends on the
   baseline, a 2px gap between touching fills, recessive grid, a legend whenever there are two series, the
   figures written out beside or under each, and a tooltip on hover or focus (CSS, globals.css `.ch-tip`).
   ============================================================ */

export type Series = { name: string; color: string }

const nice = (max: number) => {
	const p = 10 ** Math.floor(Math.log10(Math.max(max, 1)))
	return ([1, 2, 2.5, 5, 10].map((m) => m * p).find((v) => v >= max) ?? 10 * p)
}

export function Legend({ series }: { series: Series[] }) {
	return (
		<ul className='flex flex-wrap gap-x-5 gap-y-1.5 text-[0.75rem] text-[var(--ink-2)]'>
			{series.map((s) => (
				<li key={s.name} className='flex items-center gap-2'>
					<span aria-hidden='true' className='size-2.5 rounded-full' style={{ background: s.color }} />
					{s.name}
				</li>
			))}
		</ul>
	)
}

/** Columns, stacked when there are several series (or side by side with `grouped`), one per label. */
export function Columns({
	data,
	series,
	fmt,
	grouped = false,
	height = 'h-56',
	label,
}: {
	data: { label: string; values: number[]; tip?: string }[]
	series: Series[]
	fmt: (n: number) => string
	grouped?: boolean
	height?: string
	label: string
}) {
	const top = nice(Math.max(...data.map((d) => (grouped ? Math.max(...d.values) : d.values.reduce((a, b) => a + b, 0))), 1))
	const ticks = [top, top / 2, 0]
	return (
		<figure className='m-0'>
			{series.length > 1 ? <Legend series={series} /> : null}
			<div className={`relative mt-4 ${height}`} role='img' aria-label={label}>
				{ticks.map((t) => (
					<div key={t} aria-hidden='true' className='absolute inset-x-0 border-t border-[var(--rule-soft)]' style={{ bottom: `${(t / top) * 100}%` }}>
						<span className='num absolute -top-2 left-0 bg-[var(--band-bg,var(--paper))] pr-1.5 text-[0.625rem] text-[var(--ink-3)]'>{t ? fmt(t) : ''}</span>
					</div>
				))}
				<div className='absolute inset-y-0 left-10 right-0 flex items-end gap-[3px] sm:gap-1.5'>
					{data.map((d) => (
						<div key={d.label} tabIndex={0} className='group relative flex h-full min-w-0 flex-1 items-end justify-center gap-[2px] outline-none'>
							<span className='ch-tip'>
								<strong className='font-semibold'>{d.label}</strong>
								{d.values.map((v, i) => (
									<span key={i} className='block'>
										{series.length > 1 ? `${series[i]!.name}: ` : ''}
										{fmt(v)}
									</span>
								))}
								{d.tip ? <span className='block opacity-75'>{d.tip}</span> : null}
							</span>
							{grouped ? (
								d.values.map((v, i) => (
									<span key={i} className='w-full max-w-5 rounded-t-[4px] transition-opacity group-hover:opacity-80' style={{ height: `${(v / top) * 100}%`, minHeight: v ? 2 : 0, background: series[i]!.color }} />
								))
							) : (
								<span className='relative flex h-full w-full max-w-10 flex-col-reverse justify-start gap-[2px]'>
									{/* a few columns carry their total over them, as direct labels; many rely on the tooltip */}
									{data.length <= 10 ? (
										<span className='num absolute inset-x-[-1rem] text-center text-[0.6875rem] font-semibold text-[var(--ink-2)]' style={{ bottom: `calc(${(d.values.reduce((a, b) => a + b, 0) / top) * 100}% + 4px)` }}>
											{fmt(d.values.reduce((a, b) => a + b, 0))}
										</span>
									) : null}
									{d.values.map((v, i) =>
										v ? <span key={i} className={`w-full transition-opacity group-hover:opacity-80 ${i === d.values.findLastIndex((x) => x > 0) ? 'rounded-t-[4px]' : ''}`} style={{ height: `${(v / top) * 100}%`, minHeight: 2, background: series[i]!.color }} /> : null,
									)}
								</span>
							)}
						</div>
					))}
				</div>
			</div>
			<div className='ml-10 mt-2 flex gap-[3px] sm:gap-1.5' aria-hidden='true'>
				{data.map((d, i) => (
					<span key={d.label} className='num min-w-0 flex-1 text-center text-[0.625rem] text-[var(--ink-3)] sm:text-[0.6875rem]'>
						{data.length > 12 && i % 2 && i !== data.length - 1 ? '' : d.label}
					</span>
				))}
			</div>
		</figure>
	)
}

/** A ring of shares with its legend as the figures: each slice's name, value and share. */
export function Donut({ slices, fmt, center, label }: { slices: { name: string; value: number; color: string; href?: string }[]; fmt: (n: number) => string; center: [string, string]; label: string }) {
	const total = slices.reduce((s, x) => s + x.value, 0) || 1
	const R = 42
	const C = 2 * Math.PI * R
	// where each slice starts on the ring
	const starts = slices.map((_, i) => slices.slice(0, i).reduce((a, x) => a + (x.value / total) * C, 0))
	return (
		<figure className='m-0 grid items-center gap-6 sm:grid-cols-[11rem_minmax(0,1fr)]'>
			<div className='relative mx-auto size-44'>
				<svg viewBox='0 0 100 100' className='size-full -rotate-90' role='img' aria-label={label}>
					{slices.map((s, i) => (
						<circle key={s.name} cx='50' cy='50' r={R} fill='none' stroke={s.color} strokeWidth='13' strokeDasharray={`${Math.max(0, (s.value / total) * C - 1.2)} ${C}`} strokeDashoffset={-starts[i]!} className='transition-opacity hover:opacity-80'>
							<title>{`${s.name}: ${fmt(s.value)}, ${Math.round((s.value / total) * 100)}%`}</title>
						</circle>
					))}
				</svg>
				<div className='pointer-events-none absolute inset-0 grid place-content-center text-center'>
					<span className='num font-[family-name:var(--font-display)] text-[1.375rem] font-black leading-none text-[var(--ink)]'>{center[0]}</span>
					<span className='mt-1 text-[0.6875rem] text-[var(--ink-3)]'>{center[1]}</span>
				</div>
			</div>
			<ul className='min-w-0 text-[0.8125rem]'>
				{slices.map((s) => (
					<li key={s.name} className='grid grid-cols-[0.625rem_minmax(0,1fr)_auto_3rem] items-center gap-x-2.5 border-b border-[var(--rule-soft)] py-2 last:border-b-0'>
						<span aria-hidden='true' className='size-2.5 rounded-full' style={{ background: s.color }} />
						<span className='truncate text-[var(--ink)]'>
							{s.href ? (
								<a href={s.href} className='rule-link'>
									{s.name}
								</a>
							) : (
								s.name
							)}
						</span>
						<span className='num text-right text-[var(--ink-2)]'>{fmt(s.value)}</span>
						<span className='num text-right font-semibold text-[var(--ink)]'>{Math.round((s.value / total) * 100)}%</span>
					</li>
				))}
			</ul>
		</figure>
	)
}

/** Horizontal bars, one series: a label, the bar, the figure written at its end. */
export function HBars({ rows, label }: { rows: { label: React.ReactNode; key: string; value: number; display: string; sub?: string }[]; label: string }) {
	const top = Math.max(...rows.map((r) => r.value), 1)
	return (
		<ul className='grid gap-3' aria-label={label}>
			{rows.map((r) => (
				<li key={r.key} className='grid grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)] items-center gap-x-4 text-[0.8125rem] sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)]'>
					<span className='truncate font-semibold text-[var(--ink)]'>{r.label}</span>
					<span className='flex min-w-0 items-center gap-2.5'>
						<span className='h-3 rounded-r-[4px] bg-[var(--accent-fill)]' style={{ width: `${Math.max(0.5, (r.value / top) * 78)}%` }} />
						<span className='num shrink-0 text-[var(--ink-2)]'>
							<strong className='font-semibold text-[var(--ink)]'>{r.display}</strong>
							{r.sub ? <span className='text-[var(--ink-3)]'> · {r.sub}</span> : null}
						</span>
					</span>
				</li>
			))}
		</ul>
	)
}

/** Each row split into its parts, to a full width: the share, not the size. */
export function Split({ rows, series, label }: { rows: { label: React.ReactNode; key: string; values: number[] }[]; series: Series[]; label: string }) {
	return (
		<figure className='m-0'>
			<Legend series={series} />
			<ul className='mt-4 grid gap-2.5' aria-label={label}>
				{rows.map((r) => {
					const t = r.values.reduce((a, b) => a + b, 0) || 1
					return (
						<li key={r.key} className='grid grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)] items-center gap-x-4 text-[0.8125rem] sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)]'>
							<span className='truncate font-semibold text-[var(--ink)]'>{r.label}</span>
							<span className='flex h-6 min-w-0 gap-[2px] overflow-hidden rounded-[4px]'>
								{r.values.map((v, i) =>
									v ? (
										<span key={i} title={`${series[i]!.name}: ${v.toLocaleString('en-PH')} (${Math.round((v / t) * 100)}%)`} className='num grid place-items-center overflow-hidden text-[0.6875rem] font-semibold text-white' style={{ width: `${(v / t) * 100}%`, background: series[i]!.color }}>
											{v / t > 0.12 ? `${Math.round((v / t) * 100)}%` : ''}
										</span>
									) : null,
								)}
							</span>
						</li>
					)
				})}
			</ul>
		</figure>
	)
}
