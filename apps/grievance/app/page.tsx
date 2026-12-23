import { ACTIVE_STATUSES, GRIEVANCE_CATEGORIES, GRIEVANCE_STATUSES, createPublicClient, listGrievances, type Grievance } from '@betterbarmm/db'
import { ArrowRightIcon, CaretDownIcon, MagnifyingGlassIcon, MegaphoneIcon, PaperPlaneTiltIcon, PlusIcon, SquaresFourIcon } from '@phosphor-icons/react/ssr'
import type { Metadata } from 'next'
import Link from 'next/link'
import { CATEGORY_ICON, GrievanceCard, GrievanceRow, Masthead, SectionHead } from './_components/parts'
import { FAQ } from './_lib/faq'
import { STEPS } from './_lib/steps'
import { voterHash } from './_lib/voter'
import { AREAS, OFFICES } from './_lib/where'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
	title: { absolute: 'Grievances / BetterBARMM' },
	description: 'What people across the Bangsamoro say is wrong and want fixed, backed by the people it affects, then summed up and forwarded to the office responsible.',
}

/* ============================================================
   The board, in the travel workspace's look (user decision)

   A dark header on a photograph of the region with the search centred
   on it as a white pill, the categories as a bar of glyphs under it,
   then every grievance an editor has let through as rounded cards,
   the most backed of what is still collecting first. Under it, the
   ones lately forwarded to an office, and the road a grievance travels
   on a warm wash. The filters are a plain GET form, so every view is
   a link someone can share.
   ============================================================ */

const SORTS = [
	{ value: 'top', label: 'Most “me too”' },
	{ value: 'new', label: 'Newest' },
	{ value: 'updated', label: 'Recently updated' },
	{ value: 'oldest', label: 'Waiting longest' },
] as const

type Params = { q?: string; category?: string; status?: string; office?: string; area?: string; sort?: string }

/** The status tabs: what still takes "me too"s, then each status, then everything. */
const TABS = [{ value: 'active', label: 'On the board' }, ...GRIEVANCE_STATUSES.filter((s) => s.public).map((s) => ({ value: s.value, label: s.label })), { value: 'all', label: 'All' }]

function filter(list: Grievance[], p: Params) {
	const q = p.q?.trim().toLowerCase()
	return list.filter(
		(g) =>
			(p.status === 'all' ? true : p.status && p.status !== 'active' ? g.status === p.status : ACTIVE_STATUSES.includes(g.status)) &&
			(!p.category || g.category === p.category) &&
			(!p.office || g.office === p.office) &&
			(!p.area || g.area === p.area) &&
			(!q || `${g.title} ${g.details} ${g.town_name ?? ''} ${g.office_name ?? ''} #${g.ref}`.toLowerCase().includes(q)),
	)
}

/** `mine` is left out of the count it sorts by: a row must not jump away from the finger that just pressed it. */
function sort(list: Grievance[], by: string, mine: Set<string>) {
	const time = (iso: string) => Date.parse(iso)
	const others = (g: Grievance) => g.votes - Number(mine.has(g.id))
	return [...list].sort((a, b) =>
		by === 'new' ? time(b.created_at) - time(a.created_at)
		: by === 'updated' ? time(b.updated_at) - time(a.updated_at)
		: by === 'oldest' ? time(a.created_at) - time(b.created_at)
		: others(b) - others(a) || time(b.created_at) - time(a.created_at),
	)
}

/** A link to this view with one filter changed. */
const withParam = (p: Params, key: keyof Params, value: string | null) => {
	const next = new URLSearchParams(Object.entries({ ...p, [key]: value ?? '' }).filter(([, v]) => v) as [string, string][])
	const s = next.toString()
	return s ? `/?${s}#board` : '/#board'
}

const SELECT = 'w-full rounded-full border border-[var(--rule)] bg-[var(--paper)] px-4 py-2.5 text-[0.875rem] text-[var(--ink)]'

