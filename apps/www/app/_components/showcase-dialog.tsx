'use client'

import type { Icon } from '@phosphor-icons/react'
import {
	AddressBookIcon,
	ArrowRightIcon,
	ArrowUpRightIcon,
	BooksIcon,
	BrainIcon,
	BuildingsIcon,
	ChartLineIcon,
	CheckIcon,
	CheckSquareOffsetIcon,
	CoinsIcon,
	CompassIcon,
	DatabaseIcon,
	GavelIcon,
	GraduationCapIcon,
	LifebuoyIcon,
	LightbulbIcon,
	MagnifyingGlassIcon,
	NewspaperIcon,
	ReceiptIcon,
	ScrollIcon,
	ShieldWarningIcon,
	SirenIcon,
	SpiralIcon,
	SquaresFourIcon,
	TargetIcon,
	XIcon,
	MapTrifoldIcon,
} from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import type { BuiltEntry } from '../built.json/route'
import { useHashDialog } from './hash-dialog'

/* ============================================================
   What has been built, over whatever page is open (user decision:
   one dialog, in the primary crimson, that says it all): every
   workspace and project with what a reader can do there, the data
   inside it, its sources and what it links to. Opened by `#built`
   (see `useHashDialog`); its contents are fetched from /built.json
   the first time it opens, so no page pays for them otherwise.
   ============================================================ */

type Built = {
	stats: { workspaces: number; projects: number; datasets: number; sources: number; tables: number; rows: number }
	groups: { key: string; title: string; lead: string; entries: BuiltEntry[] }[]
	projects: BuiltEntry[]
	tools: BuiltEntry[]
	coming: { label: string; measure: string; blurb: string }[]
}

const ICON: Record<string, Icon> = {
	'w-legislation': GavelIcon,
	'w-budget': CoinsIcon,
	'w-election': CheckSquareOffsetIcon,
	'w-lgu': BuildingsIcon,
	'w-procurement': ReceiptIcon,
	'w-services': LifebuoyIcon,
	'w-education': GraduationCapIcon,
	'w-library': BooksIcon,
	'w-places': CompassIcon,
	'w-incidents': SirenIcon,
	'w-preparedness': ShieldWarningIcon,
	'p-plan': TargetIcon,
	'w-crafts': SpiralIcon,
	'p-map': MapTrifoldIcon,
	'p-data': DatabaseIcon,
	'p-analytics': ChartLineIcon,
	'w-directory': AddressBookIcon,
	'w-discover': ScrollIcon,
}

/** The tools that work over every workspace at once, besides the Directory and Discover, which carry data. */
const TOOLS: { label: string; href: string; icon: Icon; blurb: string }[] = [
	{ label: 'Search', href: '/search', icon: MagnifyingGlassIcon, blurb: 'One box in every workspace’s top strip that looks across all of them at once.' },
	{ label: 'The Brain', href: '#brain', icon: BrainIcon, blurb: 'A map of every source, dataset and workspace, and how they connect; open a town to see it across every workspace.' },
	{ label: 'Explainers', href: '/explainers', icon: LightbulbIcon, blurb: 'Short reads on how the region’s laws, money and offices work.' },
	{ label: 'Latest news', href: '/news', icon: NewspaperIcon, blurb: 'The week’s headlines about the region from its outlets, each linked to the story.' },
]

const GOLD = 'text-[#f6cf7a]'
const LABEL = 'font-[family-name:var(--font-display)] text-[0.6875rem] font-semibold uppercase tracking-[0.14em]'
const n = (v: number) => v.toLocaleString('en-PH')
const slug = (s: string) => `built-${s.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`

