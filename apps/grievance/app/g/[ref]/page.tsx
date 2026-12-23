import { ACTIVE_STATUSES, createPublicClient, getGrievance, grievancePosterLabel, grievanceStatusLabel, listGrievances, type GrievanceStatus } from '@betterbarmm/db'
import { ArrowRightIcon, BuildingsIcon, CalendarBlankIcon, ChatCircleIcon, CheckIcon, FacebookLogoIcon, MapPinIcon, PaperPlaneTiltIcon, SealCheckIcon, UserIcon } from '@phosphor-icons/react/ssr'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CategoryChip, GrievanceCard, Masthead, STATUS_TONE, StatusChip, ago, longDate, placeLine } from '../../_components/parts'
import { Rail } from '../../_components/rail'
import { VoteButton } from '../../_components/vote-button'
import { voterHash } from '../../_lib/voter'
import { CommentForm } from './comment-form'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ ref: string }> }): Promise<Metadata> {
	const found = await getGrievance(Number((await params).ref))
	if (!found) return { title: 'Grievance not found' }
	const { grievance: g } = found
	return { title: `#${g.ref} ${g.title}`, description: g.details.slice(0, 200) }
}

/* ============================================================
   One grievance, in the travel workspace's look (user decision): its
   title on the crimson, its vote and the way to share it there too;
   then the editors' summary once there is one, what it says, the road
   it has travelled as a timeline, its comments, and others like it as a rail.
   ============================================================ */

/* The road a grievance travels, in order. Closed leaves it at any point. */
const STEPS: { status: GrievanceStatus; label: string }[] = [
	{ status: 'open', label: 'Collecting' },
	{ status: 'summarized', label: 'Summarized' },
	{ status: 'forwarded', label: 'Forwarded to the office' },
]

/* Each move, as its timeline says it. */
const MOVED: Partial<Record<GrievanceStatus, string>> = { open: 'Put on the board', summarized: 'Summed up', forwarded: 'Forwarded to the office responsible', closed: 'Closed' }

const DAYS = (from: string) => Math.max(1, Math.round((Date.now() - Date.parse(from)) / 86_400_000))

