import type { Metadata } from 'next'
import {
	ArrowRightIcon,
	ArrowSquareOutIcon,
	ArrowUpRightIcon,
	BankIcon,
	BuildingsIcon,
	CoinsIcon,
	FileTextIcon,
	HardHatIcon,
	ImagesIcon,
	InfoIcon,
	MapPinAreaIcon,
	MapTrifoldIcon,
	RoadHorizonIcon,
} from '@phosphor-icons/react/ssr'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Masthead, longDate, peso } from '../../_components/parts'
import { PhotoGallery } from '../../_components/photo-gallery'
import { nationalWorks } from '../../_lib/dpwh'
import { CATEGORIES, STATUS, contractorBySlug, contractorSlug, ebarmmHref, fundLabel, mpw, mpwById } from '../../_lib/mpw'

const BUDGET = 'https://budget.betterbarmm.com'
const PROC = 'https://procurement.betterbarmm.com'
const LGU = 'https://lgu.betterbarmm.com'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
	const p = mpwById.get((await params).id)
	if (!p) return { title: 'Not found' }
	return {
		title: p.title,
		description: `${p.kind}, ${[p.townName, p.areaName].filter(Boolean).join(', ') || 'Bangsamoro'}: ${peso(p.cost)}, funded ${p.year ?? 'in a year not given'}, ${STATUS[p.status].toLowerCase()}${p.contractor ? `, built by ${p.contractor}` : ''}. From the Ministry of Public Works' tracker.`,
		alternates: { canonical: `/projects/${p.id}` },
	}
}

/* Why a project has no Act line: the money it came from. */
const NO_ACT: Record<string, string> = {
	TDIF: 'It was funded from the Transitional Development Impact Fund, whose projects are not in the Act’s list of the ministry’s infrastructure projects.',
	SDF: 'It was funded from the Special Development Fund, the national grant for rebuilding conflict-affected areas under the Bangsamoro Organic Law, whose projects are not in the Act’s list of the ministry’s infrastructure projects.',
	'DepEd-ARMM': 'It was a school building funded through DepEd for the ARMM, not a line of the Bangsamoro budget.',
	'ARMM-HELPS': 'It was funded under ARMM-HELPS, a program of the ARMM years, before the Bangsamoro budget.',
}

/* What the tracker's own page adds to its list: how the work is done, when it began and how long it runs. Read live, a
   day at a time; the page stands without it. */
type Detail = { mode_of_implementation?: string | null; start_date?: string | null; duration?: number | null; actual_project_cost?: number | null; remarks?: string | null }
async function detail(uuid: string): Promise<Detail | null> {
	try {
		const r = await fetch(`https://e-barmm.com/api/v1/public/projects/${uuid}`, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; betterbarmm)' }, next: { revalidate: 86400 } })
		return r.ok ? await r.json() : null
	} catch {
		return null
	}
}
const MODE: Record<string, string> = { ByContract: 'By contract', ByAdministration: 'By administration (the district office itself)', ByAdmin: 'By administration (the district office itself)' }

const DT = 'text-[0.75rem] text-[var(--ink-3)]'
const DD = 'mt-1 text-[0.9375rem] font-semibold leading-6 text-[var(--ink)]'
const H2 = 'text-[1.375rem] font-extrabold leading-tight tracking-[-0.03em] text-[var(--ink)]'
const P = 'mt-3 text-[0.9375rem] leading-7 text-[var(--ink-2)]'
const BADGE = 'grid size-10 shrink-0 place-items-center rounded-full bg-[var(--paper-2)] text-[var(--accent)]'

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
	const p = mpwById.get((await params).id)
	if (!p) notFound()
	const place = p.town ? `${p.town.name}${p.area !== 'cotabato-city' && p.areaName ? `, ${p.areaName}` : ''}` : [p.townName, p.areaName].filter(Boolean).join(', ')