/** One workspace or project, said in full: what it is, what you can do there, what data it holds and where that comes from. */
function Entry({ e }: { e: BuiltEntry }) {
	const Glyph = ICON[e.id] ?? SquaresFourIcon
	const external = e.href.startsWith('http')
	return (
		<article id={slug(e.label)} className='scroll-mt-24 rounded-[1.5rem] border border-white/15 bg-white/[0.06] p-6 sm:p-8'>
			<header className='flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between'>
				<div className='flex items-start gap-4'>
					<span className='grid size-12 shrink-0 place-items-center rounded-2xl bg-[#f6cf7a] text-[#5a130c]'>
						<Glyph size={24} weight='duotone' aria-hidden='true' />
					</span>
					<div>
						<h4 className='font-[family-name:var(--font-display)] text-[1.5rem] font-extrabold leading-tight tracking-[-0.025em]'>{e.label}</h4>
						{e.measure ? <p className={`mt-1 ${LABEL} ${GOLD}`}>{e.measure}</p> : null}
					</div>
				</div>
				<a href={e.href} className='inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-white px-5 py-2.5 font-[family-name:var(--font-display)] text-[0.875rem] font-semibold text-[#8a2418] transition hover:bg-[#f6cf7a] hover:text-[#5a130c]'>
					Open {e.label} {external ? <ArrowUpRightIcon size={15} weight='bold' aria-hidden='true' /> : <ArrowRightIcon size={15} weight='bold' aria-hidden='true' />}
				</a>
			</header>
			<p className='mt-5 max-w-[60rem] text-[1rem] leading-relaxed text-white/85'>{e.blurb}</p>

			<div className='mt-7 grid gap-8 lg:grid-cols-2 lg:gap-10'>
				{e.can.length ? (
					<div>
						<p className={`${LABEL} text-white/60`}>What you can do</p>
						<ul className='mt-3 space-y-2.5'>
							{e.can.map((c) => (
								<li key={c} className='flex gap-3 text-[0.9375rem] leading-snug text-white/90'>
									<CheckIcon size={16} weight='bold' aria-hidden='true' className={`mt-0.5 shrink-0 ${GOLD}`} />
									{c}
								</li>
							))}
						</ul>
					</div>
				) : null}
				{e.data.length ? (
					<div>
						<p className={`${LABEL} text-white/60`}>The data inside</p>
						<ul className='mt-3 divide-y divide-white/10 rounded-2xl border border-white/10 bg-black/15'>
							{e.data.map((d) => (
								<li key={d.label} className='px-4 py-3'>
									<div className='flex items-baseline justify-between gap-4'>
										<span className='font-semibold text-white'>{d.label}</span>
										{d.count ? (
											<span className='shrink-0 text-right tabular-nums'>
												<span className={`font-[family-name:var(--font-display)] font-bold ${GOLD}`}>{n(d.count)}</span> <span className='text-[0.8125rem] text-white/60'>{d.unit}</span>
											</span>
										) : null}
									</div>
									<p className='mt-1 text-[0.8125rem] leading-snug text-white/65'>{d.note}</p>
								</li>
							))}
						</ul>
					</div>
				) : null}
			</div>

			{e.sources.length || e.links.length ? (
				<footer className='mt-7 grid gap-5 border-t border-white/10 pt-5 md:grid-cols-2 md:gap-10'>
					{e.sources.length ? (
						<div>
							<p className={`${LABEL} text-white/60`}>From</p>
							<p className='mt-2 flex flex-wrap gap-1.5'>
								{e.sources.map((s) => (
									<span key={s} className='rounded-full bg-white/10 px-3 py-1 text-[0.8125rem] text-white/85'>{s}</span>
								))}
							</p>
						</div>
					) : null}
					{e.links.length ? (
						<div>
							<p className={`${LABEL} text-white/60`}>Linked to</p>
							<p className='mt-2 flex flex-wrap gap-1.5'>
								{e.links.map((l) => (
									<span key={l.label + l.via} className='rounded-full border border-white/20 px-3 py-1 text-[0.8125rem] text-white/85'>
										{l.label} <span className='text-white/50'>· by {l.via.toLowerCase()}</span>
									</span>
								))}
							</p>
						</div>
					) : null}
				</footer>
			) : null}
		</article>
	)
}