export default async function GrievancePage({ params }: { params: Promise<{ ref: string }> }) {
	const ref = Number((await params).ref)
	const found = await getGrievance(ref)
	if (!found) notFound()
	const { grievance: g, events, comments, photos } = found

	const voter = await voterHash()
	const db = voter ? createPublicClient() : null
	const mine = db ? (((await db.rpc('grievance_my_votes', { p_voter: voter })).data as string[] | null) ?? []) : []
	const open = ACTIVE_STATUSES.includes(g.status)

	// Others like it: the most upvoted in the same category, the same province first.
	const others = (await listGrievances()).filter((o) => o.id !== g.id)
	const related = others
		.filter((o) => o.category === g.category)
		.sort((a, b) => Number(b.area === g.area) - Number(a.area === g.area) || b.votes - a.votes)
		.slice(0, 8)
	const original = g.duplicate_of ? others.find((o) => o.id === g.duplicate_of) : undefined

	const reached = STEPS.findIndex((s) => s.status === g.status)
	const place = placeLine(g)
	const url = `https://grievance.betterbarmm.com/g/${g.ref}`

	// The editors' summary, as sent to the office: the latest move to summarized. It leads the page, so the timeline only notes it.
	const summary = events.filter((e) => e.kind === 'status' && e.status === 'summarized' && e.body).at(-1)

	// The timeline: filed and put on the board, then every move and reply.
	const timeline = [
		{ id: 'filed', at: g.created_at, title: 'Filed', body: '', official: false, author: g.public_name || 'Anonymous', status: null as GrievanceStatus | null },
		...(g.reviewed_at && !events.some((e) => e.kind === 'status' && e.status === 'open')
			? [{ id: 'board', at: g.reviewed_at, title: 'Put on the board', body: '', official: false, author: 'BetterBARMM editors', status: 'open' as GrievanceStatus }]
			: []),
		...events.map((e) => ({
			id: e.id,
			at: e.created_at,
			title: e.kind === 'status' && e.status ? (MOVED[e.status] ?? grievanceStatusLabel(e.status)) : e.official ? `${e.author_name} replied` : 'Update',
			body: e.id === summary?.id ? '' : e.body,
			official: e.official,
			author: e.author_name,
			status: e.status,
		})),
	].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))

	return (
		<article>
			<Masthead
				small
				kicker={
					<Link href='/' className='hover:text-white'>
						{(g.kind ?? 'grievance').replace(/^\w/, (c) => c.toUpperCase())} #{g.ref}
					</Link>
				}
				aside={
					<span className='flex flex-wrap gap-2'>
						<StatusChip status={g.status} dark />
						<CategoryChip category={g.category} dark />
					</span>
				}
				name={g.title}
			>
				<div className='mt-6 flex flex-wrap gap-2'>
					{place ? (
						<Link href={`/?area=${g.area}&status=all#board`} className='dv-chip !px-3 !py-1.5'>
							<MapPinIcon size={14} weight='bold' aria-hidden='true' /> {place}
						</Link>
					) : null}
					{g.office_name ? (
						<Link href={`/?office=${g.office}&status=all#board`} className='dv-chip !px-3 !py-1.5'>
							<BuildingsIcon size={14} weight='bold' aria-hidden='true' /> {g.office_name}
						</Link>
					) : null}
					<span className='dv-chip !px-3 !py-1.5'>
						<UserIcon size={14} weight='bold' aria-hidden='true' /> {g.public_name || 'Anonymous'}, {grievancePosterLabel(g.poster).toLowerCase()}
					</span>
					<span className='dv-chip !px-3 !py-1.5'>
						<CalendarBlankIcon size={14} weight='bold' aria-hidden='true' /> {longDate(g.created_at)}
					</span>
				</div>
				<div className='mt-8 flex flex-wrap items-center gap-3'>
					<VoteButton id={g.id} votes={g.votes} voted={mine.includes(g.id)} open={open} large />
					<div className='flex flex-col gap-2'>
						<p className='text-[0.875rem] text-white/80'>{open ? 'Same problem where you are? Say “me too”.' : 'Closed: no longer taking “me too”.'}</p>
						<div className='flex flex-wrap gap-2'>
							<a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target='_blank' rel='noreferrer' className='dv-btn dv-btn-glass !px-4 !py-2.5 !text-[0.875rem]'>
								<FacebookLogoIcon size={16} weight='fill' aria-hidden='true' /> Share
							</a>
						</div>
					</div>
				</div>
			</Masthead>

			<div className='bb-container grid gap-14 py-[clamp(3.5rem,7vw,6rem)] lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-20'>
				<div className='min-w-0'>
					{original ? (
						<p className='tv-wash mb-8 rounded-[var(--dv-r)] p-5 text-[0.9375rem] leading-7 text-[var(--ink-2)]'>
							Closed as the same as{' '}
							<Link href={`/g/${original.ref}`} className='font-semibold text-[var(--accent)] underline-offset-4 hover:underline'>
								#{original.ref} {original.title}
							</Link>
							. Every “me too” said here is counted there, so there is no need to say it twice.
						</p>
					) : null}

					{summary ? (
						<section aria-labelledby='summary' className='mb-10 rounded-[var(--dv-r)] border border-[var(--rule)] bg-[var(--paper-2)] p-5 sm:p-7'>
							<h2 id='summary' className='font-[family-name:var(--font-display)] text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-[var(--accent)]'>
								What people say, summed up
							</h2>
							<p className='mt-3 whitespace-pre-line text-[1rem] leading-7 text-[var(--ink)]'>{summary.body}</p>
							<p className='mt-4 text-[0.75rem] text-[var(--ink-3)]'>
								{summary.author_name} · {longDate(summary.created_at)}
								{g.status === 'forwarded' ? ' · sent to the office responsible' : ''}
							</p>
						</section>
					) : null}

					<div className='whitespace-pre-line text-[1.125rem] leading-8 text-[var(--ink)]'>{g.details}</div>

					{/* The photos sent with it, each opening full size. */}
					{photos.length ? (
						<ul className='mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3'>
							{photos.map((src, i) => (
								<li key={src}>
									<a href={src} target='_blank' rel='noreferrer' className='group block aspect-[4/3] overflow-hidden rounded-[var(--dv-r)] ring-1 ring-[var(--rule)]'>
										{/* eslint-disable-next-line @next/next/no-img-element */}
										<img src={src} alt={`Photo ${i + 1} sent with this ${g.kind ?? 'grievance'}`} loading='lazy' className='size-full object-cover lg:transition lg:duration-500 lg:group-hover:scale-[1.03]' />
									</a>
								</li>
							))}
						</ul>
					) : null}

					{/* ---- Timeline ---- */}
					<h2 className='dv-title mt-16'>What has happened</h2>
					<ol className='mt-8 grid gap-4'>
						{timeline.map((t, i) => (
							<li key={t.id} className='relative flex gap-4'>
								{/* The thread through the entries, and each one's dot in its status's colour. */}
								{i < timeline.length - 1 ? <span aria-hidden='true' className='absolute left-[1.1875rem] top-11 -bottom-4 w-0.5 bg-[var(--rule)]' /> : null}
								<span
									aria-hidden='true'
									className='relative grid size-10 shrink-0 place-items-center rounded-full text-white'
									style={{ background: t.official ? '#2f855a' : t.status ? STATUS_TONE[t.status] : 'var(--ink-3)' }}
								>
									{t.official ? <SealCheckIcon size={18} weight='fill' /> : t.status === 'forwarded' ? <PaperPlaneTiltIcon size={18} weight='fill' /> : <span className='size-2 rounded-full bg-white' />}
								</span>
								<div className={`min-w-0 flex-1 ${t.body ? 'tv-card !p-5' : 'pt-2'} ${t.official ? '!border-[color-mix(in_srgb,#2f855a_40%,var(--rule))]' : ''}`}>
									<p className='text-[0.9375rem] font-bold text-[var(--ink)]'>
										{t.title}
										{t.official ? (
											<span className='ml-2 inline-flex items-center gap-1 rounded-full bg-[color-mix(in_srgb,#2f855a_12%,var(--paper))] px-2 py-0.5 align-middle text-[0.6875rem] font-semibold text-[#2f855a]'>
												Official
											</span>
										) : null}
									</p>
									<p className='mt-0.5 text-[0.75rem] text-[var(--ink-3)]'>
										{t.author} · {longDate(t.at)}
									</p>
									{t.body ? <p className='mt-3 whitespace-pre-line text-[0.9375rem] leading-7 text-[var(--ink-2)]'>{t.body}</p> : null}
								</div>
							</li>
						))}
					</ol>

					{/* ---- Comments ---- */}
					<h2 className='dv-title mt-16'>
						Comments <span className='num text-[var(--ink-3)]'>{comments.length}</span>
					</h2>
					{comments.length ? (
						<ul className='mt-8 grid gap-3'>
							{comments.map((c) => (
								<li key={c.id} className='tv-card !flex-row gap-4 !p-5'>
									<span aria-hidden='true' className='grid size-10 shrink-0 place-items-center rounded-full bg-[color-mix(in_srgb,var(--accent)_10%,var(--paper))] font-[family-name:var(--font-display)] text-[0.875rem] font-bold text-[var(--accent)]'>
										{(c.public_name || 'A').slice(0, 1).toUpperCase()}
									</span>
									<div className='min-w-0'>
										<p className='text-[0.875rem] font-semibold text-[var(--ink)]'>
											{c.public_name || 'Anonymous'} <span className='font-normal text-[var(--ink-3)]'>· {ago(c.created_at)}</span>
										</p>
										<p className='mt-1.5 whitespace-pre-line text-[0.9375rem] leading-7 text-[var(--ink-2)]'>{c.body}</p>
									</div>
								</li>
							))}
						</ul>
					) : (
						<p className='mt-4 inline-flex items-center gap-2 text-[0.9375rem] text-[var(--ink-3)]'>
							<ChatCircleIcon size={18} weight='duotone' aria-hidden='true' /> No comments yet. Is it the same where you are? Say so.
						</p>
					)}
					<div className='tv-wash mt-8 rounded-[var(--dv-r)] p-5 sm:p-6'>
						<CommentForm grievance={g.id} />
					</div>
				</div>

				{/* ---- Where it stands ---- */}
				<aside className='lg:sticky lg:top-6 lg:self-start'>
					<div className='tv-card'>
						<p className='font-[family-name:var(--font-display)] text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-[var(--accent)]'>Where it stands</p>
						{g.status === 'closed' ? (
							<p className='mt-4 text-[0.9375rem] leading-7 text-[var(--ink-2)]'>{original ? `Closed as a repeat of #${original.ref}, which carries on from here.` : 'Closed: no longer collecting. The timeline says why.'}</p>
						) : (
							<ol className='mt-5 grid gap-0'>
								{STEPS.map((s, i) => {
									const done = i <= reached
									return (
										<li key={s.status} className='relative flex items-center gap-3 pb-5 last:pb-0'>
											{i < STEPS.length - 1 ? (
												<span aria-hidden='true' className='absolute left-[0.9375rem] top-8 h-[calc(100%-2rem)] w-0.5' style={{ background: i < reached ? STATUS_TONE[STEPS[i + 1]!.status] : 'var(--rule)' }} />
											) : null}
											<span
												className={`relative grid size-8 shrink-0 place-items-center rounded-full border-2 ${done ? 'text-white' : 'border-[var(--rule)] bg-[var(--paper)] text-[var(--ink-3)]'}`}
												style={done ? { background: STATUS_TONE[s.status], borderColor: STATUS_TONE[s.status] } : undefined}
											>
												{done ? <CheckIcon size={14} weight='bold' aria-hidden='true' /> : <span className='num text-[0.75rem] font-bold'>{i + 1}</span>}
											</span>
											<span className={`text-[0.9375rem] ${i === reached ? 'font-bold text-[var(--ink)]' : done ? 'text-[var(--ink-2)]' : 'text-[var(--ink-3)]'}`}>{s.label}</span>
										</li>
									)
								})}
							</ol>
						)}
						<dl className='mt-6 grid grid-cols-2 gap-4 border-t border-[var(--rule)] pt-5'>
							<div>
								<dd className='num font-[family-name:var(--font-display)] text-[1.75rem] font-extrabold leading-none text-[var(--ink)]'>{g.votes}</dd>
								<dt className='mt-1.5 text-[0.75rem] text-[var(--ink-3)]'>Said “me too”</dt>
							</div>
							<div>
								<dd className='num font-[family-name:var(--font-display)] text-[1.75rem] font-extrabold leading-none text-[var(--ink)]'>
									{g.places || DAYS(g.created_at)}
								</dd>
								<dt className='mt-1.5 text-[0.75rem] text-[var(--ink-3)]'>{g.places ? (g.places === 1 ? 'Place they are from' : 'Places they are from') : 'Days since filed'}</dt>
							</div>
						</dl>
						<p className='mt-4 text-[0.8125rem] leading-6 text-[var(--ink-3)]'>Last update {ago(g.updated_at)}. BetterBARMM collects and forwards; acting on it is up to the office.</p>
					</div>
				</aside>
			</div>

			{related.length ? (
				<Rail
					title='Others with the same problem'
					className='tv-wash'
					more={
						<Link href={`/?category=${g.category}&status=all#board`} className='inline-flex items-center gap-2 font-semibold text-[var(--ink-2)] transition hover:text-[var(--accent)]'>
							Every one in this category <ArrowRightIcon size={14} weight='bold' aria-hidden='true' />
						</Link>
					}
				>
					{related.map((o) => (
						<li key={o.id} className='gv-rail-card'>
							<GrievanceCard g={o} voted={mine.includes(o.id)} compact />
						</li>
					))}
				</Rail>
			) : null}
		</article>
	)
}
