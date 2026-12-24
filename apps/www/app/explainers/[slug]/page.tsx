import { ArrowRightIcon } from '@phosphor-icons/react/ssr'
import { CtaAction, CtaPanel } from '@betterbarmm/editorial'
import type { Metadata } from 'next'
import { pageMeta } from '../../_lib/seo'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { categoryLabel } from '@betterbarmm/db'
import { Markdown } from '@betterbarmm/ui'
import { PhotoHero } from '../../_components/photo-hero'
import { SiteHeader } from '../../_components/site-header'
import { getExplainer } from '../../_lib/explainers'
import { AI_GOVERNANCE_FIGURES } from '../figures/ai-governance'
import { AI_READINESS_FIGURES } from '../figures/ai-readiness'
import { DATA_PLANNING_FIGURES } from '../figures/data-planning'
import { CADENA_FIGURES } from '../figures/cadena'
import { HOW_FIGURES } from '../figures/how-betterbarmm'
import { NO_BUDGET_FIGURES } from '../figures/no-budget'
import { REVENUE_CODE_FIGURES } from '../figures/revenue-code'
import { ROAD_WARRANTY_FIGURES } from '../figures/road-warranty'

export const revalidate = 60

type Props = { params: Promise<{ slug: string }> }

/** Graphics an article places with `{{figure:name}}`, by slug. */
const FIGURES: Record<string, Record<string, React.ReactNode>> = {
	'cadena-act': CADENA_FIGURES,
	'how-betterbarmm-brings-records-together': HOW_FIGURES,
	'bangsamoro-priority-codes': REVENUE_CODE_FIGURES,
	'how-barmm-can-use-ai-in-service-delivery': AI_READINESS_FIGURES,
	'why-data-matters-for-planning': DATA_PLANNING_FIGURES,
	'ai-governance-in-barmm': AI_GOVERNANCE_FIGURES,
	'if-no-budget-is-passed': NO_BUDGET_FIGURES,
	'what-a-failed-road-costs-barmm': ROAD_WARRANTY_FIGURES,
}

const longDate = (iso: string) => new Date(iso).toLocaleDateString('en-PH', { day: 'numeric', month: 'long', year: 'numeric' })

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const explainer = await getExplainer((await params).slug)
	if (!explainer) return { title: 'Explainer not found', robots: { index: false, follow: true } }
	return pageMeta({
		title: explainer.title,
		description: explainer.summary || 'A plain-language explainer from BetterBARMM.',
		path: `/explainers/${explainer.slug}`,
		// Every cover is drawn at 1200x622.
		image: explainer.cover ? { url: explainer.cover, width: 1200, height: 622, alt: explainer.title } : undefined,
	})
}

export default async function ExplainerPage({ params }: Props) {
	const explainer = await getExplainer((await params).slug)
	if (!explainer) notFound()

	return (
		<main className='min-h-screen bg-[var(--paper)] text-[var(--ink)]'>
			<SiteHeader activeItem='explainers' />

			{/* The head every page opens on (PhotoHero, the pattern without photographs), centred, so the strip and the
			    masthead run clear over the crimson as they do on the rest of the site. */}
			<PhotoHero
				photos={[]}
				center
				wideLede
				kicker={
					<Link href={`/explainers?category=${explainer.category}`} className='hover:underline'>
						Explainer · {categoryLabel(explainer.category)}
					</Link>
				}
				title={explainer.title}
				lede={explainer.summary || undefined}
			>
				{explainer.published_at ? (
					<p className='mt-6 text-[0.8125rem] text-white/70'>
						{[longDate(explainer.published_at), explainer.author ? `@${explainer.author}` : null].filter(Boolean).join(' · ')}
					</p>
				) : null}
			</PhotoHero>

			<article className='bb-container bb-section !pt-[clamp(3rem,6.5vw,5.25rem)]'>
				{/* Text, graphics and tables share the full 60rem (.bb-article in globals.css). */}
				<Markdown source={explainer.body} figures={FIGURES[explainer.slug]} className='bb-prose bb-article mx-auto !max-w-[60rem]' />

				<footer className='mx-auto mt-16 max-w-[60rem] border-t border-[var(--rule)] pt-6'>
					{explainer.tags.length ? (
						<div className='flex flex-wrap gap-2'>
							{explainer.tags.map((t) => (
								<Link
									key={t}
									href={`/explainers?tag=${encodeURIComponent(t)}`}
									className='rounded-full border border-[var(--rule)] px-3 py-1 text-xs font-semibold text-[var(--ink-2)] hover:border-[var(--ink)]'
								>
									#{t}
								</Link>
							))}
						</div>
					) : null}
				</footer>
			</article>

			<CtaPanel
				label='Get involved'
				lines={['Know something', 'we should explain?']}
				standfirst='Spotted an error, or a law, budget or process that deserves a plain-language guide? Tell us — every correction and every suggestion makes these better.'
			>
				<CtaAction>
					<Link href='/contribute' className='bb-btn bb-btn-brass'>
						Contribute
						<ArrowRightIcon className='size-3.5' weight='bold' aria-hidden='true' />
					</Link>
				</CtaAction>
				<CtaAction>
					<Link href='/contact' className='bb-btn bb-btn-ghost'>
						Suggest a topic
					</Link>
				</CtaAction>
			</CtaPanel>
		</main>
	)
}
