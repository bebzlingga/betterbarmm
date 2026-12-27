import { ArrowLeftIcon } from '@phosphor-icons/react/ssr'
import { budgetFor } from '@betterbarmm/budget-data'
import { YearLink } from './year-link'

/* ============================================================
   The pieces every budget page is built from

   Four of them, and they are here rather than repeated per page
   because the whole argument of the workspace is that the same
   figure means the same thing wherever it appears. A peso amount
   is set the same on the home page and on the forty-fourth office
   page, and the three expense classes keep their colors and their
   order everywhere.
   ============================================================ */

/**
 * The head of a page that is not the home page.
 *
 * Breadcrumb, kicker, claim, then the sentence that qualifies it — the same
 * four-part opening every section head on the estate uses, at page scale.
 */
export function Masthead({
	back,
	kicker,
	title,
	titleMuted,
	lead,
	mark,
	center = false,
	aside,
	wideLead = false,
	children,
}: {
	back?: { href: string; label: string }
	kicker: string
	title: string
	titleMuted?: string
	lead?: React.ReactNode
	/** A mark set above the claim — the sector pages put their icon here. */
	mark?: React.ReactNode
	/**
	 * Center the whole head.
	 *
	 * Off everywhere the page is a record: a left edge is what lets a reader run
	 * down a column of figures. On for a page that is a single thing addressed
	 * to them — the questions — where centerd reads as an opening rather than as
	 * the first row of something.
	 */
	center?: boolean
	/**
	 * Something set beside the claim rather than under it.
	 *
	 * For a chart, which answers the heading at a glance and is wasted stacked
	 * below it at full width. Two columns only from `lg`: at narrower widths a
	 * chart squeezed into half a phone is a smear, so it drops under the text
	 * where it has the whole measure.
	 */
	aside?: React.ReactNode
	/** A longer lead set smaller and wider, so it runs to fewer lines (the Transparency Seal office pages). */
	wideLead?: boolean
	children?: React.ReactNode
}) {
	/* Every page opens on the crimson header under the clear bars (user decision: the travel look, as the registry's).
	   What a page hands in as `children` (its figures, its chart) sits on the paper under the header (user decision:
	   figures below the header), except on a centred head, where it is the head's own search. */
	const top = (
		<div className={`flex flex-wrap items-center gap-x-4 gap-y-2 ${center ? 'justify-center' : ''}`}>
			{back ? (
				<>
					<YearLink
						href={back.href}
						className='group inline-flex items-center gap-2 rounded-full border border-white/25 px-3 py-1 text-[0.75rem] font-semibold text-white/85 transition hover:bg-white/10 hover:text-white'
					>
						<ArrowLeftIcon className='size-3.5 transition duration-500 group-hover:-translate-x-0.5' aria-hidden='true' />
						{back.label}
					</YearLink>
				</>
			) : null}
			<p className='pg-hero-kicker'>{kicker}</p>
		</div>
	)
	return (
		<>
			<header className='dv-hero brand-bg bb-lattice'>
				<span
					aria-hidden='true'
					className='bb-glow absolute -top-[22rem] left-1/2 -z-10 h-[40rem] w-[64rem] max-w-[160vw] -translate-x-1/2 bg-[radial-gradient(ellipse_at_center,rgba(255,206,84,0.7)_0%,rgba(255,170,40,0.3)_38%,transparent_70%)]! opacity-80!'
				/>
				<span aria-hidden='true' className='bb-weave absolute inset-x-0 bottom-0' />
				<div
					className={`bb-container relative flex flex-col justify-end ${center ? 'items-center text-center' : ''} ${aside ? 'lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-center lg:gap-14 xl:gap-20' : ''}`}
				>
					<div className='min-w-0'>
						{top}
						{mark ? <div className='mt-6'>{mark}</div> : null}
						<h1 className={`pg-hero-title mt-4 ${center ? 'mx-auto' : ''}`}>
							{title}
							{titleMuted ? <span className='block text-white/55'>{titleMuted}</span> : null}
						</h1>
						{lead ? <div className={`mt-5 leading-relaxed text-white/85 ${wideLead ? 'max-w-5xl text-[0.9375rem] md:text-[1rem]' : 'max-w-3xl text-[1.0625rem] md:text-[1.125rem]'} ${center ? 'mx-auto' : ''}`}>{lead}</div> : null}
						{center ? children : null}
					</div>
					{aside ? <div className='mt-10 min-w-0 lg:mt-0'>{aside}</div> : null}
				</div>
			</header>
			{!center && children ? <div className='bt-under bb-container'>{children}</div> : null}
		</>
	)
}

