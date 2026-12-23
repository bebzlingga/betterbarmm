import type { Metadata } from 'next'
import { ArrowSquareOutIcon, CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react/ssr'
import Link from 'next/link'
import { KindTile } from '../_components/kind-icon'
import { LinkSelect } from '../_components/link-select'
import { CARD, LIST_CARD, Masthead, SearchBox, SectionHead, peso } from '../_components/parts'
import { AREA_NAMES, SOURCE_SHORT, officeBySlug, officesData, programGroups, townSlug, type OfficeProject } from '../_lib/offices'
import { Columns, Donut } from '../statistics/charts'

export const metadata: Metadata = {
	title: 'Other offices',
	description: 'Infrastructure the Bangsamoro’s other offices build: MHSD’s housing, the Chief Minister’s KAPYANAN, MILG’s halls, MOH’s health stations, MBHTE’s schools and more, from their own records, bid notices, the budget Acts and news of turnovers.',
	alternates: { canonical: '/offices' },
}

const PAGE = 40
const S = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)', 'var(--s6)']
const n = (x: number) => x.toLocaleString('en-PH')
const short = (v: number) => (v >= 1e9 ? `₱${(v / 1e9).toFixed(1)}B` : v >= 1e6 ? `₱${Math.round(v / 1e6)}M` : `₱${Math.round(v / 1e3)}K`)
const fold = (s: string) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
const STATUS = { completed: 'Completed', ongoing: 'Ongoing', planned: 'Planned' } as const
const LGU = 'https://lgu.betterbarmm.com'

type Search = { office?: string; kind?: string; area?: string; q?: string; page?: string }