function Part({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
	return (
		<section id={slug(title)} className='scroll-mt-24 border-t border-white/15 pt-10'>
			<div className='flex flex-col gap-2 md:flex-row md:items-baseline md:justify-between md:gap-10'>
				<h3 className='font-[family-name:var(--font-display)] text-[clamp(1.75rem,3vw,2.5rem)] font-extrabold tracking-[-0.035em]'>{title}</h3>
				<p className='max-w-xl text-[0.9375rem] leading-relaxed text-white/70 md:text-right'>{note}</p>
			</div>
			<div className='mt-8'>{children}</div>
		</section>
	)
}

export function ShowcaseDialog() {
	const { open, ref, close } = useHashDialog('#built')
	const [data, setData] = useState<Built | null>(null)
	const [failed, setFailed] = useState(false)

	useEffect(() => {
		if (open && !data)
			fetch('/built.json')
				.then((r) => r.json())
				.then(setData)
				.catch(() => setFailed(true))
	}, [open, data])

	// Jumps within the dialog scroll it; an address change would close it.
	const jump = (label: string) => document.getElementById(slug(label))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
	const all = data ? [...data.groups.flatMap((g) => g.entries), ...data.projects] : []

	return (
		<dialog
			ref={ref}
			aria-label='What BetterBARMM has built'
			tabIndex={-1}
			onCancel={(e) => (e.preventDefault(), close())}
			style={{ background: 'radial-gradient(70rem 45rem at 85% -10%, rgba(246,207,122,0.22), transparent 60%), radial-gradient(60rem 40rem at 0% 110%, rgba(40,6,4,0.6), transparent 60%), linear-gradient(160deg, #a52d1c 0%, #8a2418 40%, #5a130c 100%)' }}
			className='fixed inset-0 m-0! h-dvh! max-h-none! w-full! max-w-none! overflow-hidden border-0! p-0! text-white outline-none backdrop:bg-black/80'
		>
			<button type='button' onClick={close} aria-label='Close' className='fixed top-5 right-5 z-20 flex size-11 items-center justify-center rounded-full border border-white/25 bg-[#5a130c]/70 text-white backdrop-blur transition hover:bg-white hover:text-[#8a2418]'>
				<XIcon size={26} weight='bold' aria-hidden='true' />
			</button>
			<div className='h-full overflow-y-auto overscroll-contain'>
				{!data ? (
					<div role='status' className='flex h-full flex-col items-center justify-center gap-4 px-6 text-center'>
						<SquaresFourIcon size={44} weight='fill' aria-hidden='true' className={failed ? 'text-white/40' : `${GOLD} motion-safe:animate-pulse`} />
						<p className='text-[0.9375rem] font-medium text-white/80'>{failed ? 'This did not load.' : 'Gathering everything built…'}</p>
						{failed ? <p className='text-[0.78125rem] text-white/55'>Close this and try again.</p> : null}
					</div>
				) : (
					<div className='mx-auto max-w-[var(--bb-page-width)] px-6 pb-20 pt-16 lg:px-8 lg:pt-20'>
						<p className={`${LABEL} text-[0.75rem] tracking-[0.16em] ${GOLD}`}>BetterBARMM · What has been built</p>
						<h2 className='mt-4 max-w-[18ch] font-[family-name:var(--font-display)] text-[clamp(2.25rem,5.5vw,4.5rem)] font-extrabold leading-[1] tracking-[-0.045em]'>The region’s records, built into one place.</h2>
						<p className='mt-6 max-w-[58rem] text-[1.0625rem] leading-relaxed text-white/90 md:text-[1.1875rem]'>
							BetterBARMM gathers what the Bangsamoro’s offices, Parliament and the national agencies publish (laws, budgets, elections, local governments, contracts, schools, services, books and places) and sets each kind in a workspace of its own, every record traced to the body that published it. Here is each one: what you can do there, the data inside, where it comes from and what it links to.
						</p>

						<dl className='mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-[1.25rem] border border-white/15 bg-white/15 md:grid-cols-3 xl:grid-cols-6'>
							{[
								{ value: data.stats.workspaces, label: 'Workspaces' },
								{ value: data.stats.projects, label: 'Projects' },
								{ value: data.stats.datasets, label: 'Datasets' },
								{ value: data.stats.sources, label: 'Sources read' },
								{ value: data.stats.tables, label: 'Open tables' },
								{ value: data.stats.rows, label: 'Rows to download' },
							].map((s) => (
								<div key={s.label} className='bg-[#7a1f14] px-5 py-5'>
									<dd className='num font-[family-name:var(--font-display)] text-[clamp(1.875rem,3vw,2.5rem)] font-extrabold leading-none tracking-[-0.035em]'>{n(s.value)}</dd>
									<dt className={`mt-2 ${LABEL} text-white/70`}>{s.label}</dt>
								</div>
							))}
						</dl>

						{/* Every workspace and project at a glance; each jumps to its own account below. */}
						<nav aria-label='Jump to' className='mt-8 flex flex-wrap gap-2'>
							{all.map((e) => {
								const Glyph = ICON[e.id] ?? SquaresFourIcon
								return (
									<button key={e.id} type='button' onClick={() => jump(e.label)} className='inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/[0.06] px-3.5 py-2 text-[0.8125rem] font-semibold transition hover:bg-white hover:text-[#8a2418]'>
										<Glyph size={15} weight='duotone' aria-hidden='true' />
										{e.label}
									</button>
								)
							})}
						</nav>

						<div className='mt-16 space-y-16'>
							<Part title='Workspaces' note='Each holds a whole field of public records, searchable, and joined to the others by the codes they share.'>
								<div className='space-y-12'>
									{data.groups.map((g) => (
										<div key={g.key}>
											<p className={`mb-5 ${LABEL} text-[0.75rem] text-white/70`}>
												{g.title} <span className='normal-case tracking-normal text-white/50'>· {g.lead}</span>
											</p>
											<div className='space-y-5'>
												{g.entries.map((e) => (
													<Entry key={e.id} e={e} />
												))}
											</div>
										</div>
									))}
								</div>
							</Part>

							<Part title='Projects' note='Records of a different kind, each gathered into one page on this site.'>
								<div className='space-y-5'>
									{data.projects.map((e) => (
										<Entry key={e.id} e={e} />
									))}
								</div>
							</Part>

							<Part title='Across the site' note='Tools that work over every workspace at once.'>
								<ul className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
									{TOOLS.map(({ icon: Glyph, ...t }) => (
										<li key={t.label}>
											<a href={t.href} className='group flex h-full flex-col rounded-[1.25rem] border border-white/15 bg-white/[0.06] p-5 transition hover:-translate-y-0.5 hover:border-white/35 hover:bg-white/[0.1]'>
												<span className='grid size-10 place-items-center rounded-xl bg-[#f6cf7a] text-[#5a130c]'>
													<Glyph size={20} weight='duotone' aria-hidden='true' />
												</span>
												<span className='mt-4 font-[family-name:var(--font-display)] text-[1.125rem] font-bold'>{t.label}</span>
												<span className='mt-2 text-[0.875rem] leading-snug text-white/75'>{t.blurb}</span>
											</a>
										</li>
									))}
								</ul>
								<div className='mt-5 space-y-5'>
									{data.tools.map((e) => (
										<Entry key={e.id} e={e} />
									))}
								</div>
							</Part>

							{data.coming.length ? (
								<Part title='Coming next' note='Planned, and not open yet.'>
									<ul className='grid gap-4 md:grid-cols-2'>
										{data.coming.map((c) => (
											<li key={c.label} className='rounded-[1.25rem] border border-dashed border-white/30 p-5'>
												<p className='font-[family-name:var(--font-display)] text-[1.125rem] font-bold'>
													{c.label} <span className={`ml-1 ${LABEL} ${GOLD}`}>{c.measure}</span>
												</p>
												<p className='mt-2 text-[0.875rem] leading-snug text-white/75'>{c.blurb}</p>
											</li>
										))}
									</ul>
								</Part>
							) : null}
						</div>

						{/* The ways on, at the foot on the right. */}
						<div className='mt-16 flex flex-wrap justify-end gap-x-8 gap-y-3 border-t border-white/15 pt-6 text-[0.9375rem] font-semibold'>
							<a href='/about' className='inline-flex items-center gap-1.5 text-white/85 transition hover:text-white'>
								About BetterBARMM <ArrowRightIcon size={14} weight='bold' aria-hidden='true' />
							</a>
							<a href='/contribute' className={`inline-flex items-center gap-1.5 ${GOLD} transition hover:text-white`}>
								Help build it <ArrowRightIcon size={14} weight='bold' aria-hidden='true' />
							</a>
						</div>
					</div>
				)}
			</div>
		</dialog>
	)
}