/* ---- Where a figure came from ------------------------------------------ */

/**
 * The line at the foot of a page saying which pages of the Act it was read
 * from.
 *
 * Every page carries one. The claim this whole estate makes is that a figure
 * can be checked, and a figure whose source is a page number somebody has to
 * ask for has not really been published.
 *
 * Full width rather than a measure column: it is one line of credit, not a
 * paragraph to read, and capped at a measure it broke across three lines under
 * a caveat that runs the whole width of the page.
 */
export function SourceNote({
	pages,
	what,
	fy,
	inline = false,
}: {
	pages?: number[]
	what: string
	fy?: string
	/**
	 * Run on from the sentence before it rather than set as a note of its own.
	 *
	 * The office page reads "…the region's head of state. Figures from BAA No.
	 * 15, pages 158–160 as printed." — one sentence about the office and one
	 * about where its figures came from, which belong together. Kept as a
	 * variant of this rather than written out there, so provenance is worded
	 * the same way wherever it appears.
	 */
	inline?: boolean
}) {
	/* The year, not the latest year. This names the Act every figure above it
	   came from, and `printedPages` converts PDF pages to the Act's own — an
	   offset that is three in FY 2026 and two in FY 2025. Cited from the wrong
	   year it would send a reader to the wrong page of the wrong document. */
	const { budget, printedPages } = budgetFor(fy)
	const printed = printedPages(pages)

	const said = (
		<>
			{what} from <span className={inline ? undefined : 'text-[var(--ink-2)]'}>{budget.actLong}</span>
			{printed ? (
				<>
					{/* "136" is a page; "136–150" and "136, 142" are both pages. */}
					, {/[–,]/.test(printed) ? 'pages' : 'page'} <span className='money'>{printed}</span> as
					printed
				</>
			) : null}
			.{' '}
			<YearLink href='/sources' className='rule-link'>
				How this was compiled
			</YearLink>
			{/* Every line of every Act, as a table: the open data project's budget page. */}
			{' · '}
			<a href='https://betterbarmm.com/data/budget' className='rule-link'>
				Download every line as CSV or JSON
			</a>
		</>
	)

	if (inline) return said

	return (
		<p className='mt-10 border-t border-[var(--rule)] pt-5 text-[0.75rem] leading-6 text-[var(--ink-3)]'>
			{said}
		</p>
	)
}

/* ---- The caveat -------------------------------------------------------- */

/**
 * What an appropriation is, and is not.
 *
 * This started as a modal that opened over every page on arrival, then became
 * a disclosure folded shut under the figures. Both were wrong in the same
 * direction: it is the single most important thing to say about these numbers,
 * and a reader who has to open it to read it mostly does not. So it is set
 * out in full, across the width of the page, on every page where somebody
 * might take an appropriation for money already spent.
 *
 * One column, heading above the prose, across the full width of the page
 * (user decision). The label sat in a column of its own to the left first,
 * which kept the lines short but read as a sidebar rather than as the note it
 * is.
 */
export function AppropriationNote({ className = '', fy }: { className?: string; fy?: string }) {
	const { budget } = budgetFor(fy)
	return (
		<section
			aria-label='What these figures are, and what they are not'
			className={`border-t border-[var(--brass-line)] pt-6 ${className}`}
		>
			<h2 className='font-mono text-[0.625rem] font-semibold uppercase leading-5 tracking-[0.16em] text-[var(--brass)]'>
				What these figures are, and what they are not
			</h2>

			<div className='mt-5 space-y-3.5 text-[0.84375rem] leading-7 text-[var(--ink-2)]'>
				<p>
					Every figure here is an{' '}
					<strong className='font-semibold text-[var(--ink)]'>appropriation</strong>: what Parliament
					authorised an office to spend in {budget.fiscalYear}. It is not what was spent, and it is
					not what was released. An office can be appropriated ₱1 billion and obligate half of it;
					the difference is reported in documents this workspace does not yet hold.
				</p>
				<p>
					The figures are reproduced exactly as the Act prints them, including where they do not add
					up. Several ministries print Personnel Services at the Operations line only and not against
					each program under it, so a column of program rows can total less than the heading above
					it. That is the Act, not an error here — a transparency site that quietly corrects its own
					source is no longer one.
				</p>
			</div>
		</section>
	)
}