export default async function Offices({ searchParams }: { searchParams: Promise<Search> }) {
	const sp = await searchParams
	const { projects, programs, offices } = officesData
	const terms = fold(sp.q ?? '').split(/\s+/).filter(Boolean)
	const list = projects
		.filter((p) => (!sp.office || p.office === sp.office) && (!sp.kind || p.kind === sp.kind) && (!sp.area || p.area === sp.area))
		.filter((p) => !terms.length || terms.every((t) => fold(`${p.title} ${p.town ?? ''} ${p.program ?? ''} ${p.contractor ?? ''} ${officeBySlug.get(p.office)?.short ?? ''}`).includes(t)))
		.sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || (b.cost ?? 0) - (a.cost ?? 0))
	const pages = Math.max(1, Math.ceil(list.length / PAGE))
	const page = Math.min(pages, Math.max(1, Number(sp.page) || 1))
	const href = (o: Partial<Search>) => `/offices?${new URLSearchParams(Object.entries({ ...sp, page: undefined, ...o }).filter((e): e is [string, string] => Boolean(e[1]) && !(e[0] === 'page' && e[1] === '1')))}`

	const byOffice = offices.map((o) => ({ o, ps: projects.filter((p) => p.office === o.slug) })).filter((x) => x.ps.length).sort((a, b) => b.ps.length - a.ps.length)
	const kinds = [...new Set(projects.map((p) => p.kind))].sort((a, b) => projects.filter((p) => p.kind === b).length - projects.filter((p) => p.kind === a).length)
	// the KAPYANAN money the Acts give the Chief Minister's office, a year
	const kapyanan = programs.filter((x) => x.program === 'KAPYANAN' && x.source === 'baa' && x.year && x.cost).sort((a, b) => a.year! - b.year!)

	return (
		<>
			<Masthead
				kicker='Public works · Other offices'
				name='Built by the other offices'
				note={`Not every public work is the Ministry of Public Works’. ${n(projects.length)} projects of ${byOffice.length} other offices: MHSD’s housing, the Chief Minister’s KAPYANAN, MILG’s halls, MOH’s health stations, MBHTE’s schools and more, each from the record that names it.`}
			/>

			<section className='bb-container bb-section'>
				<SectionHead title='Who builds what' note='The offices by the number of projects found, and the money the Acts set aside for the largest program.' />
				<div className='mt-10 grid gap-5 lg:grid-cols-2'>
					<section className={`${CARD} p-5 sm:p-7`}>
						<h3 className='font-[family-name:var(--font-display)] text-[1.1875rem] font-extrabold tracking-[-0.02em] text-[var(--ink)]'>Projects, by office</h3>
						<div className='mt-6'>
							<Donut
								label='Projects by office'
								fmt={n}
								center={[n(projects.length), 'projects']}
								slices={[
									...byOffice.slice(0, 5).map((x, i) => ({ name: x.o.name, value: x.ps.length, color: S[i]!, href: `/offices?office=${x.o.slug}` })),
									{ name: `${byOffice.length - 5} other offices`, value: byOffice.slice(5).reduce((s, x) => s + x.ps.length, 0), color: 'var(--s-rest)', href: undefined },
								]}
							/>
						</div>
					</section>
					<section className={`${CARD} p-5 sm:p-7`}>
						<h3 className='font-[family-name:var(--font-display)] text-[1.1875rem] font-extrabold tracking-[-0.02em] text-[var(--ink)]'>KAPYANAN, a year</h3>
						<p className='mt-1.5 text-[0.8125rem] leading-6 text-[var(--ink-3)]'>Kapayapaan sa Pamayanan: the Chief Minister&rsquo;s program of homes, halls and roads for communities leaving conflict, as each year&rsquo;s Act funds it.</p>
						<div className='mt-6'>
							<Columns label='KAPYANAN appropriations by year' series={[{ name: 'Appropriated', color: 'var(--s1)' }]} fmt={short} data={kapyanan.map((x) => ({ label: `FY ${x.year}`, values: [x.cost!] }))} />
						</div>
					</section>
				</div>
			</section>

			<section className='bb-container bb-section !pt-0'>
				<SectionHead title='The projects' note='Newest first. Each names the record it is from; a project found in two records is listed twice, so costs are not added up.' />
				<div className='mt-10 grid grid-cols-2 items-end gap-3 lg:grid-cols-[minmax(0,1fr)_16rem_11rem_13rem] lg:gap-4'>
					<form action='/offices' className='col-span-full lg:col-span-1'>
						<SearchBox key={sp.q} value={sp.q} placeholder='Project, town, program or contractor' />
						{(['office', 'kind', 'area'] as const).map((k) => (sp[k] ? <input key={k} type='hidden' name={k} value={sp[k]} /> : null))}
					</form>
					<div className='col-span-full lg:col-span-1'>
						<LinkSelect
							label='Office'
							value={href({})}
							options={[[href({ office: undefined }), 'All offices'], ...byOffice.map(({ o }): [string, string] => [href({ office: o.slug }), `${o.short} · ${o.name.replace(/^Ministry of (the )?/, '')}`])]}
						/>
					</div>
					<LinkSelect label='Kind' value={href({})} options={[[href({ kind: undefined }), 'All kinds'], ...kinds.map((k): [string, string] => [href({ kind: k }), k])]} />
					<LinkSelect label='Location' value={href({})} options={[[href({ area: undefined }), 'Everywhere'], ...Object.entries(AREA_NAMES).map(([slug, name]): [string, string] => [href({ area: slug }), name])]} />
				</div>

				<ul id='list' className={`${LIST_CARD} mt-8 scroll-mt-6`}>
					{list.slice((page - 1) * PAGE, page * PAGE).map((p) => (
						<Row key={p.id} p={p} />
					))}
					{list.length ? null : <li className='py-10 text-center text-[0.875rem] text-[var(--ink-3)]'>No project matches.</li>}
				</ul>
				{pages > 1 ? (
					<nav aria-label='Pages' className='mt-8 flex items-center justify-center gap-3 text-[0.8125rem] text-[var(--ink-3)]'>
						{page > 1 ? (
							<Link href={`${href({ page: String(page - 1) })}#list`} aria-label='Previous page' className='grid size-10 cursor-pointer place-items-center rounded-full border border-[var(--rule)] hover:border-[var(--ink)]'>
								<CaretLeftIcon size={14} weight='bold' />
							</Link>
						) : null}
						<span className='num'>
							Page {page} of {pages}
						</span>
						{page < pages ? (
							<Link href={`${href({ page: String(page + 1) })}#list`} aria-label='Next page' className='grid size-10 cursor-pointer place-items-center rounded-full border border-[var(--rule)] hover:border-[var(--ink)]'>
								<CaretRightIcon size={14} weight='bold' />
							</Link>
						) : null}
					</nav>
				) : null}
			</section>

			<section className='bg-[var(--paper-2)]'>
				<div className='bb-container bb-section'>
					<SectionHead title='The programs, in totals' note='Where a record gives only a program’s money or count, not its projects one by one. An amount opens the office’s budget that year, or the story that gives it. Bars compare a program’s own years, not one program with another.' />
					<ul className={`${LIST_CARD} mt-10`}>
						{programGroups.map((g) => (
							<Program key={`${g.office} ${g.name}`} g={g} />
						))}
					</ul>
					<p className='mt-10 text-[0.8125rem] leading-6 text-[var(--ink-3)]'>
						{officesData.sources.map((s, i) => (
							<span key={s.id}>
								{i ? ' · ' : 'From '}
								<a href={s.href} className='rule-link'>
									{SOURCE_SHORT[s.id] ?? s.title}
								</a>
							</span>
						))}
						. A bid notice&rsquo;s amount is the approved budget for the contract; a budget Act&rsquo;s is the appropriation; a story&rsquo;s is the figure it states. Nothing is
						estimated. A project&rsquo;s town is read off its words, so a few may be placed wrong. The Ministry of Public Works&rsquo; own projects are on{' '}
						<Link href='/' className='rule-link'>
							the projects page
						</Link>
						; some KAPYANAN sites it built may be there too. Something wrong?{' '}
						<a href='https://betterbarmm.com/contact' className='rule-link'>
							Tell us
						</a>
						.
					</p>
				</div>
			</section>
		</>
	)
}

/** The columns of the programs' amounts: 2020, the region's first budget, to the newest. */
const FIRST = 2020
const COLUMNS = Math.max(...officesData.programs.map((x) => x.year ?? 0)) - FIRST + 1

