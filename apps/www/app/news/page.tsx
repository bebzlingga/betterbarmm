import type { Metadata } from 'next'
import { GetInvolved } from '../_components/get-involved'
import { Newspaper } from '../_components/newspaper'
import { SiteHeader } from '../_components/site-header'
import { paper } from '../_lib/news'
import { pageMeta } from '../_lib/seo'

export const metadata: Metadata = pageMeta({
	title: 'Latest news',
	description: 'The news as a newspaper: the Bangsamoro’s stories from the region’s own offices and the press, by desk, then the nation and the world, each linking to the outlet that reported it.',
	path: '/news',
})

/* The same paper the bar's Latest news opens over any page (news-dialog.tsx), as a page of its own for a shared
   link. The feeds are read into datasets/news by datasets/news/scripts/fetch_news.ts; _lib/news.ts makes the paper. */
export default function NewsPage() {
	const p = paper()
	const sources = [...new Set([...p.bangsamoro, ...p.national].flatMap((s) => [s.source, ...s.also.map((a) => a.source)]))]

	return (
		<main className='min-h-screen bg-[var(--paper)] text-[var(--ink)]'>
			<SiteHeader activeItem='news' />
			<Newspaper paper={p} />
			<section className='bb-container pb-16'>
				{sources.length ? (
					<p className='border-t border-[var(--rule)] pt-6 text-[0.8125rem] leading-[1.7] text-[var(--ink-3)]'>
						From {sources.slice(0, 14).join(', ')}{sources.length > 14 ? ` and ${sources.length - 14} others` : ''}, read on{' '}
						{new Date(p.generatedAt).toLocaleDateString('en-PH', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Manila' })}. Desks are filed by the words of each story, not by its outlet. Headlines and
						teasers belong to their outlets; BetterBARMM links to them and does not reproduce the stories. The list of Philippine outlets
						to read came in part from{' '}
						<a href='https://biasd.news/outlet' className='underline underline-offset-2 hover:text-[var(--accent)]'>
							biasd.news
						</a>
						.
					</p>
				) : null}
			</section>
			<GetInvolved />
		</main>
	)
}
