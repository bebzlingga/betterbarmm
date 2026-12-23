import { BrandLogo, FOOTER_FOLLOW, FOOTER_WORKSPACES } from '@betterbarmm/editorial'
import { GRIEVANCE_CATEGORIES } from '@betterbarmm/db'
import type { Icon } from '@phosphor-icons/react'
import {
	ArrowRightIcon,
	BooksIcon,
	BuildingsIcon,
	ChatCircleIcon,
	CheckSquareOffsetIcon,
	CoinsIcon,
	CompassIcon,
	EnvelopeSimpleIcon,
	FacebookLogoIcon,
	GraduationCapIcon,
	HouseIcon,
	InfoIcon,
	ListChecksIcon,
	MegaphoneIcon,
	PlusCircleIcon,
	ScrollIcon,
	PaperPlaneTiltIcon,
	ShoppingCartIcon,
} from '@phosphor-icons/react/ssr'
import Link from 'next/link'
import { CATEGORY_ICON } from './parts'

/* ============================================================
   The workspace's own footer, in the travel workspace's look (user
   decision), as the library's: the ask on a warm band, then a deep
   ground with the board's links, its categories, the estate's
   workspaces and follow buttons, the region's name set
   large in its weaves, and the licence line.
   ============================================================ */

const G = 'https://grievance.betterbarmm.com'

/* ---- The region's name, a different weave in each letter, as travel's footer sets it ---- */
const WORD = 'Bangsamoro'
const STOPS: [number, [number, number, number]][] = [
	[0, [255, 211, 77]],
	[0.36, [255, 107, 94]],
	[0.7, [201, 139, 255]],
	[1, [127, 224, 122]],
]
function colourAt(t: number) {
	const k = STOPS.findIndex(([at]) => at >= t)
	const [a, ca] = STOPS[Math.max(k - 1, 0)]!
	const [b, cb] = STOPS[Math.max(k, 0)]!
	const f = b === a ? 0 : (t - a) / (b - a)
	return `rgb(${ca.map((v, i) => Math.round(v + (cb[i]! - v) * f)).join(' ')} / 0.7)`
}
const WEAVES: ((c: string) => React.CSSProperties)[] = [
	(c) => ({ backgroundImage: `repeating-linear-gradient(45deg, ${c} 0 1.5px, transparent 1.5px 13px), repeating-linear-gradient(-45deg, ${c} 0 1.5px, transparent 1.5px 13px)` }),
	(c) => ({ backgroundImage: `repeating-linear-gradient(0deg, ${c} 0 3px, transparent 3px 11px)` }),
	(c) => ({ backgroundImage: `repeating-linear-gradient(90deg, ${c} 0 2px, transparent 2px 9px)` }),
	(c) => ({ backgroundImage: `conic-gradient(${c} 25%, transparent 0 50%, ${c} 0 75%, transparent 0)`, backgroundSize: '14px 14px' }),
	(c) => ({ backgroundImage: `radial-gradient(${c} 2px, transparent 2.5px)`, backgroundSize: '11px 11px' }),
	(c) => ({ backgroundImage: `repeating-linear-gradient(0deg, ${c} 0 1.5px, transparent 1.5px 12px), repeating-linear-gradient(90deg, ${c} 0 1.5px, transparent 1.5px 12px)` }),
	(c) => ({ backgroundImage: `linear-gradient(135deg, ${c} 25%, transparent 25%), linear-gradient(225deg, ${c} 25%, transparent 25%)`, backgroundSize: '16px 16px' }),
	(c) => ({ backgroundImage: `repeating-radial-gradient(circle at 50% 60%, ${c} 0 1.5px, transparent 1.5px 9px)` }),
	(c) => ({ backgroundImage: `repeating-linear-gradient(-60deg, ${c} 0 3px, transparent 3px 10px)` }),
	(c) => ({ backgroundImage: `linear-gradient(45deg, ${c} 25%, transparent 25% 75%, ${c} 75%), linear-gradient(-45deg, ${c} 25%, transparent 25% 75%, ${c} 75%)`, backgroundSize: '12px 12px' }),
]
const letterPattern = (i: number): React.CSSProperties => WEAVES[i % WEAVES.length]!(colourAt((i + 0.5) / WORD.length))

