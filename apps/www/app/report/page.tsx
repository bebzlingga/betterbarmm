import { EnvelopeSimpleIcon } from '@phosphor-icons/react/ssr'
import type { Metadata } from 'next'
import { Masthead } from '../_components/masthead'
import { SiteHeader } from '../_components/site-header'
import { pageMeta } from '../_lib/seo'
import { ReportForm } from './report-form'
import { GetInvolved } from '../_components/get-involved'

export const metadata: Metadata = pageMeta({
	title: 'Report an error',
	description: 'Tell BetterBARMM about a wrong figure, name or date. An editor checks it against the source and fixes it.',
	path: '/report',
	index: false,
})

export default async function ReportPage({ searchParams }: { searchParams: Promise<{ url?: string; title?: string }> }) {
	const { url = '', title = '' } = await searchParams
	return (
		<main className='min-h-screen bg-[var(--paper)] text-[var(--ink)]'>
			<SiteHeader />
			<Masthead
				brand
				label='Report an error'
				lines={['Spotted something', 'wrong?']}
				muted={[1]}
				standfirst='A figure, a name, a date that does not match the source. Tell us where, and an editor checks it against the official document and fixes it in the open.'
			/>
			<section className='bb-container dv-section max-w-[44rem]'>
				{/* The form is paused for now (user decision, 12 Dec 2026): it shows greyed out under a note to email instead.
				    To switch it back on, render <ReportForm> on its own again. */}
				<div className='relative'>
					<div inert aria-hidden='true' className='pointer-events-none select-none opacity-35'>
						<ReportForm url={url.slice(0, 500)} title={title.slice(0, 200)} />
					</div>
					<div className='absolute inset-0 grid place-items-center p-4'>
						<div className='max-w-[28rem] rounded-[1.25rem] border border-[var(--rule)] bg-[var(--paper)] p-7 text-center shadow-[0_24px_48px_-30px_rgba(25,23,19,0.55)]'>
							<EnvelopeSimpleIcon size={28} weight='fill' className='mx-auto text-[var(--accent)]' aria-hidden='true' />
							<p className='mt-3 text-[1.0625rem] font-extrabold'>Email us the error for now</p>
							<p className='mt-2 text-[0.90625rem] leading-7 text-[var(--ink-2)]'>
								The form is switched off for the moment. Send the page&rsquo;s link and what is wrong to support@betterbarmm.com, and an editor checks it against the source.
							</p>
							<a
								href={`mailto:support@betterbarmm.com?subject=${encodeURIComponent('Error report')}${url ? `&body=${encodeURIComponent(`Page: ${url.slice(0, 500)}\n\nWhat is wrong, and what it should say:\n`)}` : ''}`}
								className='mt-5 inline-flex items-center gap-2 rounded-full bg-[var(--accent-fill)] px-6 py-3.5 font-[family-name:var(--font-display)] text-[0.9375rem] font-semibold text-white transition hover:-translate-y-px hover:brightness-110'
							>
								Email support@betterbarmm.com
							</a>
						</div>
					</div>
				</div>
			</section>
			<GetInvolved />
		</main>
	)
}