const sameTown = p.townName ? mpw.filter((o) => o.townName === p.townName && o.areaName === p.areaName).length : 0
	const dpwhHere = p.town ? nationalWorks.filter((w) => w.town.slug === p.town!.slug && w.area === p.area).length : 0
	const act = p.act
	const d = await detail(p.uuid)
	const firm = contractorBySlug.get(contractorSlug(p.contractor) ?? '')
	const days = d?.duration ?? null
	const ends = d?.start_date && days ? new Date(Date.parse(`${d.start_date}T00:00:00Z`) + days * 864e5).toISOString().slice(0, 10) : null
	const around = [
		firm && firm.projects.length > 1 && { href: `/contractors/${firm.slug}`, icon: HardHatIcon, title: `${firm.projects.length.toLocaleString('en-PH')} projects by ${firm.name}`, note: 'Everything the tracker lists for the firm' },
		firm && firm.projects.length > 1 && p.supplier && { href: p.supplier, icon: FileTextIcon, title: 'Its contracts on PhilGEPS', note: `${firm.name}, as a government supplier` },
		sameTown > 1 && {
			href: `/?area=${encodeURIComponent(p.areaName ?? '')}&q=${encodeURIComponent(p.townName ?? '')}`,
			icon: BuildingsIcon,
			title: `${sameTown.toLocaleString('en-PH')} ministry projects in ${p.townName}`,
			note: 'Everything the Ministry of Public Works tracks there',
		},
		dpwhHere > 0 && {
			href: `/dpwh?area=${encodeURIComponent(p.areaName ?? '')}&q=${encodeURIComponent(p.town!.name)}`,
			icon: RoadHorizonIcon,
			title: `${dpwhHere.toLocaleString('en-PH')} DPWH projects in ${p.town!.name}`,
			note: 'Built by the national department',
		},
		p.town && p.area && { href: `${LGU}/${p.area}/${p.town.slug}`, icon: BankIcon, title: `${p.town.name}\u2019s local government`, note: 'Who governs it, what it collects and spends' },
		{
			href: ebarmmHref(p),
			out: true,
			icon: ImagesIcon,
			title: 'Its page on E-BARMM',
			note: `${p.photos ? `Its ${p.photos.toLocaleString('en-PH')} photos, ` : 'Its photos, '}progress reports and plans, from the ministry\u2019s engineers`,
		},
	].filter((r): r is { href: string; out?: boolean; icon: typeof BankIcon; title: string; note: string } => Boolean(r))
	type Fact = [string, React.ReactNode]
	const facts = (
		[
			['Fund', `${fundLabel(p.fund)}${p.year ? `, ${p.year}` : ''}`],
			[
				'Contractor',
				p.contractor ? (
					firm ? (
						<Link href={`/contractors/${firm.slug}`} className='rule-link'>
							{p.contractor}
						</Link>
					) : p.supplier ? (
						<a href={p.supplier} className='rule-link'>
							{p.contractor}
						</a>
					) : (
						p.contractor
					)
				) : (
					<span className='font-normal text-[var(--ink-3)]'>Not given{p.type === 'maintenance' ? ' (maintenance)' : ''}</span>
				),
			],
			[
				'Where',
				p.town && p.area ? (
					<a href={`${LGU}/${p.area}/${p.town.slug}`} className='rule-link'>
						{place}
					</a>
				) : (
					place || 'Not given'
				),
			],
			p.category && ['The tracker\u2019s category', CATEGORIES[p.category] ?? p.category],
			p.length && ['Length or size', p.length],
			d?.mode_of_implementation && ['How it is built', MODE[d.mode_of_implementation] ?? d.mode_of_implementation],
			d?.start_date && ['Started', longDate(d.start_date)],
			days && [
				'Contract time',
				<>
					{days.toLocaleString('en-PH')} calendar days{ends ? <span className='block text-[0.8125rem] font-normal text-[var(--ink-3)]'>due {longDate(ends)}</span> : null}
				</>,
			],
		] as (Fact | false | null | undefined | 0 | '')[]
	).filter((f): f is Fact => Boolean(f))

	return (
		<>
			<Masthead kicker={`${p.kind} · ${STATUS[p.status]}`} name={p.title} stacked note={`${place || 'Place not given'}${p.year ? ` · funded ${p.year}` : ''} · ${p.office} district office`}>
				{/* Two ways on: our map, and the ministry's own page with its photos. Sentence case and a round badge for the
				   glyph, so they read as links to places rather than as buttons that do something. */}
				<div className='mt-9 flex flex-wrap gap-3'>
					{p.at ? (
						<a
							href={`?project=${p.id}#map`}
							className='group inline-flex h-12 items-center gap-3 rounded-full bg-white pl-1.5 pr-5 text-[0.9375rem] font-semibold text-[#6b1a11] no-underline shadow-[0_8px_24px_-12px_rgba(0,0,0,0.5)] transition hover:bg-[#fff4e6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'
						>
							<span className='grid size-9 place-items-center rounded-full bg-[#8a2418] text-white'>
								<MapTrifoldIcon size={18} weight='duotone' aria-hidden='true' />
							</span>
							See it on the map
							<ArrowRightIcon size={15} weight='bold' aria-hidden='true' className='transition group-hover:translate-x-0.5' />
						</a>
					) : null}
					<a
						href={ebarmmHref(p)}
						target='_blank'
						rel='noreferrer'
						className='group inline-flex h-12 items-center gap-3 rounded-full border border-white/25 bg-white/10 pl-1.5 pr-5 text-[0.9375rem] font-semibold text-white no-underline transition hover:border-white/45 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'
					>
						<span className='grid size-9 place-items-center rounded-full bg-white/15 text-[var(--brass)]'>
							{p.photos ? <ImagesIcon size={18} weight='duotone' aria-hidden='true' /> : <ArrowSquareOutIcon size={18} weight='duotone' aria-hidden='true' />}
						</span>
						{p.photos ? `${p.photos.toLocaleString('en-PH')} photos on E-BARMM` : 'Its page on E-BARMM'}
						<ArrowUpRightIcon size={15} weight='bold' aria-hidden='true' className='opacity-70 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100' />
						<span className='sr-only'>(opens the ministry&rsquo;s tracker in a new tab)</span>
					</a>
				</div>
			</Masthead>

			<section className='bb-container bb-section'>
				{/* One panel: the money and where the work stands on the left, the record's other facts ruled off on the right. */}
				<div className='overflow-hidden rounded-[var(--dv-r)] border border-[var(--rule)] bg-[var(--paper)] lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)]'>
					<div className='flex flex-col border-b border-[var(--rule)] bg-[var(--paper-2)] p-6 sm:p-8 lg:border-b-0 lg:border-r'>
						<p className={DT}>Cost, as the tracker gives it</p>
						<p className='num mt-2 font-[family-name:var(--font-display)] text-[clamp(2.5rem,4.5vw,3.5rem)] font-black leading-none tracking-[-0.04em] text-[var(--ink)]'>{peso(p.cost)}</p>
						{d?.actual_project_cost ? (
							<p className='mt-3 text-[0.875rem] text-[var(--ink-2)]'>
								Actual cost <span className='num font-semibold text-[var(--ink)]'>{peso(d.actual_project_cost)}</span>
							</p>
						) : null}
						<p className='mt-5 inline-flex items-center gap-2 self-start rounded-full border border-[var(--rule)] bg-[var(--paper)] px-3 py-1 text-[0.8125rem] font-semibold text-[var(--ink)]'>
							<span aria-hidden='true' className={`size-2 rounded-full ${p.status === 'ongoing' ? 'bg-[var(--accent)]' : 'bg-[var(--ink-3)]'}`} />
							{STATUS[p.status]}
						</p>
						{p.code ? (
							<p className='mt-auto pt-8 text-[0.75rem] text-[var(--ink-3)]'>
								Project code <span className='num ml-1 font-semibold tracking-wide text-[var(--ink)]'>{p.code}</span>
							</p>
						) : null}
					</div>
					{/* Each fact carries a rule over it and the first row's is clipped by the panel's top, so the rules only
					   ever fall between rows, however many there are and however tall the cost column beside them. */}
					<div className='overflow-hidden px-6 sm:px-8'>
						<dl className='-mt-px grid gap-x-8 sm:grid-cols-2 xl:grid-cols-3'>
							{facts.map(([term, value]) => (
								<div key={term} className='border-t border-[var(--rule)] py-5'>
									<dt className={DT}>{term}</dt>
									<dd className={DD}>{value}</dd>
								</div>
							))}
						</dl>
					</div>
				</div>
				{d?.remarks ? <p className='mt-8 text-[0.875rem] leading-6 text-[var(--ink-2)]'>The tracker&rsquo;s remarks: &ldquo;{d.remarks}&rdquo;</p> : null}
				{p.costNote ? <p className='mt-8 border-l-2 border-[var(--accent)] pl-4 text-[0.875rem] leading-6 text-[var(--ink-2)]'>{p.costNote}</p> : null}

				{p.photos ? (
					<section id='photos' className='mt-16'>
						<h2 className={H2}>Photos</h2>
						<p className={P}>Geotagged by the ministry&rsquo;s engineers as the work went on, and filed in its tracker.</p>
						<PhotoGallery id={p.id} title={p.title} count={p.photos} />
					</section>
				) : null}

				{/* The money and the way on, as two panels side by side; each opens on its glyph and its name. */}
				<div className='mt-16 grid gap-6 lg:grid-cols-2'>
					<section className='rounded-[var(--dv-r)] border border-[var(--rule)] bg-[var(--paper)] p-6 sm:p-8'>
						<div className='flex items-center gap-3'>
							<span className={BADGE}>
								<CoinsIcon size={20} weight='duotone' aria-hidden='true' />
							</span>
							<h2 className={H2}>The money</h2>
						</div>
						{act ? (
							<>
								{/* What the Act gave and what the tracker says it cost, side by side, so the gap reads at a glance. */}
								<dl className='mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--rule)]'>
									<div className='bg-[var(--paper)] p-4 sm:p-5'>
										<dt className={DT}>In the FY {act.year} Act</dt>
										<dd className='num mt-1.5 font-[family-name:var(--font-display)] text-[1.625rem] font-black leading-none tracking-[-0.03em] text-[var(--ink)]'>{peso(act.amount)}</dd>
										{act.sourcePage ? <dd className='mt-2 text-[0.75rem] leading-5 text-[var(--ink-3)]'>Page {act.sourcePage} of the Act&rsquo;s PDF</dd> : null}
									</div>
									<div className='bg-[var(--paper)] p-4 sm:p-5'>
										<dt className={DT}>Cost, as the tracker gives it</dt>
										<dd className='num mt-1.5 font-[family-name:var(--font-display)] text-[1.625rem] font-black leading-none tracking-[-0.03em] text-[var(--ink)]'>{peso(p.cost)}</dd>
										{p.costNote ? (
											<dd className='mt-2 text-[0.75rem] font-semibold leading-5 text-[var(--accent)]'>Likely mis-entered in the tracker</dd>
										) : p.cost && p.cost < act.amount * 0.995 ? (
											<dd className='mt-2 text-[0.75rem] leading-5 text-[var(--ink-3)]'>{peso(act.amount - p.cost)} less, as bids bring a cost down</dd>
										) : null}
									</div>
								</dl>
								<p className={P}>
									The General Appropriations Act names it under the Ministry of Public Works as &ldquo;{act.name}&rdquo;.
								</p>
								{act.notice ? (
									<div className='mt-5 rounded-2xl bg-[var(--paper-2)] p-4 sm:p-5'>
										<div className='flex flex-wrap items-center justify-between gap-2'>
											<p className={DT}>The bid notice that is likely it</p>
											<span className='rounded-full border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-0.5 text-[0.6875rem] text-[var(--ink-3)]'>A lead to check, not a confirmed link</span>
										</div>
										<p className='mt-2 text-[0.9375rem] font-semibold leading-6 text-[var(--ink)]'>&ldquo;{act.notice.title}&rdquo;</p>
										<p className='mt-1.5 text-[0.8125rem] leading-6 text-[var(--ink-3)]'>
											PhilGEPS{' '}
											<a href={`${PROC}/notices?q=${encodeURIComponent(act.notice.ref)}`} className='rule-link num font-semibold text-[var(--ink)]'>
												{act.notice.ref}
											</a>
											{' · '}posted {longDate(act.notice.date)} by the{' '}
											<a href={`${PROC}/${act.notice.officeSlug}`} className='rule-link'>
												{act.notice.office.replace(/\s+/g, ' ')}
											</a>
											{act.notice.budget != null ? ` · ${peso(act.notice.budget)}` : ''}. Matched by its words, year and amount.
										</p>
									</div>
								) : (
									<p className={P}>No PhilGEPS notice was found that is likely it.</p>
								)}
								<p className='mt-5 text-right'>
									<a
										href={`${BUDGET}/projects?fy=${act.year}&q=${encodeURIComponent(act.name.split(',')[0]!.slice(0, 60))}`}
										className='group inline-flex items-center gap-1.5 text-[0.875rem] font-semibold text-[var(--ink)] no-underline hover:underline hover:decoration-[var(--rule)] hover:underline-offset-4'
									>
										Find it in the FY {act.year} budget
										<ArrowRightIcon size={15} weight='bold' aria-hidden='true' className='transition group-hover:translate-x-0.5' />
									</a>
								</p>
							</>
						) : (
							<p className={P}>
								{NO_ACT[p.fund ?? ''] ??
									((p.year ?? 0) < 2020
										? `It was funded in ${p.year ?? 'a year the tracker does not give'}, before the Bangsamoro budget; ARMM's budgets are not read here.`
										: 'No line of that year’s General Appropriations Act could be matched to it with confidence: the Act may name it in other words, or fund it from a lump sum.')}
							</p>
						)}
					</section>

					<section className='rounded-[var(--dv-r)] border border-[var(--rule)] bg-[var(--paper)] p-6 sm:p-8'>
						<div className='flex items-center gap-3'>
							<span className={BADGE}>
								<MapPinAreaIcon size={20} weight='duotone' aria-hidden='true' />
							</span>
							<h2 className={H2}>Around it</h2>
						</div>
						<ul className='mt-4 divide-y divide-[var(--rule)]'>
							{around.map(({ href, out, icon: Glyph, title, note }) => (
								<li key={href}>
									<a href={href} {...(out ? { target: '_blank', rel: 'noreferrer' } : {})} className='group flex items-center gap-4 py-4 no-underline'>
										<Glyph size={22} weight='duotone' aria-hidden='true' className='shrink-0 text-[var(--accent)]' />
										<span className='min-w-0 flex-1'>
											<span className='block text-[0.9375rem] font-semibold leading-6 text-[var(--ink)] group-hover:underline group-hover:decoration-[var(--rule)] group-hover:underline-offset-4'>{title}</span>
											<span className='block text-[0.8125rem] leading-5 text-[var(--ink-3)]'>{note}</span>
										</span>
										{out ? (
											<ArrowUpRightIcon size={16} weight='bold' aria-hidden='true' className='shrink-0 text-[var(--ink-3)] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--ink)]' />
										) : (
											<ArrowRightIcon size={16} weight='bold' aria-hidden='true' className='shrink-0 text-[var(--ink-3)] transition group-hover:translate-x-0.5 group-hover:text-[var(--ink)]' />
										)}
									</a>
								</li>
							))}
						</ul>
					</section>
				</div>

				<div className='mt-16 flex flex-col gap-3 rounded-[var(--dv-r)] bg-[var(--paper-2)] px-5 py-4 text-[0.8125rem] leading-6 text-[var(--ink-3)] sm:flex-row sm:items-start sm:gap-4'>
					<InfoIcon size={18} weight='duotone' aria-hidden='true' className='mt-[3px] hidden shrink-0 sm:block' />
					<p className='min-w-0 flex-1'>
						From the Ministry of Public Works&rsquo; tracker, E-BARMM{p.updated ? `, last changed there ${longDate(p.updated)}` : ''}. Its location is given there as
						&ldquo;{p.location ?? 'not given'}&rdquo;
						{p.placed === 'point' ? '; the town is where its mapped point falls' : p.placed === 'title' ? '; the town is the one its title names' : ''}.
						{p.at ? '' : ' The tracker has not drawn it on its map.'}
					</p>
					<a href='https://betterbarmm.com/contact' className='rule-link shrink-0 font-semibold text-[var(--ink)] sm:ml-auto'>
						Something wrong? Tell us
					</a>
				</div>
			</section>
		</>
	)
}
