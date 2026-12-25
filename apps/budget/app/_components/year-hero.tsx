import Link from 'next/link'
import { EXPENSE_CLASSES, percent, peso, pesoShort } from '@betterbarmm/budget-data'
import { FySelect } from './fy-select'
import { YearLink } from './year-link'

/* ============================================================
   A page's money, year by year

   Straight on the page, no card round it (user decision). The
   chosen year's total set large, then every year as a column
   across the full width: the chosen one in its parts' colours on
   a tint, the rest in grey until pointed at, so the colours are
   only ever one year's. Under them the parts as a row of figures,
   each under a line of its own colour, which is also the legend.
   The standard select, at the top right, and the columns both choose the
   year the whole page reads. Every page of
   the budget site opens on it (user decision: "use GAA or NTA as the
   reference"); one with no years to show takes the head and the row alone.
   ============================================================ */

export type HeroPart = { key: string; label: string; tone: string; /** The part's own page. */ href?: string }
export type HeroYear = {
	year: number
	amounts: { [part: string]: number }
	/** The year's printed total, where the parts miss it by a rounding. */
	total?: number
	/** Said under the year: "not signed". */
	flag?: string
	/** Where that year is read, when it is not the page's own path (an office the Acts renamed). */
	path?: string
}

/** The colours a page's parts take, in order; checked for colour-blind readers in both themes. */
export const TONES = ['var(--src-grant)', 'var(--src-sdf)', 'var(--src-tax)', 'var(--exp-co)', 'var(--exp-mooe)']

/** The 3 kinds of spending every Act is split into, in their own colours. */
export const CLASSES: HeroPart[] = EXPENSE_CLASSES.map((c) => ({ key: c.key, label: c.key === 'mooe' ? 'Operating expenses' : c.label, tone: c.tone }))

export const GREY = 'color-mix(in srgb, var(--ink) 26%, var(--paper))'
const BAR_H = 240

/** Up or down on an earlier amount. The sign is printed, so the colour is never the only thing saying it. */
export function Change({ now, before, note = '', className = '' }: { now: number; before: number | undefined; note?: string; className?: string }) {
	if (!before) return <span className={`text-[var(--ink-3)] ${className}`}>{now ? 'New' : '—'}</span>
	const pct = ((now - before) / before) * 100
	const flat = Math.abs(pct) < 0.05
	return (
		<span className={`num whitespace-nowrap font-black ${className}`} style={{ color: flat ? 'var(--ink-3)' : pct > 0 ? 'var(--step-up)' : 'var(--step-down)' }}>
			{flat ? 'No change' : `${pct > 0 ? '+' : '−'}${percent(Math.abs(pct), Math.abs(pct) < 10 ? 1 : 0)}`}
			{note}
		</span>
	)
}

/** The head of the opening block: what the figure is, the figure large, how it moved, and the year select (or anything else) at the right. */
export function HeroHead({ label, value, title, note, children }: { label: string; value: string; /** The exact amount, on hover. */ title?: string; note?: React.ReactNode; children?: React.ReactNode }) {
	return (
		<div className='flex flex-col gap-7 sm:flex-row sm:items-start sm:justify-between sm:gap-10'>
			<div className='min-w-0'>
				<p className='text-[0.875rem] leading-snug text-[var(--ink-3)] sm:text-[0.9375rem]'>{label}</p>
				<div className='mt-4 flex flex-wrap items-end gap-x-6 gap-y-3'>
					<p title={title} className='num font-[family-name:var(--font-display)] text-[clamp(2.5rem,5.5vw,4.25rem)] font-black leading-[0.9] tracking-[-0.045em] text-[var(--ink)]'>{value}</p>
					{note ? <p className='text-[0.9375rem] text-[var(--ink-3)]'>{note}</p> : null}
				</div>
			</div>
			{children}
		</div>
	)
}

export type RowFigure = { key: string; label: string; tone: string; value: string; title?: string; note?: string; right?: React.ReactNode; href?: string }

