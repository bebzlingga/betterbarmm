import { ArrowUpRightIcon, BuildingsIcon, CoinsIcon, ScrollIcon, ShoppingCartIcon, XIcon } from '@phosphor-icons/react/ssr'
import { HonestBand } from '../_components/honest-band'
import type { Metadata } from 'next'
import { pageMeta } from '../_lib/seo'
import Link from 'next/link'
import { EXPLAINER_CATEGORIES } from '@betterbarmm/db'
import { listExplainers } from '../_lib/explainers'
import { Masthead } from '../_components/masthead'
import { SiteHeader } from '../_components/site-header'
import { GUIDES } from './guides'
import { GuideMotif } from './motif'
import { ExplainerCard } from '../_components/explainer-card'

export const metadata: Metadata = pageMeta({
	title: 'Explainers',
	description:
		'Plain-language explainers on how government works, in the Bangsamoro and beyond: laws, budgets, elections, procurement and local government.',
	path: '/explainers',
})

// New and edited explainers appear within a minute of being published in the admin.
export const revalidate = 60

export default async function ExplainersPage({
	searchParams,
}: {
	searchParams: Promise<{ category?: string; tag?: string }>
}) {
	const { category, tag } = await searchParams
	const all = await listExplainers()
	const shown = all.filter(
		(e) => (!category || e.category === category) && (!tag || e.tags.includes(tag)),
	)

	// Only the categories and tags that actually have something under them; tags most-used first.
	const categories = EXPLAINER_CATEGORIES.filter((c) => all.some((e) => e.category === c.value))
	const tagCount = new Map<string, number>()
	for (const t of all.flatMap((e) => e.tags)) tagCount.set(t, (tagCount.get(t) ?? 0) + 1)
	const tags = [...tagCount].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([t]) => t)
	// The first dozen in the row; the rest fold under "more", opened already when the chosen tag is among them.
	const lead = tags.slice(0, 12)
	const rest = tags.slice(12)
	const inCategory = (c?: string) => all.filter((e) => !c || e.category === c).length

	const href = (next: { category?: string; tag?: string }) => {
		const params = new URLSearchParams(
			Object.entries(next).filter((entry): entry is [string, string] => Boolean(entry[1])),
		)
		return params.size ? `/explainers?${params}` : '/explainers'
	}

	return (
		<main className='min-h-screen bg-[var(--paper)] text-[var(--ink)]'>
			<SiteHeader activeItem='explainers' />

			<Masthead
				brand
				label='Explainers'
				lines={['How government works,', 'in plain words.']}
				muted={[1]}
				standfirst='Laws, budgets, elections and public spending, taken apart in short, sourced pieces anyone can follow. No law degree needed.'
			/>

			{all.length ? (
			<section className='bb-container dv-section !pt-[clamp(2.5rem,5vw,4rem)]'>
				{/* The topics as the site's pill group (.seg), the count of what is shown on the right; the tags under them as
				    one quiet row, most-used first, the rest folded away. */}
				<nav aria-label='Filter explainers'>
					<div className='flex flex-wrap items-center justify-between gap-4'>
						<div className='seg'>
							<Link href={href({ tag })} aria-current={!category ? 'page' : undefined} className='seg-tab'>
								All topics <span className='seg-count'>{inCategory()}</span>
							</Link>
							{categories.map((c) => (
								<Link key={c.value} href={href({ category: c.value, tag })} aria-current={category === c.value ? 'page' : undefined} className='seg-tab'>
									{c.label} <span className='seg-count'>{inCategory(c.value)}</span>
								</Link>
							))}
						</div>
						<p className='flex items-center gap-2 text-[0.8125rem] text-[var(--ink-3)]'>
							{shown.length} {shown.length === 1 ? 'explainer' : 'explainers'}
							{tag ? (
								<Link href={href({ category })} className='inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-fill)] py-1 pl-3 pr-2 text-[0.75rem] font-semibold text-white'>
									#{tag} <XIcon size={11} weight='bold' aria-label='Clear tag' />
								</Link>
							) : null}
						</p>
					</div>
					{tags.length ? (
						<div className='mt-5 flex flex-wrap items-center gap-1.5 border-t border-[var(--rule)] pt-5'>
							<span className='mr-2 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]'>Tags</span>
							{lead.map((t) => (
								<TagLink key={t} t={t} n={tagCount.get(t)!} href={href({ category, tag: tag === t ? undefined : t })} active={tag === t} />
							))}
							{rest.length ? (
								<details className='group contents' open={tag ? rest.includes(tag) : undefined}>
									<summary className='inline-flex cursor-pointer list-none items-center gap-1 rounded-full px-3 py-1 text-[0.75rem] font-semibold text-[var(--accent)] hover:bg-[var(--paper-2)] [&::-webkit-details-marker]:hidden'>
										<span className='group-open:hidden'>+{rest.length} more</span>
										<span className='hidden group-open:inline'>Fewer</span>
									</summary>
									{rest.map((t) => (
										<TagLink key={t} t={t} n={tagCount.get(t)!} href={href({ category, tag: tag === t ? undefined : t })} active={tag === t} />
									))}
								</details>
							) : null}
						</div>
					) : null}
				</nav>

				{shown.length ? (
					<div className='mt-12 grid gap-5 sm:grid-cols-2 xl:grid-cols-4'>
						{shown.map((e) => (
							<ExplainerCard key={e.id} e={e} />
						))}
					</div>
				) : (
					<p className='mt-12 bb-body !leading-[1.7] text-[var(--ink-3)]'>No explainers match this filter yet.</p>
				)}
			</section>
			) : null}

			<Guides />

			<HonestBand
				label='Get involved'
				title='Know something we should explain?'
				standfirst='Spotted an error, or a law, budget or process that deserves a plain-language guide? Tell us — every correction and every suggestion makes these better.'
				primary={{ href: '/contribute', label: 'Contribute' }}
				secondary={{ href: '/contact', label: 'Suggest a topic' }}
			/>
		</main>
	)
}


