import type { Metadata } from 'next'
import Link from 'next/link'
import { LightbulbIcon } from '@phosphor-icons/react/ssr'
import { lguReferences } from '@betterbarmm/lgu-data'
import { LguMasthead } from '../_components/lgu-parts'
import { DocLayout } from '../_components/doc-layout'
import { DIFFERENT, ONLY_BANGSAMORO, SAME, type CodeRow } from '../_components/code-comparison'

export const metadata: Metadata = {
	title: 'BLGC and LGC compared',
	description:
		'The Bangsamoro Local Governance Code (BAA 49) and the Local Government Code of 1991 (RA 7160) side by side: where they answer the same question differently, and what only the Bangsamoro code has.',
}

/* The two codes in two columns (user decision): BAA 49 on the left, RA 7160 on the right, one question a row.
   Differences only; what stayed the same is one short list at the foot. The rows are shared with the last
   section of /governance-code. */

/* Every row carries "What it means": how the difference sits with national law and policy (user decision). */

const H2 = 'scroll-mt-32 dv-title'
const P = 'text-[0.9375rem] leading-7 text-[var(--ink-2)]'
const LABEL = 'font-mono text-[0.625rem] font-semibold uppercase tracking-[0.14em]'

/** The two column heads, once above the rows from a tablet up; on a phone each cell names its code. */
function Heads() {
	return (
		<div className='mt-8 hidden gap-6 border-b border-[var(--rule)] pb-3 sm:grid sm:grid-cols-2'>
			<p className={`${LABEL} text-[var(--accent)]`}>Bangsamoro Local Governance Code · BAA 49</p>
			<p className={`${LABEL} text-[var(--ink-3)]`}>Local Government Code · RA 7160</p>
		</div>
	)
}

function Rows({ rows }: { rows: CodeRow[] }) {
	return (
		<div>
			{rows.map((row) => (
				<div key={row.subject} className='border-b border-[var(--rule-soft)] py-10'>
					<h3 className='font-[family-name:var(--font-display)] text-[1.0625rem] font-bold tracking-[-0.015em] text-[var(--ink)]'>{row.subject}</h3>
					<div className='mt-4 grid gap-6 sm:grid-cols-2'>
						<div className='rounded-[var(--dv-r)] bg-[color-mix(in_srgb,var(--accent)_6%,var(--paper))] px-5 py-4'>
							<p className={`${LABEL} text-[var(--accent)] sm:hidden`}>BAA 49</p>
							<p className='mt-1.5 text-[0.9375rem] leading-7 text-[var(--ink)] sm:mt-0'>{row.bangsamoro}</p>
							{row.basis ? <p className='mt-2 text-[0.8125rem] text-[var(--ink-3)]'>{row.basis}</p> : null}
						</div>
						<div className='rounded-[var(--dv-r)] border border-[var(--rule-soft)] px-5 py-4'>
							<p className={`${LABEL} text-[var(--ink-mute)] sm:hidden`}>RA 7160</p>
							{row.national ? (
								<p className='mt-1.5 text-[0.9375rem] leading-7 text-[var(--ink-3)] sm:mt-0'>{row.national}</p>
							) : (
								<p className='mt-1.5 text-[0.9375rem] leading-7 italic text-[var(--ink-mute)] sm:mt-0'>Nothing on this.</p>
							)}
						</div>
					</div>
					{row.analysis ? (
						<div className='mt-6 flex items-start gap-4 rounded-[var(--dv-r)] bg-[var(--paper-2)] px-5 py-4'>
							<span aria-hidden='true' className='grid size-9 shrink-0 place-items-center rounded-full bg-[var(--paper)] text-[var(--accent)] ring-1 ring-[var(--rule)]'>
								<LightbulbIcon size={18} weight='duotone' />
							</span>
							<div className='min-w-0'>
								<p className='font-[family-name:var(--font-display)] text-[0.875rem] font-bold text-[var(--ink)]'>What it means</p>
								<p className='mt-1 text-[0.9375rem] leading-7 text-[var(--ink-2)]'>{row.analysis}</p>
							</div>
						</div>
					) : null}
				</div>
			))}
		</div>
	)
}

export default function CodesComparedPage() {
	return (
		<>
			<LguMasthead kicker='BAA 49 and RA 7160' name='The two codes, side by side' />

			{/* Full width, no "On this page" (user decision): three sections, and the two columns need the room. */}
			<DocLayout
				wide
				summary='Every local government in the Philippines runs on the Local Government Code of 1991, RA 7160, except in BARMM. Here provinces, cities, municipalities and barangays run on the Bangsamoro Local Governance Code, BAA 49, enacted in 2023, and RA 7160 applies only where it is silent. The Organic Law let the region write its own code on one condition: nothing local governments already had under RA 7160 could be taken away. This page sets the two side by side.'
			>
				<section>
					<h2 id='different' className={H2}>Same question, different answer</h2>
					<p className={`mt-5 ${P}`}>
						Both codes deal with these, and the Bangsamoro code answers differently. Under each, what the difference means
						and how it sits with national law and policy. The region may go further than RA 7160 but not take away what
						local governments had under it (BOL Art. VI, Sec. 10), and most of the differences go further.
					</p>
					<Heads />
					<Rows rows={DIFFERENT} />
				</section>

				<section className='mt-20'>
					<h2 id='only' className={H2}>Only in the Bangsamoro code</h2>
					<p className={`mt-5 ${P}`}>What BAA 49 adds that RA 7160 has no counterpart for.</p>
					<Heads />
					<Rows rows={ONLY_BANGSAMORO} />
				</section>

				<section className='mt-20'>
					<h2 id='same' className={H2}>What stayed the same</h2>
					<ul className={`mt-5 list-disc space-y-2 pl-5 ${P}`}>
						{SAME.map((item) => (
							<li key={item}>{item}</li>
						))}
					</ul>
				</section>

				<p className='mt-14 border-t border-[var(--rule)] pt-6 text-[0.8125rem] leading-6 text-[var(--ink-3)]'>
					Read from the Code, its implementing rules and RA 7160. Where this page and the Acts differ, the Acts are right. Read{' '}
					<a href={lguReferences.localGovernanceCode.href} target='_blank' rel='noreferrer' className='rule-link'>
						{lguReferences.localGovernanceCode.label}
					</a>
					, its{' '}
					<a href={lguReferences.implementingRules.href} target='_blank' rel='noreferrer' className='rule-link'>
						implementing rules
					</a>{' '}
					and{' '}
					<a href={lguReferences.nationalCode.href} target='_blank' rel='noreferrer' className='rule-link'>
						{lguReferences.nationalCode.label}
					</a>
					. The Bangsamoro code itself, section by section, is on{' '}
					<Link href='/governance-code' className='rule-link'>
						Governance Code
					</Link>
					.
				</p>
			</DocLayout>
		</>
	)
}