/** Figures in a row, each under a line of its own colour, the amounts level however long the names over them run. */
export function PartsRow({ items }: { items: RowFigure[] }) {
	return (
		<ul className={`mt-10 grid grid-cols-2 gap-x-5 gap-y-8 lg:gap-x-8 ${items.length >= 5 ? 'lg:grid-cols-5' : items.length === 4 ? 'lg:grid-cols-4' : items.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2'}`}>
			{items.map((p) => (
				<li key={p.key} className='flex flex-col border-t-[3px] pt-4 last:odd:col-span-2 lg:last:odd:col-span-1' style={{ borderColor: p.tone }}>
					<p className='flex items-baseline justify-between gap-3 text-[0.875rem] leading-snug text-[var(--ink-2)]'>
						{p.href ? <YearLink href={p.href} className='min-w-0 hover:text-[var(--accent)] hover:underline'>{p.label}</YearLink> : p.label}
						{p.right ? <span className='shrink-0 text-[0.8125rem]'>{p.right}</span> : null}
					</p>
					<p title={p.title} className='num mt-auto pt-3 font-[family-name:var(--font-display)] text-[clamp(1.375rem,2vw,1.75rem)] font-black leading-none tracking-[-0.03em] text-[var(--ink)]'>{p.value}</p>
					{p.note ? <p className='mt-2.5 text-[0.8125rem] leading-snug text-[var(--ink-3)]'>{p.note}</p> : null}
				</li>
			))}
		</ul>
	)
}

/** The small print under the block. */
export const HeroNote = ({ children }: { children: React.ReactNode }) => <div className='mt-10 text-[0.8125rem] leading-6 text-[var(--ink-3)]'>{children}</div>