/** A program: its name and what the stories say of it, then its amounts, each in its year's column. */
function Program({ g }: { g: (typeof programGroups)[number] }) {
	const o = officeBySlug.get(g.office)
	const top = Math.max(...g.years.map((y) => y.cost ?? 0))
	const [latest, ...earlier] = g.notes
	return (
		<li className='grid gap-x-12 gap-y-5 border-b border-[var(--rule-soft)] py-7 last:border-b-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,39rem)] lg:items-center'>
			<div className={`grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 sm:gap-x-5 ${g.years.length ? '' : 'lg:col-span-full'}`}>
				<KindTile kind={g.kind} />
				<div className='min-w-0'>
					<p className='font-[family-name:var(--font-display)] text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-[var(--accent)]'>
						<span title={o?.name}>{o?.short ?? g.office}</span>
						{g.code ? ` · ${g.code}` : ''}
					</p>
					<h3 className='mt-1 text-[0.9375rem] font-semibold leading-6 text-[var(--ink)]'>{g.name}</h3>
					{latest ? (
						<p className='mt-1 max-w-[70ch] text-[0.75rem] leading-5 text-[var(--ink-3)]'>
							{latest.description}.{' '}
							<a href={latest.href ?? undefined} className='rule-link'>
								{SOURCE_SHORT[latest.source]}
							</a>
							{earlier.map((x, i) => (
								<span key={x.sourceRef}>
									{i ? ', ' : ' · Earlier counts: '}
									<a href={x.href ?? undefined} title={x.description} className='rule-link'>
										{x.description.match(/^As of ([^:]+):/)?.[1] ?? x.year}
									</a>
								</span>
							))}
						</p>
					) : null}
				</div>
			</div>
			{g.years.length ? (
				<ol className='grid grid-cols-4 items-end gap-x-2 gap-y-5 sm:gap-x-3 sm:[grid-template-columns:repeat(var(--n),minmax(0,1fr))] sm:pl-16 lg:pl-0' style={{ '--n': COLUMNS } as React.CSSProperties}>
					{g.years.map((y) => (
						<li key={y.sourceRef} className='sm:[grid-column:var(--col)]' style={{ '--col': y.year ? y.year - FIRST + 1 : 'auto' } as React.CSSProperties}>
							<a href={y.href ?? undefined} title={y.sourceRef} className='group block'>
								{g.years.length > 1 ? <span aria-hidden='true' className='mb-2 block rounded-[3px] bg-[var(--s1)]' style={{ height: Math.max(3, (44 * (y.cost ?? 0)) / top) }} /> : null}
								<span className='num block whitespace-nowrap text-[0.8125rem] font-bold leading-5 text-[var(--ink)] group-hover:underline'>{peso(y.cost ?? 0)}</span>
								<span className='num block text-[0.6875rem] leading-4 text-[var(--ink-3)]'>{y.year}</span>
							</a>
						</li>
					))}
				</ol>
			) : null}
		</li>
	)
}

function Row({ p }: { p: OfficeProject }) {
	const o = officeBySlug.get(p.office)
	const slug = townSlug(p.area, p.town)
	const place = [p.town, p.area ? AREA_NAMES[p.area] : null].filter((v, i, a) => v && a.indexOf(v) === i).join(', ')
	return (
		<li className='grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 border-b border-[var(--rule-soft)] py-6 last:border-b-0 sm:gap-x-5'>
			<KindTile kind={p.kind} />
			<div className='min-w-0'>
				<p className='font-[family-name:var(--font-display)] text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-[var(--accent)]'>
					<span title={o?.name}>{o?.short ?? p.office}</span>
					{p.program ? ` · ${p.program}` : ''} · {p.kind}
					{p.status ? <span className='text-[var(--ink-3)]'> · {STATUS[p.status]}</span> : null}
				</p>
				<p className='mt-1 text-[0.9375rem] font-semibold leading-6 text-[var(--ink)] [overflow-wrap:anywhere]'>
					{p.href ? (
						<a href={p.href} className='hover:underline'>
							{p.title}
						</a>
					) : (
						p.title
					)}
				</p>
				<p className='mt-1 text-[0.75rem] leading-5 text-[var(--ink-3)]'>
					{p.year ? `${p.year} · ` : ''}
					{slug ? (
						<a href={`${LGU}/${p.area}/${slug}`} className='rule-link'>
							{place}
						</a>
					) : (
						place || 'Place not given'
					)}
					{p.units ? ` · ${n(p.units)} units` : ''}
					{p.contractor ? ` · ${p.contractor}` : ''} · {SOURCE_SHORT[p.source] ?? p.source}
					{p.href ? <ArrowSquareOutIcon size={11} className='ml-1 inline align-[-1px]' aria-hidden='true' /> : null}
				</p>
			</div>
			<p className='num whitespace-nowrap text-right text-[0.9375rem] font-bold text-[var(--ink)] sm:pl-11'>{p.cost ? peso(p.cost) : ''}</p>
		</li>
	)
}
