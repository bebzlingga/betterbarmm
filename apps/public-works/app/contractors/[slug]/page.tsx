import type { Metadata } from 'next'
import { ArrowUpRightIcon, DotsThreeCircleIcon, FileTextIcon } from '@phosphor-icons/react/ssr'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { KIND_ICON, KindTile } from '../../_components/kind-icon'
import { Figures, Masthead, peso } from '../../_components/parts'
import { STATUS, contractorBySlug } from '../../_lib/mpw'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
	const c = contractorBySlug.get((await params).slug)
	if (!c) return { title: 'Not found' }
	return {
		title: c.name,
		description: `${c.name}: ${c.projects.length} Ministry of Public Works projects in the tracker${c.first ? `, ${c.first} to ${c.last}` : ''}, ${peso(c.cost)} in all, ${c.completed} completed and ${c.ongoing} ongoing.`,
		alternates: { canonical: `/contractors/${c.slug}` },
	}
}

const LGU = 'https://lgu.betterbarmm.com'

export default async function ContractorPage({ params }: { params: Promise<{ slug: string }> }) {
	const c = contractorBySlug.get((await params).slug)
	if (!c) notFound()
	const years = [...new Set(c.projects.map((p) => p.year).filter((y): y is number => y != null))].sort()
	const odd = c.projects.filter((p) => p.costNote).length
	const top = c.kinds[0]?.[1] ?? 1
	// Every year from its first to its last, a year with none as nought, so the bars keep their spacing.
	const span = years.length ? Array.from({ length: years.at(-1)! - years[0]! + 1 }, (_, i) => years[0]! + i) : []
	const of = (y: number) => c.projects.filter((p) => p.year === y)
	const costNote = `As the tracker gives it: cost is the contract amount where one is given, not what was paid.${odd ? ` ${odd === 1 ? 'One cost that looks mis-entered is' : `${odd} costs that look mis-entered are`} left out of the total.` : ''}`
	// A year's projects together, newest year first; a project with no year last.
	const byYear = [...Map.groupBy(c.projects, (p) => p.year ?? null)].sort(([x], [y]) => (y ?? -1) - (x ?? -1))
	// Each municipality once, with how many of its projects are there, the most first.
	const towns = [...Map.groupBy(c.projects.filter((p) => p.town && p.area), (p) => `${p.area}/${p.town!.slug}`)]
		.map(([key, ps]) => ({ key, p: ps[0]!, n: ps.length }))
		.sort((x, y) => y.n - x.n)

	return (
		<>
			<Masthead
				kicker='Contractor'
				name={c.name}
				stacked
				note={`${c.projects.length.toLocaleString('en-PH')} projects for the Ministry of Public Works${c.first ? `, funded ${c.first === c.last ? `in ${c.first}` : `${c.first} to ${c.last}`}` : ''}, in ${c.areas.join(', ') || 'places not given'}.`}
			>
				{c.supplier ? (
					<a
						href={c.supplier}
						className='group mt-9 inline-flex h-12 items-center gap-3 rounded-full bg-white pl-1.5 pr-5 text-[0.9375rem] font-semibold text-[#6b1a11] no-underline shadow-[0_8px_24px_-12px_rgba(0,0,0,0.5)] transition hover:bg-[#fff4e6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'
					>
						<span className='grid size-9 place-items-center rounded-full bg-[#8a2418] text-white'>
							<FileTextIcon size={18} weight='duotone' aria-hidden='true' />
						</span>
						Its contracts on PhilGEPS
						<ArrowUpRightIcon size={15} weight='bold' aria-hidden='true' className='transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5' />
					</a>
				) : null}
			</Masthead>

			{/* Its work: the four figures, each with its bars a year over it, as the front page's (user decision: the
			   figures and the year chart as one, below the header, not in it). */}
			<Figures
				title='Its work'
				note={costNote}
				years={span.length > 1 ? span : undefined}
				items={[
					{ value: c.projects.length.toLocaleString('en-PH'), label: 'Projects', series: span.map((y) => of(y).length) },
					{ value: c.cost ? peso(c.cost) : '\u2014', label: 'Cost', series: span.map((y) => of(y).reduce((n, p) => n + (p.costNote ? 0 : p.cost), 0)) },
					{ value: c.completed.toLocaleString('en-PH'), label: 'Completed', series: span.map((y) => of(y).filter((p) => p.status === 'completed').length) },
					{ value: c.ongoing.toLocaleString('en-PH'), label: 'Ongoing', series: span.map((y) => of(y).filter((p) => p.status === 'ongoing').length) },
				]}
			/>

			<section className='bb-container bb-section'>
				<div className='grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14'>
					<div className='min-w-0'>
						<h2 className='text-[1.375rem] font-extrabold tracking-[-0.03em] text-[var(--ink)]'>Its projects</h2>
						<p className='mt-2 text-[0.875rem] leading-6 text-[var(--ink-3)]'>By the year they were funded, the newest first.</p>
						{/* A card a year, its count and cost in the head, its projects ruled off inside: the list reads in
						   years rather than as one long run of boxes. */}
						<div className='mt-6 space-y-6'>
							{byYear.map(([year, ps]) => (
								<section key={year ?? 'none'} className='overflow-hidden rounded-[var(--dv-r)] border border-[var(--rule)] bg-[var(--paper)]'>
									<header className='flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-[var(--rule-soft)] bg-[var(--paper-2)] px-5 py-3 sm:px-6'>
										<h3 className='num font-[family-name:var(--font-display)] text-[1.125rem] font-extrabold tracking-[-0.02em] text-[var(--ink)]'>{year ?? 'Year not given'}</h3>
										<p className='text-[0.8125rem] text-[var(--ink-3)]'>
											<span className='num font-semibold text-[var(--ink)]'>{ps.length.toLocaleString('en-PH')}</span> {ps.length === 1 ? 'project' : 'projects'} ·{' '}
											<span className='num font-semibold text-[var(--ink)]'>{peso(ps.reduce((n, p) => n + (p.costNote ? 0 : p.cost), 0))}</span>
										</p>
									</header>
									<ul className='divide-y divide-[var(--rule-soft)] px-5 sm:px-6'>
										{ps.map((p) => (
											<li key={p.id}>
												<Link href={`/projects/${p.id}`} className='group grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 py-4 no-underline sm:gap-x-4'>
													<KindTile kind={p.kind} />
													<span className='min-w-0'>
														<span className='block font-[family-name:var(--font-display)] text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-[var(--ink-3)]'>
															{p.kind} · <span className={p.status === 'ongoing' ? 'text-[var(--accent)]' : ''}>{STATUS[p.status]}</span>
														</span>
														<span className='mt-1 block text-[0.9375rem] font-semibold leading-6 text-[var(--ink)] group-hover:underline group-hover:decoration-[var(--rule)] group-hover:underline-offset-4'>{p.title}</span>
														<span className='mt-1 block text-[0.75rem] leading-5 text-[var(--ink-3)]'>
															{[p.town?.name ?? p.townName, p.areaName].filter(Boolean).join(', ') || 'Place not given'}
															{p.photos ? ` · ${p.photos.toLocaleString('en-PH')} photos` : ''}
														</span>
													</span>
													<span className='num whitespace-nowrap text-right text-[0.9375rem] font-bold text-[var(--ink)]'>
														{peso(p.cost)}
														{p.costNote ? <span className='block text-[0.6875rem] font-semibold text-[var(--accent)]'>looks mis-entered</span> : null}
													</span>
												</Link>
											</li>
										))}
									</ul>
								</section>
							))}
						</div>
					</div>

					{/* The side stays in view down a long list. */}
					<aside className='space-y-6 self-start lg:sticky lg:top-[calc(var(--sticky-top)+1.5rem)]'>
						<div className='rounded-[var(--dv-r)] border border-[var(--rule)] bg-[var(--paper)] p-5 sm:p-6'>
							<h2 className='text-[1rem] font-bold text-[var(--ink)]'>What it builds</h2>
							<ul className='mt-4 space-y-3.5'>
								{c.kinds.map(([k, n]) => {
									const Glyph = KIND_ICON[k] ?? DotsThreeCircleIcon
									return (
									<li key={k} className='text-[0.8125rem]'>
										<span className='flex items-center gap-2.5 text-[var(--ink-2)]'>
											<Glyph size={16} weight='duotone' aria-hidden='true' className='shrink-0 text-[var(--accent)]' />
											<span className='flex-1'>{k}</span>
											<span className='num font-semibold text-[var(--ink)]'>{n}</span>
										</span>
										<span className='mt-1.5 block h-1.5 rounded-full bg-[var(--paper-3)]'>
											<span className='block h-full rounded-full bg-[var(--accent-fill)]' style={{ width: `${(n / top) * 100}%` }} />
										</span>
									</li>
									)
								})}
							</ul>
						</div>
						<div className='rounded-[var(--dv-r)] border border-[var(--rule)] bg-[var(--paper)] p-5 sm:p-6'>
							<h2 className='text-[1rem] font-bold text-[var(--ink)]'>Where</h2>
							<ul className='mt-4 flex flex-wrap gap-2'>
								{towns.map(({ key, p, n }) => (
									<li key={key}>
										<a
											href={`${LGU}/${p.area}/${p.town!.slug}`}
											className='inline-flex items-center gap-1.5 rounded-full border border-[var(--rule)] px-3 py-1 text-[0.8125rem] font-semibold text-[var(--ink)] no-underline transition hover:border-[color-mix(in_srgb,var(--ink)_45%,var(--rule))]'
										>
											{p.town!.name}
											<span className='num font-normal text-[var(--ink-3)]'>{n}</span>
										</a>
									</li>
								))}
							</ul>
							{c.areas.length ? <p className='mt-4 text-[0.75rem] leading-5 text-[var(--ink-3)]'>In {c.areas.join(', ')}. The number is its projects there.</p> : null}
						</div>
						{c.spellings.length > 1 ? (
							<p className='px-1 text-[0.75rem] leading-5 text-[var(--ink-3)]'>
								Filed in the tracker as {c.spellings.map((s) => `\u201c${s}\u201d`).join(', ')}, counted here as one.
							</p>
						) : null}
					</aside>
				</div>
			</section>
		</>
	)
}