export function YearHero({ path, fy, standard, years, parts, label, children }: {
	path: string
	fy: number
	/** The year a bare address opens on. */
	standard: number
	/** Oldest first. */
	years: HeroYear[]
	/** Bottom of the column up. */
	parts: HeroPart[]
	label: string
	children?: React.ReactNode
}) {
	const sum = (y: HeroYear) => y.total ?? parts.reduce((t, p) => t + (y.amounts[p.key] ?? 0), 0)
	const hrefOf = (y: HeroYear) => `${y.path ?? path}${y.year === standard ? '' : `?fy=${y.year}`}`
	const at = years.findIndex((y) => y.year === fy)
	const now = years[at]!
	const total = sum(now)
	const most = Math.max(...years.map(sum))
	const shown = parts.filter((p) => now.amounts[p.key])
	const last = at > 0 ? years[at - 1]! : undefined
	// A small office's columns are read in millions.
	const inMillions = most < 1e9
	const short = (n: number) => (inMillions ? (n / 1e6).toFixed(most < 1e8 ? 1 : 0) : (n / 1e9).toFixed(1))
	return (
		<div>
			<HeroHead label={`${label}${now.flag ? `, ${now.flag}` : ''}`} value={pesoShort(total)} title={peso(total)} note={last ? <><Change now={total} before={sum(last)} /> on FY {last.year}</> : null}>
				{years.length > 1 ? <FySelect className='max-sm:w-full' value={hrefOf(now)} options={[...years].reverse().map((y) => [hrefOf(y), `FY ${y.year}${y.flag ? `, ${y.flag}` : ''}`])} /> : null}
			</HeroHead>

			{years.length > 1 ? (
				<>
					<p className='mt-10 text-[0.8125rem] text-[var(--ink-3)]'>{inMillions ? 'Millions' : 'Billions'} of pesos each year. Pick a column to read that year.</p>
					<ul className='mt-4 flex'>
						{years.map((y, i) => {
							const on = y.year === fy
							const all = sum(y)
							return (
								<li key={y.year} className='min-w-0 flex-1'>
									<Link
										href={hrefOf(y)}
										scroll={false}
										aria-current={on ? 'true' : undefined}
										className={`group block h-full rounded-2xl transition-colors ${on ? 'bg-[var(--paper-2)]' : 'hover:bg-[var(--paper-2)]'}`}
									>
										<span className='sr-only'>FY {y.year}: {pesoShort(all)}{y.flag ? `, ${y.flag}` : ''}</span>
										<span aria-hidden='true' className='flex flex-col items-center justify-end gap-2.5 border-b border-[var(--rule)] px-1 sm:px-4' style={{ height: BAR_H + 52 }}>
											<span className={`num text-[0.75rem] font-black sm:text-[0.9375rem] ${on ? 'text-[var(--ink)]' : 'text-[var(--ink-3)]'}`}>{short(all)}</span>
											<span className='bar-rise flex w-full max-w-[6.5rem] shrink-0 flex-col-reverse gap-[2px] overflow-hidden rounded-t-md sm:rounded-t-lg' style={{ height: Math.round((all / most) * BAR_H), '--bar-index': i } as React.CSSProperties}>
												{parts.filter((p) => y.amounts[p.key]).map((p) => (
													<span
														key={p.key}
														title={`${p.label}, FY ${y.year}: ${pesoShort(y.amounts[p.key]!)}`}
														className={`min-h-px transition-colors duration-300 ${on ? 'bg-(--tone)' : 'bg-[color-mix(in_srgb,var(--ink)_13%,var(--paper))] group-hover:bg-(--tone) group-focus-visible:bg-(--tone)'}`}
														style={{ flexGrow: y.amounts[p.key], flexBasis: 0, '--tone': p.tone } as React.CSSProperties}
													/>
												))}
											</span>
										</span>
										<span aria-hidden='true' className='block px-0.5 pt-3 pb-4 text-center'>
											<span className={`num block text-[0.75rem] font-black sm:text-[0.875rem] ${on ? 'text-[var(--accent)]' : 'text-[var(--ink-2)]'}`}>{y.year}</span>
											{y.flag ? <span className='mt-0.5 block text-[0.625rem] leading-tight text-[var(--ink-3)] sm:text-[0.75rem]'>{y.flag}</span> : null}
										</span>
									</Link>
								</li>
							)
						})}
					</ul>
				</>
			) : null}

			{parts.length > 1 ? (
				<PartsRow
					items={shown.map((p) => ({
						...p,
						value: pesoShort(now.amounts[p.key]!),
						title: peso(now.amounts[p.key]!),
						note: `${percent((now.amounts[p.key]! / total) * 100, 0)} of the total`,
						right: last ? <><Change now={now.amounts[p.key]!} before={last.amounts[p.key]} /><span className='sr-only'> on FY {last.year}</span></> : null,
					}))}
				/>
			) : null}
			{children ? <HeroNote>{children}</HeroNote> : null}
		</div>
	)
}

/** What each colour of a `PartsBar` stands for. */
export function PartsLegend({ parts }: { parts: HeroPart[] }) {
	return (
		<ul className='flex shrink-0 flex-wrap gap-x-5 gap-y-2'>
			{parts.map((p) => (
				<li key={p.key} className='inline-flex items-center gap-2 text-[0.8125rem] text-[var(--ink-2)]'>
					<span aria-hidden='true' className='size-2.5 rounded-[3px]' style={{ background: p.tone }} />
					{p.label}
				</li>
			))}
		</ul>
	)
}

/** A row's parts as one bar in the hero's colours, its length the row's size against the longest (`of`). */
export function PartsBar({ parts, amounts, of }: { parts: HeroPart[]; amounts: Record<string, number>; of: number }) {
	const all = parts.reduce((t, p) => t + (amounts[p.key] ?? 0), 0)
	return (
		<span aria-hidden='true' className='block h-3 w-full overflow-hidden rounded-full bg-[var(--paper-3)]'>
			<span className='flex h-full gap-[2px] overflow-hidden rounded-full' style={{ width: `${Math.max(1, (all / of) * 100)}%` }}>
				{parts.filter((p) => amounts[p.key]).map((p) => (
					<span key={p.key} title={`${p.label}: ${pesoShort(amounts[p.key]!)}`} style={{ flexGrow: amounts[p.key], flexBasis: 0, background: p.tone }} />
				))}
			</span>
		</span>
	)
}