/** Each workspace's mark, as the workspace switch shows it. */
const WORKSPACE_ICON: Record<string, React.ComponentType<{ size?: number; weight?: 'regular' | 'fill'; className?: string }>> = {
	Legislation: ScrollIcon,
	Budget: CoinsIcon,
	'Local government': BuildingsIcon,
	Procurement: ShoppingCartIcon,
}

/** The longer guides each workspace carries, grouped by the workspace that carries them: a panel each, headed by its
 *  mark and a way into it, the guides as rows under it with the small picture of what each explains. */
function Guides() {
	const workspaces = [...new Set(GUIDES.map((g) => g.workspace))].map((name) => {
		const guides = GUIDES.filter((g) => g.workspace === name)
		return { name, guides, home: new URL(guides[0]!.href).origin }
	})
		// The workspace with the most guides last, so it takes a column of its own and the two columns come out level.
		.sort((a, b) => a.guides.length - b.guides.length)
	return (
		<section className='tv-wash'>
			<div className='bb-container dv-section'>
				<div className='grid gap-x-16 gap-y-4 lg:grid-cols-[minmax(0,35fr)_minmax(0,65fr)] lg:items-end'>
					<div>
						<p className='bb-label'>From the workspaces</p>
						<h2 className='mt-3 text-[1.75rem] font-extrabold leading-tight tracking-[-0.03em] text-[var(--ink)]'>Go deeper</h2>
					</div>
					<p className='text-[0.875rem] leading-[1.7] text-[var(--ink-2)]'>
						Each workspace carries its own long-form guides, written beside the records they explain: how Parliament makes a
						law, how a budget moves, what each level of local government does, how public bidding works.
					</p>
				</div>
				{/* Columns rather than a grid, so a workspace with five guides doesn't stretch its neighbour with two. */}
				<div className='mt-12 gap-5 md:columns-2'>
					{workspaces.map(({ name, guides, home }) => {
						const Icon = WORKSPACE_ICON[name] ?? ScrollIcon
						return (
							<article key={name} className='mb-5 break-inside-avoid overflow-hidden rounded-[1.25rem] border border-[var(--rule)] bg-[var(--paper)]'>
								<header className='flex items-center gap-3 border-b border-[var(--rule)] px-5 py-4'>
									<span className='grid size-10 shrink-0 place-items-center bg-[var(--accent-fill)] text-white'>
										<Icon size={20} weight='fill' aria-hidden='true' />
									</span>
									<span className='min-w-0 flex-1'>
										<span className='block text-[1.0625rem] font-extrabold leading-tight tracking-[-0.02em] text-[var(--ink)]'>{name}</span>
										<span className='mt-0.5 block text-[0.75rem] text-[var(--ink-3)]'>
											{guides.length} {guides.length === 1 ? 'guide' : 'guides'}
										</span>
									</span>
									<a
										href={home}
										className='inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--rule)] px-3 py-1.5 text-[0.75rem] font-semibold text-[var(--ink-2)] transition hover:border-[var(--accent-fill)] hover:bg-[var(--accent-fill)] hover:text-white'
									>
										Open workspace <ArrowUpRightIcon size={11} weight='bold' aria-hidden='true' />
									</a>
								</header>
								<ul>
									{guides.map((g) => (
										<li key={g.href} className='border-b border-[var(--rule-soft)] last:border-b-0'>
											<a href={g.href} className='group flex gap-4 px-5 py-4 transition-colors hover:bg-[var(--paper-2)]'>
												<span className='grid h-16 w-24 shrink-0 place-items-center rounded-xl bg-[var(--paper-2)] transition-colors group-hover:bg-[var(--paper)]'>
													<GuideMotif motif={g.motif} className='block h-12 w-full' />
												</span>
												<span className='min-w-0 flex-1'>
													<span className='flex items-start justify-between gap-3'>
														<span className='text-[0.96875rem] font-bold leading-snug tracking-[-0.01em] text-[var(--ink)] group-hover:text-[var(--accent)]'>{g.title}</span>
														<ArrowUpRightIcon className='mt-1 size-3.5 shrink-0 text-[var(--ink-mute)] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--accent)]' weight='bold' aria-hidden='true' />
													</span>
													<span className='mt-1 block text-[0.8125rem] leading-[1.6] text-[var(--ink-3)]'>{g.summary}</span>
												</span>
											</a>
										</li>
									))}
								</ul>
							</article>
						)
					})}
				</div>
			</div>
		</section>
	)
}

/** A tag in the filter row: quiet text on a tint, crimson when chosen; its count beside it when more than one share it. */
function TagLink({ t, n, href, active }: { t: string; n: number; href: string; active: boolean }) {
	return (
		<Link
			href={href}
			aria-current={active ? 'page' : undefined}
			className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.75rem] font-semibold transition ${
				active ? 'bg-[var(--accent-fill)] text-white' : 'bg-[var(--paper-2)] text-[var(--ink-2)] hover:text-[var(--accent)]'
			}`}
		>
			#{t}
			{n > 1 ? <span className={`tabular-nums ${active ? 'text-white/70' : 'text-[var(--ink-mute)]'}`}>{n}</span> : null}
		</Link>
	)
}