export default async function BoardPage({ searchParams }: { searchParams: Promise<Params> }) {
	const p = await searchParams
	const all = await listGrievances()
	const voter = await voterHash()
	const db = voter ? createPublicClient() : null
	const mine = new Set<string>(db ? (((await db.rpc('grievance_my_votes', { p_voter: voter })).data as string[] | null) ?? []) : [])
	const shown = sort(filter(all, p), p.sort ?? 'top', mine)

	const active = all.filter((g) => ACTIVE_STATUSES.includes(g.status)).length
	const forwarded = all.filter((g) => g.status === 'forwarded').sort((a, b) => Date.parse(b.forwarded_at ?? b.updated_at) - Date.parse(a.forwarded_at ?? a.updated_at))
	const counts = Object.fromEntries([['', filter(all, { ...p, category: undefined }).length], ...GRIEVANCE_CATEGORIES.map((c) => [c.value, filter(all, { ...p, category: c.value }).length])])
	const filtered = Boolean(p.q || p.office || p.area)

	return (
		<>
			<Masthead
				center
				kicker={`${active} on the board · ${forwarded.length} forwarded to offices`}
				name='You are not the only one'
				note='Problems people across the region live with, in the open. Find others with the same problem and say “me too”. We sum up what everyone says and forward it to the office responsible.'
			>
				<form method='get' action='/' role='search' className='mx-auto mt-9 w-full max-w-2xl'>
					<span className='flex h-16 items-center gap-3 rounded-full bg-white pl-6 pr-2 text-[#191713] shadow-[0_24px_48px_-24px_rgba(0,0,0,0.7)]'>
						<MagnifyingGlassIcon size={20} className='shrink-0 text-[#5c574c]' aria-hidden='true' />
						<label htmlFor='grievance-search' className='sr-only'>
							Search grievances
						</label>
						<input
							id='grievance-search'
							name='q'
							type='search'
							defaultValue={p.q}
							autoComplete='off'
							placeholder='Search your town, a problem, an office or a #number'
							className='min-w-0 flex-1 bg-transparent text-[1rem] outline-none placeholder:text-[#6d675a] [&::-webkit-search-cancel-button]:hidden'
						/>
						<button type='submit' className='h-12 shrink-0 cursor-pointer rounded-full bg-[#8a2418] px-6 font-[family-name:var(--font-display)] text-[0.875rem] font-semibold text-white transition hover:brightness-110'>
							Search
						</button>
					</span>
				</form>
				<nav aria-label='Ways in' className='mt-6 flex flex-wrap justify-center gap-2'>
					<Link href='/new' className='dv-btn dv-btn-light !px-4 !py-2 !text-[0.8125rem]'>
						<PlusIcon size={14} weight='bold' aria-hidden='true' /> File a grievance
					</Link>
					<Link href='/?status=forwarded#board' className='dv-btn dv-btn-glass !px-4 !py-2 !text-[0.8125rem]'>
						<PaperPlaneTiltIcon size={14} weight='bold' aria-hidden='true' /> Forwarded to offices
					</Link>
				</nav>
			</Masthead>

			{/* ---- The board: filters down the left, the grievances as one list on the right (user decision) ---- */}
			<section id='board' className='bb-container scroll-mt-4 pb-[clamp(4rem,8vw,7rem)] pt-12 lg:pt-16'>
				<div className='grid gap-8 lg:grid-cols-[19.5rem_minmax(0,1fr)] lg:gap-28'>
					{/* The filters: open on a wide screen, folded on a phone. */}
					<aside className='lg:sticky lg:top-6 lg:self-start'>
						<div className='border-y border-[var(--rule)] lg:border-y-0 lg:border-r'>
							{/* A checkbox, as a <details> cannot be open on one screen and folded on another. Its key folds it again once a filter is picked. */}
							<input key={JSON.stringify(p)} id='board-filters' type='checkbox' className='peer sr-only lg:hidden' />
							<label
								htmlFor='board-filters'
								className='flex cursor-pointer items-center justify-between py-4 font-[family-name:var(--font-display)] text-[0.9375rem] font-bold text-[var(--ink)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--accent)] peer-checked:[&_svg]:rotate-180 lg:hidden'
							>
								Filters
								<CaretDownIcon size={16} weight='bold' aria-hidden='true' className='text-[var(--ink-3)]' />
							</label>
							<div className='hidden gap-6 border-t border-[var(--rule)] py-4 peer-checked:grid lg:grid lg:border-0 lg:py-0'>
								<nav aria-label='Status'>
									<p className='text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]'>Status</p>
									<ul className='mt-2 grid gap-0.5'>
										{TABS.map((t) => {
											const current = (p.status ?? 'active') === t.value
											return (
												<li key={t.value}>
													<Link
														href={withParam(p, 'status', t.value === 'active' ? null : t.value)}
														aria-current={current ? 'page' : undefined}
														className={`flex items-center gap-2.5 py-2 pr-10 text-[0.875rem] transition lg:-mr-px lg:border-r-2 ${current ? 'font-semibold text-[var(--ink)] lg:border-[var(--accent)]' : 'text-[var(--ink-2)] hover:text-[var(--ink)] lg:border-transparent'}`}
													>
														<span className='flex-1'>{t.label}</span>
														<span className='num text-[0.75rem]'>{filter(all, { ...p, status: t.value }).length}</span>
													</Link>
												</li>
											)
										})}
									</ul>
								</nav>

								<nav aria-label='Categories'>
									<p className='text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]'>What it is about</p>
									<ul className='mt-2 grid gap-0.5'>
										{[{ value: '', label: 'Everything' }, ...GRIEVANCE_CATEGORIES].map((c) => {
											const Glyph = c.value ? CATEGORY_ICON[c.value]! : SquaresFourIcon
											const on = (p.category ?? '') === c.value
											const n = counts[c.value] ?? 0
											return (
												<li key={c.value || 'all'}>
													<Link
														href={withParam(p, 'category', c.value || null)}
														aria-current={on ? 'page' : undefined}
														className={`flex items-center gap-2.5 py-2 pr-10 text-[0.875rem] transition lg:-mr-px lg:border-r-2 ${on ? 'font-semibold text-[var(--ink)] lg:border-[var(--accent)]' : n ? 'text-[var(--ink-2)] hover:text-[var(--ink)] lg:border-transparent' : 'text-[var(--ink-3)] hover:text-[var(--ink)] lg:border-transparent'}`}
													>
														<Glyph size={17} weight={on ? 'fill' : 'duotone'} className='shrink-0 text-[var(--accent)]' aria-hidden='true' />
														<span className='flex-1'>{c.label}</span>
														<span className='num text-[0.75rem]'>{n}</span>
													</Link>
												</li>
											)
										})}
									</ul>
								</nav>

								<form method='get' className='grid gap-3 border-t border-[var(--rule)] pt-5 lg:pr-10'>
									{p.status ? <input type='hidden' name='status' value={p.status} /> : null}
									{p.category ? <input type='hidden' name='category' value={p.category} /> : null}
									{p.q ? <input type='hidden' name='q' value={p.q} /> : null}
									<label className='grid gap-1'>
										<span className='px-1 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]'>Where</span>
										<select name='area' defaultValue={p.area ?? ''} className={SELECT}>
											<option value=''>Everywhere</option>
											{AREAS.map((a) => (
												<option key={a.slug} value={a.slug}>
													{a.name}
												</option>
											))}
										</select>
									</label>
									<label className='grid gap-1'>
										<span className='px-1 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]'>Office</span>
										<select name='office' defaultValue={p.office ?? ''} className={SELECT}>
											<option value=''>Any office</option>
											{OFFICES.map((o) => (
												<option key={o.slug} value={o.slug}>
													{o.acronym ?? o.name}
												</option>
											))}
										</select>
									</label>
									<label className='grid gap-1'>
										<span className='px-1 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]'>Order</span>
										<select name='sort' defaultValue={p.sort ?? 'top'} className={SELECT}>
											{SORTS.map((s) => (
												<option key={s.value} value={s.value}>
													{s.label}
												</option>
											))}
										</select>
									</label>
									<button type='submit' className='dv-btn mt-1 justify-center bg-[var(--accent-fill)] !py-2.5 text-white'>
										Show
									</button>
								</form>
							</div>
						</div>
					</aside>

					{/* The grievances, as one list. */}
					<div className='min-w-0'>
						<div className='flex flex-wrap items-baseline justify-between gap-3 px-1'>
							<p className='text-[0.875rem] text-[var(--ink-3)]'>
								<strong className='num text-[var(--ink)]'>{shown.length}</strong> {shown.length === 1 ? 'grievance' : 'grievances'}
								{p.q ? ` matching “${p.q}”` : ''}
							</p>
							{filtered ? (
								<Link href={withParam({ status: p.status, category: p.category, sort: p.sort }, 'q', null)} className='text-[0.875rem] font-semibold text-[var(--ink-2)] hover:text-[var(--accent)]'>
									Clear the search and filters
								</Link>
							) : null}
						</div>
						{shown.length ? (
							<ul className='mt-3 divide-y divide-[var(--rule)] border-y border-[var(--rule)]'>
								{shown.map((g) => (
									<li key={g.id}>
										<GrievanceRow g={g} voted={mine.has(g.id)} />
									</li>
								))}
							</ul>
						) : (
							<div className='tv-wash mt-3 rounded-[var(--dv-r)] p-12 text-center'>
								<MegaphoneIcon size={40} weight='duotone' className='mx-auto text-[var(--accent)]' aria-hidden='true' />
								<p className='mt-4 font-[family-name:var(--font-display)] text-[1.375rem] font-bold text-[var(--ink)]'>{all.length ? 'Nothing here matches.' : 'No grievances on the board yet.'}</p>
								<p className='mx-auto mt-2 max-w-md text-[0.9375rem] leading-7 text-[var(--ink-3)]'>
									{all.length ? 'Try another status, place or office, or clear the search.' : 'Something wrong where you live that an office should know about? File it, and once an editor has read it, it goes up here for others to say “me too”.'}
								</p>
								<Link href='/new' className='dv-btn mt-6 bg-[var(--accent-fill)] text-white'>
									<PlusIcon size={16} weight='bold' aria-hidden='true' /> File a grievance
								</Link>
							</div>
						)}
					</div>
				</div>
			</section>

			{/* ---- Lately forwarded: a grid of three (user decision) ---- */}
			{forwarded.length ? (
				<section className='tv-wash'>
					<div className='bb-container dv-rail-section'>
						<SectionHead title='Lately forwarded' note='Summed up and sent to the office responsible. What happens next is up to that office; if it replies, the reply goes on the page.' />
						<ul className='mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3'>
							{forwarded.slice(0, 3).map((g) => (
								<li key={g.id}>
									<GrievanceCard g={g} voted={mine.has(g.id)} compact />
								</li>
							))}
						</ul>
						<div className='mt-6 flex justify-end text-[0.875rem]'>
							<Link href='/?status=forwarded#board' className='inline-flex items-center gap-2 font-semibold text-[var(--ink-2)] transition hover:text-[var(--accent)]'>
								Every forwarded grievance <ArrowRightIcon size={14} weight='bold' aria-hidden='true' />
							</Link>
						</div>
					</div>
				</section>
			) : null}

			{/* ---- The road a grievance travels ---- */}
			<section className='dv-section bb-container'>
				<SectionHead title='From filed to forwarded' note='What we do with a grievance, and where our part ends: we collect, sum up and send. We do not fix.' />
				<ol className='mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
					{STEPS.map(({ icon: Glyph, title, note }, i) => (
						<li key={title} className='tv-card'>
							<span className='flex items-center justify-between'>
								<span className='grid size-12 place-items-center rounded-2xl bg-[var(--accent-fill)] text-white'>
									<Glyph size={24} weight='fill' aria-hidden='true' />
								</span>
								<span className='num font-[family-name:var(--font-display)] text-[2rem] font-extrabold text-[var(--ink-display)]'>{String(i + 1).padStart(2, '0')}</span>
							</span>
							<span className='mt-5 block font-[family-name:var(--font-display)] text-[1.125rem] font-bold text-[var(--ink)]'>{title}</span>
							<span className='mt-1.5 block text-[0.875rem] leading-relaxed text-[var(--ink-3)]'>{note}</span>
						</li>
					))}
				</ol>
			</section>
			{/* ---- Questions (user decision: redesigned again): centred, two columns of question and answer, no boxes. On white:
			    the footer's ask band is warm, and two warm bands run together. ---- */}
			<section className='border-t border-[var(--rule)]'>
				<div className='bb-container dv-section'>
					<div className='mx-auto max-w-2xl text-center'>
						<h2 className='dv-title'>Questions people ask</h2>
						<p className='mx-auto mt-3 text-[0.9375rem] leading-7 text-[var(--ink-3)]'>Before they file, and before they say “me too”.</p>
					</div>
					<dl className='mx-auto mt-14 grid max-w-5xl gap-x-16 gap-y-10 md:grid-cols-2'>
						{FAQ.map(([q, a]) => (
							<div key={q} className='flex gap-4'>
								<span aria-hidden='true' className='grid size-8 shrink-0 place-items-center rounded-full bg-[var(--accent-fill)] font-[family-name:var(--font-display)] text-[0.8125rem] font-bold text-white'>
									Q
								</span>
								<div>
									<dt className='font-[family-name:var(--font-display)] text-[1.0625rem] font-bold leading-snug text-[var(--ink)]'>{q}</dt>
									<dd className='mt-2 text-[0.9375rem] leading-7 text-[var(--ink-2)]'>{a}</dd>
								</div>
							</div>
						))}
					</dl>
					<p className='mt-14 text-center text-[0.9375rem] text-[var(--ink-2)]'>
						Still have a question?{' '}
						<a href='mailto:support@betterbarmm.com' className='font-semibold text-[var(--accent)] underline-offset-4 hover:underline'>
							Email us
						</a>
					</p>
				</div>
			</section>
		</>
	)
}
