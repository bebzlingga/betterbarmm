import type { Metadata } from 'next'
import { CaretLeftIcon, CaretRightIcon, HardHatIcon } from '@phosphor-icons/react/ssr'
import Link from 'next/link'
import { LinkSelect } from '../_components/link-select'
import { Figures, LIST_CARD, Masthead, SearchBox, peso } from '../_components/parts'
import { byAdministration, contractors, mpw } from '../_lib/mpw'

export const metadata: Metadata = {
	title: 'Contractors',
	description: 'Every contractor the Ministry of Public Works names in its tracker: how many projects each has built or is building, for how much, where, and since when.',
	alternates: { canonical: '/contractors' },
}

const PAGE = 40
const SORTS = { projects: 'Most projects', cost: 'Largest total', recent: 'Most recent' } as const
const fold = (s: string) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()

export default async function Contractors({ searchParams }: { searchParams: Promise<{ q?: string; sort?: string; page?: string }> }) {
	const { q = '', sort: s, page: pg } = await searchParams
	const sort = (s && s in SORTS ? s : 'projects') as keyof typeof SORTS
	const terms = fold(q).split(/\s+/).filter(Boolean)
	const sorted = [...contractors].sort((a, b) => (sort === 'cost' ? b.cost - a.cost : sort === 'recent' ? (b.last ?? 0) - (a.last ?? 0) || b.projects.length - a.projects.length : 0))
	// A place among all of them, kept when a search narrows the list; the newest first is an order, not a ranking.
	const rank = new Map(sort === 'recent' ? [] : sorted.map((c, i): [string, number] => [c.slug, i + 1]))
	const list = sorted.filter((c) => terms.every((t) => fold(c.spellings.join(' ')).includes(t)))
	const most = Math.max(...contractors.map((c) => c.projects.length))
	const pages = Math.max(1, Math.ceil(list.length / PAGE))
	const page = Math.min(pages, Math.max(1, Number(pg) || 1))
	const href = (o: Record<string, string | number>) => `/contractors?${new URLSearchParams(Object.entries({ q, sort, ...o }).filter(([k, v]) => v && !(k === 'sort' && v === 'projects') && !(k === 'page' && Number(v) === 1)).map(([k, v]) => [k, String(v)]))}`
	const named = mpw.filter((p) => p.contractor).length
	const top10 = contractors.slice(0, 10).reduce((s, c) => s + c.projects.length, 0)

	return (
		<>
			<Masthead
				kicker='Public works · Contractors'
				name='Who builds them'
				note={`The ${contractors.length.toLocaleString('en-PH')} contractors the Ministry of Public Works names in its tracker, with every project each has built or is building for it: where, for how much, and whether it is finished.`}
			/>

			<Figures
				title='In the tracker'
				note={`The tracker names a contractor for ${named.toLocaleString('en-PH')} of its ${mpw.length.toLocaleString('en-PH')} projects; ${byAdministration.toLocaleString('en-PH')} more were done by a district office itself. A firm filed under several spellings is counted once.`}
				items={[
					{ value: contractors.length.toLocaleString('en-PH'), label: 'Contractors' },
					{ value: peso(contractors.reduce((s, c) => s + c.cost, 0)), label: 'Their projects’ cost' },
					{ value: `${Math.round((top10 / named) * 100)}%`, label: 'Of named projects held by the 10 busiest' },
					{ value: contractors.filter((c) => c.ongoing).length.toLocaleString('en-PH'), label: 'With work ongoing' },
				]}
			/>

			<section className='bb-container bb-section'>
				<form action='/contractors' className='mb-8 flex flex-wrap items-end justify-between gap-3'>
					<SearchBox value={q} placeholder='Find a contractor' />
					{sort !== 'projects' ? <input type='hidden' name='sort' value={sort} /> : null}
					<div className='w-full sm:w-48'>
						<LinkSelect label='Sort' value={href({ page: 1 })} options={Object.entries(SORTS).map(([k, label]): [string, string] => [href({ sort: k, page: 1 }), label])} />
					</div>
				</form>

				<div id='list' className='mb-4 flex scroll-mt-6 flex-wrap items-center justify-between gap-x-6 gap-y-1 text-[0.8125rem] text-[var(--ink-3)]'>
					<p>
						<span className='num font-semibold text-[var(--ink)]'>{list.length.toLocaleString('en-PH')}</span> contractors{q ? ` matching “${q}”` : ''}
					</p>
					<p className='flex items-center gap-4'>
						<span className='flex items-center gap-1.5'>
							<span aria-hidden='true' className='size-2.5 rounded-full bg-[var(--accent)]' />
							Completed
						</span>
						<span className='flex items-center gap-1.5'>
							<span aria-hidden='true' className='size-2.5 rounded-full bg-[color-mix(in_srgb,var(--accent)_30%,var(--paper))]' />
							Ongoing
						</span>
					</p>
				</div>

				<ol className={LIST_CARD}>
					{list.slice((page - 1) * PAGE, page * PAGE).map((c) => (
						<li key={c.slug} className='border-b border-[var(--rule-soft)] last:border-b-0'>
							<Link href={`/contractors/${c.slug}`} className='group grid cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-3 py-5 lg:items-center sm:gap-x-5 lg:grid-cols-[auto_minmax(0,1fr)_20rem_6rem] lg:gap-x-8'>
								<span className='num grid size-9 shrink-0 place-items-center rounded-xl bg-[color-mix(in_srgb,var(--accent)_8%,var(--paper))] text-[0.8125rem] font-bold text-[var(--accent)] sm:size-11 sm:text-[0.9375rem]'>
									{rank.get(c.slug) ?? <HardHatIcon size={22} aria-hidden='true' />}
								</span>
								<span className='min-w-0'>
									<span className='block text-[0.9375rem] font-semibold leading-6 text-[var(--ink)] group-hover:underline'>{c.name}</span>
									<span className='mt-0.5 block text-[0.8125rem] leading-5 text-[var(--ink-3)]'>
										{c.areas.slice(0, 2).join(', ') || 'Place not given'}
										{c.areas.length > 2 ? ` and ${c.areas.length - 2} more` : ''}
										{c.first ? ` · ${c.first === c.last ? c.first : `${c.first} to ${c.last}`}` : ''}
									</span>
								</span>
								<span className='num whitespace-nowrap text-right text-[0.9375rem] font-bold text-[var(--ink)] lg:order-last'>{c.cost ? peso(c.cost) : '—'}</span>
								{/* its projects, on one scale down the page: the longest bar is the contractor with the most */}
								<span className='col-span-2 col-start-2 min-w-0 lg:col-span-1 lg:col-start-auto'>
									<span aria-hidden='true' className='flex h-2 min-w-1 gap-[2px] overflow-hidden rounded-full' style={{ width: `${(c.projects.length / most) * 100}%` }}>
										{c.completed ? <span className='bg-[var(--accent)]' style={{ flex: c.completed }} /> : null}
										{c.ongoing ? <span className='bg-[color-mix(in_srgb,var(--accent)_30%,var(--paper))]' style={{ flex: c.ongoing }} /> : null}
									</span>
									<span className='mt-1.5 block text-[0.75rem] leading-5 text-[var(--ink-3)]'>
										<span className='num font-semibold text-[var(--ink)]'>{c.projects.length.toLocaleString('en-PH')}</span> {c.projects.length === 1 ? 'project' : 'projects'}
										{c.ongoing ? ` · ${c.ongoing.toLocaleString('en-PH')} ongoing` : ' · all completed'}
									</span>
								</span>
							</Link>
						</li>
					))}
					{list.length ? null : <li className='py-10 text-center text-[0.875rem] text-[var(--ink-3)]'>No contractor matches.</li>}
				</ol>

				{pages > 1 ? (
					<nav aria-label='Pages' className='mt-8 flex items-center justify-center gap-3 text-[0.8125rem] text-[var(--ink-3)]'>
						{page > 1 ? (
							<Link href={`${href({ page: page - 1 })}#list`} aria-label='Previous page' className='grid size-10 cursor-pointer place-items-center rounded-full border border-[var(--rule)] hover:border-[var(--ink)]'>
								<CaretLeftIcon size={14} weight='bold' />
							</Link>
						) : null}
						<span className='num'>
							Page {page} of {pages}
						</span>
						{page < pages ? (
							<Link href={`${href({ page: page + 1 })}#list`} aria-label='Next page' className='grid size-10 cursor-pointer place-items-center rounded-full border border-[var(--rule)] hover:border-[var(--ink)]'>
								<CaretRightIcon size={14} weight='bold' />
							</Link>
						) : null}
					</nav>
				) : null}

				<p className='mt-10 text-[0.8125rem] leading-6 text-[var(--ink-3)]'>
					From the Ministry of Public Works&rsquo; tracker, E-BARMM. The tracker types each name by hand, so a firm comes in several spellings; they are joined when their
					letters and digits agree, less a trailing Inc. or Corp. Two firms in a joint venture are counted as the venture. Cost is the tracker&rsquo;s, the contract amount
					where it is given, not what was paid; a cost that looks mis-entered is left out of a firm&rsquo;s total.
				</p>
			</section>
		</>
	)
}