type Row = { href: string; label: string; icon: Icon }

/** What the ask offers: the three things a reader can do here. */
const ASKS = [
	{ icon: PlusCircleIcon, href: '/new', title: 'File a grievance', note: 'Something wrong where you live that an office should know about. An editor reads it first.' },
	{ icon: MegaphoneIcon, href: '/', title: 'Find others with the same problem', note: 'Search your town and say “me too”. The most shared rise to the top of the board.' },
	{ icon: ChatCircleIcon, href: '/', title: 'Talk to the others', note: 'Comment on a grievance, and find the people living with the same problem.' },
]

function LinkRows({ title, links }: { title: string; links: Row[] }) {
	return (
		<>
			<p className='text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-white/45'>{title}</p>
			<ul className='mt-2.5'>
				{links.map(({ href, label, icon: Glyph }) => (
					<li key={href + label}>
						<a href={href} className='group flex items-center gap-3 rounded-xl py-1.5 text-[0.9375rem] text-white/80 transition hover:text-white'>
							<Glyph size={18} weight='duotone' aria-hidden='true' className='shrink-0' style={{ color: '#e8796a' }} />
							{label}
						</a>
					</li>
				))}
			</ul>
		</>
	)
}

const WORKSPACE_ICON: Record<string, Icon> = {
	Election: CheckSquareOffsetIcon,
	Legislation: ScrollIcon,
	Budget: CoinsIcon,
	'Local government': BuildingsIcon,
	Procurement: ShoppingCartIcon,
	Education: GraduationCapIcon,
	'Travel & Places': CompassIcon,
	'Discover BARMM': HouseIcon,
	Library: BooksIcon,
}

