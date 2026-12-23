import { CaretLeftIcon, CaretRightIcon, DownloadSimpleIcon, MagnifyingGlassIcon } from '@phosphor-icons/react/ssr'
import { Hero } from './hero'

/* The header every page here opens with, in the travel workspace's look (user decision): the crimson and its lattice,
   up under the clear bars (Hero). A page's year chart runs the full width under its words; the front page's
   stands beside them. */
export function Masthead({
	kicker,
	name,
	note,
	chart = false,
	stacked = false,
	children,
}: {
	kicker: string
	name: string
	note?: string
	/** The header carries a year chart among its children. */
	chart?: boolean
	/** A long name (a project's title): a step smaller, across the full width. */
	stacked?: boolean
	children?: React.ReactNode
}) {
	return (
		<Hero kicker={kicker} title={name} small={stacked && name.length > 40} wide={stacked} lede={note}>
			{children ? <div className={chart ? '[&>figure]:mt-10' : ''}>{children}</div> : null}
		</Hero>
	)
}

/** "2026-07-24" as "July 24, 2026". */
export const longDate = (iso: string) =>
	new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

export const peso = (n: number) =>
	n >= 1e9 ? `₱${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `₱${(n / 1e6).toFixed(1)}M` : `₱${Math.round(n).toLocaleString('en-PH')}`

/** A bar a year on the crimson header, the figure over it in billions or millions, as the caption says. */
export function YearBars({ bars, caption, note }: { bars: { year: number; value: number }[]; caption: string; note?: string }) {
	const top = Math.max(...bars.map((b) => b.value), 1)
	const [unit, word] = top >= 1e9 ? [1e9, 'billions'] : [1e6, 'millions']
	const cols = { gridTemplateColumns: `repeat(${bars.length}, minmax(0, 1fr))` }
	return (
		<figure className='m-0'>
			<div className='grid h-44 items-end gap-1 border-b border-white/35 sm:gap-2 lg:h-52' style={cols}>
				{bars.map(({ year, value }) => {
					const v = value / unit
					return (
						<div key={year} className='flex h-full flex-col items-center justify-end' title={`${year}: ₱${Math.round(value).toLocaleString('en-PH')}`}>
							<span className='num mb-1.5 whitespace-nowrap text-[0.6875rem] text-white/90'>
								<span className='sm:hidden'>{v ? v.toFixed(v < 9.95 ? 1 : 0) : 0}</span>
								<span className='hidden sm:inline'>{v ? v.toFixed(1) : 0}</span>
							</span>
							<div className='w-full max-w-14 rounded-t bg-[#f1c453]' style={{ height: `calc(${(value / top) * 100}% - 1.5rem)`, minHeight: '2px' }} />
						</div>
					)
				})}
			</div>
			<div className='grid gap-1 pt-2 sm:gap-2' style={cols}>
				{bars.map(({ year }) => (
					<span key={year} className='num text-center text-[0.6875rem] text-white/80'>
						<span className='sm:hidden'>’{String(year).slice(2)}</span>
						<span className='hidden sm:inline'>{year}</span>
					</span>
				))}
			</div>
			<figcaption className='mt-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-[0.75rem] text-white/80'>
				<span>
					{caption}, in ₱ {word}
				</span>
				{note ? <span>{note}</span> : null}
			</figcaption>
		</figure>
	)
}

/** A row of small bars, one a year, for under a figure. */
function Spark({ series, years }: { series: number[]; years: number[] }) {
	const top = Math.max(...series, 1)
	return (
		<div className='mb-4'>
			<div className='flex h-12 items-end gap-[3px] sm:gap-[5px]' aria-hidden='true'>
				{series.map((v, i) => (
					<span
						key={i}
						title={`${years[i]}: ${v.toLocaleString('en-PH', { maximumFractionDigits: 0 })}`}
						className={`flex-1 rounded-t-[3px] ${i === series.length - 1 ? 'opacity-45' : ''}`}
						style={{ height: `${Math.max((v / top) * 100, 3)}%`, background: 'var(--accent)' }}
					/>
				))}
			</div>
			<div className='mt-1 flex justify-between text-[0.65625rem] text-[var(--ink-3)]'>
				<span>{years[0]}</span>
				<span>{years.at(-1)}</span>
			</div>
		</div>
	)
}

export function Figures({
	title,
	note,
	items,
	years,
	plain = false,
}: {
	title: string
	note: string
	/** On the page's own paper rather than the warm wash. */
	plain?: boolean
	items: { value: string; label: string; series?: number[] }[]
	/** The years a figure's series runs over; the last is drawn lighter, as the year so far. */
	years?: number[]
}) {
	// The figures as rounded cards (user decision: the travel look), each its bars a year above the number.
	return (
		<section className={plain ? '' : 'tv-wash'}>
			<div className='bb-container bb-section'>
				<SectionHead title={title} note={note} />
				<dl className='mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4'>
					{items.map((item) => (
						<div key={item.label} className={`${CARD} flex flex-col p-4 sm:p-6`}>
							{item.series && years ? <Spark series={item.series} years={years} /> : null}
							<dd className='num font-[family-name:var(--font-display)] text-[clamp(1.375rem,3vw,2.35rem)] font-extrabold leading-none tracking-[-0.035em] text-[var(--ink)]'>
								{item.value}
							</dd>
							<dt className='mt-2 text-[0.8125rem] text-[var(--ink-3)]'>{item.label}</dt>
						</div>
					))}
				</dl>
			</div>
		</section>
	)
}

/** A section's head as travel's open: the title, its line under it, and anything for the right (a link to the rest). */
export function SectionHead({ title, note, children }: { title: string; note?: React.ReactNode; children?: React.ReactNode }) {
	return (
		<div className='flex flex-wrap items-end justify-between gap-x-10 gap-y-3'>
			<div className='min-w-0'>
				<h2 className='dv-title'>{title}</h2>
				{note ? <p className='dv-lede'>{note}</p> : null}
			</div>
			{children ? <div className='ml-auto'>{children}</div> : null}
		</div>
	)
}

/** The classes of a rounded card on the page's paper; `CARD_LINK` lifts on hover. */
export const CARD = 'rounded-[var(--dv-r)] border border-[var(--rule)] bg-[var(--paper)]'
/** The card a list of rows sits in: projects, contractors, programs. */
export const LIST_CARD = `${CARD} px-5 py-2 sm:px-8 sm:py-3`
export const CARD_LINK = `${CARD} transition duration-200 hover:-translate-y-0.5 hover:border-[color-mix(in_srgb,var(--ink)_30%,var(--rule))]`

/** A table on a rounded card: the card, its head row on a warm tint, a head cell, a body row. As procurement's notices. */
export const TABLE_CARD = `${CARD} overflow-x-auto`
export const TABLE_HEAD = 'border-b border-[var(--rule)] bg-[color-mix(in_srgb,var(--accent)_5%,var(--paper))]'
export const TH = 'py-4 pr-6 first:pl-6 last:pr-6 font-[family-name:var(--font-display)] text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-[var(--ink-3)]'
export const TR = 'border-b border-[var(--rule-soft)] align-middle transition-colors last:border-b-0 hover:bg-[var(--paper-2)]'
export const TD = 'py-4 pr-6 first:pl-6 last:pr-6'

/** The search field of a list filtered by its address, inside its form; drawn as the explorers' own, and never wider than 20rem (user decision). */
export function SearchBox({ value, placeholder }: { value?: string; placeholder: string }) {
	return (
		<label className='flex w-full sm:max-w-80 flex-col gap-[0.4rem]'>
			<span className='font-[family-name:var(--font-display)] text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-[var(--ink-3)]'>Search</span>
			<span className='relative'>
				<MagnifyingGlassIcon size={15} weight='bold' aria-hidden='true' className='pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--ink-3)]' />
				<input name='q' defaultValue={value} placeholder={placeholder} className='h-12 w-full rounded-full border border-[var(--rule)] bg-[var(--paper)] pl-10 pr-4 text-[0.875rem] text-[var(--ink)] outline-none placeholder:text-[var(--ink-3)] focus:border-[var(--ink)]' />
			</span>
		</label>
	)
}

/** The bar over a list: its tabs where it has them, what it counts, and the list as a file. */
export function ListBar({ tabs, csv, children }: { tabs?: React.ReactNode; csv: string; children: React.ReactNode }) {
	return (
		<div id='list' className='mb-5 flex scroll-mt-6 flex-wrap items-center justify-between gap-x-6 rounded-[var(--dv-r)] bg-[var(--paper-2)] px-5 text-[0.8125rem] text-[var(--ink-3)]'>
			{tabs}
			<div className={`flex flex-1 flex-wrap items-center justify-between gap-x-5 py-2.5 ${tabs ? 'sm:justify-end' : ''}`}>
				<p>{children}</p>
				<a href={csv} download className='inline-flex h-9 cursor-pointer items-center gap-1.5 font-semibold text-[var(--ink)] hover:text-[var(--accent)]'>
					<DownloadSimpleIcon size={16} weight='bold' aria-hidden='true' />
					Download CSV
				</a>
			</div>
		</div>
	)
}

/** The round pager under a list: back, "Page 2 of 40", on. A new page is read from its top, so it returns to the list's
 * bar (#list); left where it was, the shorter skeleton would bring the footer up under the reader. */
export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (page: number) => void }) {
	const ROUND = 'inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-[var(--rule)] text-[var(--ink)] transition hover:border-[var(--ink)] disabled:cursor-default disabled:opacity-40 disabled:hover:border-[var(--rule)]'
	const go = (to: number) => {
		onPage(to)
		document.getElementById('list')?.scrollIntoView()
	}
	return (
		<div className='mt-8 flex items-center justify-center gap-3 text-[0.8125rem] text-[var(--ink-3)]'>
			<button type='button' disabled={page <= 1} onClick={() => go(page - 1)} className={ROUND} aria-label='Previous page'>
				<CaretLeftIcon size={14} aria-hidden='true' />
			</button>
			<span className='num'>
				Page {page.toLocaleString('en-PH')} of {pages.toLocaleString('en-PH')}
			</span>
			<button type='button' disabled={page >= pages} onClick={() => go(page + 1)} className={ROUND} aria-label='Next page'>
				<CaretRightIcon size={14} aria-hidden='true' />
			</button>
		</div>
	)
}