export function GrievanceFooter() {
	const columns = [
		{
			title: 'Grievances',
			links: [
				{ href: `${G}/`, label: 'Board', icon: HouseIcon },
				{ href: `${G}/new`, label: 'File a grievance', icon: PlusCircleIcon },
				{ href: `${G}/?status=forwarded`, label: 'Forwarded to offices', icon: PaperPlaneTiltIcon },
			],
		},
		{
			title: 'Project',
			links: [
				{ href: 'https://betterbarmm.com/about', label: 'About', icon: InfoIcon },
				{ href: 'https://betterbarmm.com/contribute', label: 'Contribute', icon: ListChecksIcon },
				{ href: 'mailto:support@betterbarmm.com', label: 'Email us', icon: EnvelopeSimpleIcon },
			],
		},
	]
	const categoriesColumn = { title: 'Categories', links: GRIEVANCE_CATEGORIES.slice(0, 6).map((c) => ({ href: `${G}/?category=${c.value}`, label: c.label, icon: CATEGORY_ICON[c.value]! })) }
	const workspacesColumn = {
		title: 'More of BetterBARMM',
		links: FOOTER_WORKSPACES.map((w) => ({ ...w, icon: WORKSPACE_ICON[w.label] ?? HouseIcon })),
	}

	return (
		<>
			{/* ---- The ask, on a warm band of its own above the footer ---- */}
			<section className='tv-ask'>
				<div className='bb-container grid gap-12 py-24 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16 lg:py-32'>
					<div>
						<p className='font-[family-name:var(--font-display)] text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-[var(--accent)]'>Speak up</p>
						<h2 className='mt-4 max-w-[38rem] font-[family-name:var(--font-display)] text-[clamp(2.25rem,4.2vw,3.5rem)] font-extrabold leading-[1.1] tracking-[-0.035em] text-[var(--ink)]'>
							Something wrong where you live?
						</h2>
						<p className='mt-6 max-w-xl text-[1rem] leading-relaxed text-[var(--ink-2)]'>
							A road, water, a clinic, a school, an office that never answers. Say so here, and the people it affects can stand behind it. Every
							grievance is read by an editor before it goes up, then summed up and forwarded to the office responsible.
						</p>
					</div>
					<ul className='border-b border-[var(--rule)] lg:self-center'>
						{ASKS.map(({ icon: Glyph, href, title, note }) => (
							<li key={title} className='border-t border-[var(--rule)]'>
								<Link href={href} className='group flex items-start gap-5 py-6'>
									<Glyph size={26} weight='duotone' className='mt-0.5 shrink-0 text-[var(--accent)]' aria-hidden='true' />
									<span className='min-w-0 flex-1'>
										<span className='block font-[family-name:var(--font-display)] text-[1.125rem] font-bold text-[var(--ink)]'>{title}</span>
										<span className='mt-1 block text-[0.875rem] leading-relaxed text-[var(--ink-3)]'>{note}</span>
									</span>
									<ArrowRightIcon size={16} weight='bold' className='mt-1.5 shrink-0 text-[var(--ink-2)] transition group-hover:translate-x-1 group-hover:text-[var(--accent)]' aria-hidden='true' />
								</Link>
							</li>
						))}
					</ul>
				</div>
			</section>

			<footer className='tv-footer relative isolate overflow-hidden text-white'>
				<div className='bb-container grid gap-10 pt-24 lg:grid-cols-[30rem_minmax(0,1fr)] lg:gap-x-16 lg:pt-32'>
					<div className='max-w-[30rem] self-start'>
						<a href='https://betterbarmm.com' className='inline-block'>
							<BrandLogo className='text-white' size={40} />
						</a>
						<div className='mt-6 space-y-3.5 text-[0.9375rem] leading-[1.7] text-white/70'>
							<p>A public board of what people across the Bangsamoro say is wrong and want fixed, backed by the people it affects.</p>
							<p>Every grievance is read by an editor before it goes up, then summed up and forwarded to the office responsible. BetterBARMM does not fix them; that is the office&rsquo;s work. Contact details are never shown.</p>
						</div>
						<ul className='mt-6 flex gap-2'>
							{FOOTER_FOLLOW.map((f) => {
								const Glyph = f.href.includes('facebook') ? FacebookLogoIcon : EnvelopeSimpleIcon
								return (
									<li key={f.href}>
										<a
											href={f.href}
											target={f.href.startsWith('http') ? '_blank' : undefined}
											rel='noreferrer'
											aria-label={f.label}
											title={f.label}
											className='grid size-10 place-items-center rounded-full border border-white/15 bg-white/[0.06] text-white transition hover:-translate-y-0.5 hover:bg-white hover:text-[#10161b]'
										>
											<Glyph size={18} weight='fill' aria-hidden='true' />
										</a>
									</li>
								)
							})}
						</ul>
					</div>

					{/* Three columns (the estate's footer rule): the board and the project stacked, then categories, then workspaces. */}
					<div className='grid content-start gap-10 sm:grid-cols-[repeat(3,auto)] sm:gap-x-24 lg:justify-self-end'>
						<div className='grid content-start gap-7'>
							{columns.map((c) => (
								<nav key={c.title} aria-label={c.title}>
									<LinkRows {...c} />
								</nav>
							))}
						</div>
						{[categoriesColumn, workspacesColumn].map((c) => (
							<nav key={c.title} aria-label={c.title}>
								<LinkRows {...c} />
							</nav>
						))}
					</div>
				</div>

				<p aria-hidden='true' className='mt-16 grid select-none overflow-hidden px-[1.5vw]'>
					<span className='tv-footer-word [grid-area:1/1]'>
						{[...WORD].map((ch, i) => (
							<span key={i}>{ch}</span>
						))}
					</span>
					<span className='tv-footer-word tv-footer-lattice [grid-area:1/1]'>
						{[...WORD].map((ch, i) => (
							<span key={i} style={letterPattern(i)}>
								{ch}
							</span>
						))}
					</span>
				</p>

				<div className='bb-container flex flex-col justify-between gap-2 border-t border-white/10 py-6 text-[0.75rem] text-white/45 sm:flex-row sm:items-center'>
					<p>2026 betterbarmm.com · public domain unless otherwise specified · Public grievances in the Bangsamoro</p>
					<p>
						Inspired by{' '}
						<a href='https://bettergov.ph' target='_blank' rel='noreferrer' className='text-white/70 hover:text-white'>
							bettergov.ph
						</a>
					</p>
				</div>
			</footer>
		</>
	)
}
