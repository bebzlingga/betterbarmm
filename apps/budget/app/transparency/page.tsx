import { ArrowRightIcon, ArrowUpRightIcon, SealCheckIcon } from '@phosphor-icons/react/ssr'
import type { Metadata } from 'next'
import Link from 'next/link'
import { byColumns } from '@betterbarmm/editorial'
import { Masthead } from '../_components/budget-parts'
import { FigureCards, SectionTitle } from '../_components/page-figures'
import { asOfDate, logoFor, officesChecked, pageOf, sealFor, sealOffices, sealSlug, STATUS, statusOf, type SealOffice, type Status } from './seal'

export const metadata: Metadata = {
	title: 'Transparency Seal',
	description:
		'Every Bangsamoro Government office’s Transparency Seal page: which offices post their financial reports, budgets and procurement plans, and what the reports say, read and charted.',
}

/* ============================================================
   The Transparency Seal, office by office

   Every office of the Bangsamoro Government in one grid, each
   with the state of its Transparency Seal page as found on its own
   website. An office that has been read opens its own page here;
   the others link to theirs as found. Read in order, starting
   with MFBM (user decision, 1 December 2026).
   ============================================================ */

const ORDER: Status[] = ['read', 'empty', 'posted', 'broken', 'none', 'building', 'no-site']

const CHIP: Record<Status, string> = {
	read: 'bg-[var(--accent-fill)] text-white',
	empty: 'border border-[var(--accent)] text-[var(--accent)]',
	posted: 'border border-[var(--ink-3)] text-[var(--ink)]',
	broken: 'border border-[var(--rule)] text-[var(--ink-3)]',
	none: 'border border-[var(--rule)] text-[var(--ink-3)]',
	building: 'border border-[var(--rule)] text-[var(--ink-3)]',
	'no-site': 'border border-[var(--rule)] text-[var(--ink-3)]',
}

/** The office's logo, or its initials where the directory holds no logo. */
export function Logo({ office, size = 'size-11' }: { office: SealOffice; size?: string }) {
	const src = logoFor(office.slug)
	const initials = office.acronym ?? office.name.split(' ').filter((w) => /^[A-Z]/.test(w)).map((w) => w[0]).join('')
	return (
		// The logo as it is, with no tile behind it (user decision); only the initials get a ring.
		<span className={`grid ${size} shrink-0 place-items-center overflow-hidden rounded-full ${src ? '' : 'border border-[var(--rule)]'}`}>
			{src ? (
				// eslint-disable-next-line @next/next/no-img-element -- a small logo from the landing site, as the directory shows it
				<img src={src} alt='' loading='lazy' className='size-full object-contain' />
			) : (
				<span className='font-mono text-[0.625rem] font-bold text-[var(--accent)]'>{initials.slice(0, 3)}</span>
			)}
		</span>
	)
}

function Card({ office }: { office: SealOffice }) {
	const status = statusOf(office)
	const seal = status === 'read' ? sealFor(sealSlug(office)) : undefined
	const docs = seal ? seal.sections.reduce((n, s) => n + s.documents.length, 0) : 0
	const page = pageOf(office)
	const items = seal ? seal.sections.filter((s) => /^(I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII)$/.test(s.no) && s.documents.some((d) => !d.dead)).length : 0
	const latest = seal?.spending.at(-1)
	const body = (
		<>
			<div className='flex items-center justify-between gap-4'>
				<div className='flex min-w-0 items-center gap-3'>
					<Logo office={office} />
					<p className='font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]'>{office.acronym ?? (/Wali/.test(office.name) ? 'Wali' : 'Parliament')}</p>
				</div>
				<span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[0.6875rem] font-semibold ${CHIP[status]}`}>{STATUS[status].label}</span>
			</div>
			<h3 className='mt-3 text-[1.0625rem] font-bold leading-snug tracking-[-0.02em] text-[var(--ink)]'>{office.name}</h3>
			<p className='mt-2 text-[0.84375rem] leading-relaxed text-[var(--ink-3)]'>
				{seal
					? `${docs} ${docs === 1 ? 'document' : 'documents'}, ${items} of the 12 seal items posted${latest ? `, the latest financial report to ${asOfDate(latest.asOf)}` : ''}.`
					: status === 'empty' ? STATUS.empty.note : (office.note ?? STATUS[status].note)}
			</p>
			{seal || page ? (
				<p className='mt-auto flex items-center gap-1.5 pt-5 text-[0.8125rem] font-semibold text-[var(--accent)]'>
					{seal ? 'Its documents' : status === 'broken' ? 'The link it gives' : 'Its own page'}
					{seal ? <ArrowRightIcon className='size-3.5' aria-hidden='true' /> : <ArrowUpRightIcon className='size-3.5' aria-hidden='true' />}
				</p>
			) : null}
		</>
	)
	const card = `flex h-full flex-col rounded-[var(--dv-r)] border bg-[var(--paper)] p-5 sm:p-6 ${
		seal ? 'border-[var(--accent)] shadow-[0_1px_0_var(--rule)]' : 'border-[var(--rule)]'
	}`
	if (seal) return <Link href={`/transparency/${sealSlug(office)}`} className={`${card} transition hover:-translate-y-0.5`}>{body}</Link>
	if (page) return <a href={page} target='_blank' rel='noreferrer' className={`${card} transition hover:border-[var(--ink-3)]`}>{body}</a>
	return <div className={card}>{body}</div>
}

export default function TransparencyPage() {
	const count = (status: Status) => sealOffices.filter((o) => statusOf(o) === status).length
	const withPage = count('read') + count('empty') + count('posted')
	const sorted = [...sealOffices].sort((a, b) => ORDER.indexOf(statusOf(a)) - ORDER.indexOf(statusOf(b)))

	return (
		<>
			<Masthead
				kicker='What offices report'
				title='Transparency Seal'
				wideLead
				lead={
					<p>
						Every government office is asked to keep one page on its website with its mandate, its financial reports,
						its budget and targets, its procurement plan and a set of compliance items: the Transparency Seal, under the
						Department of Budget and Management’s National Budget Circular 542. {withPage} of the region’s{' '}
						{sealOffices.length} offices have one, and {count('empty')} of those post nothing on it. Each office’s page was read twice,
						separately, and the two readings compared, along with the reports it keeps elsewhere on its site; the Ministry of
						Finance, and Budget and Management’s reports are also charted.
					</p>
				}
			>
				<FigureCards
					band
					items={[
						{ label: 'Offices', value: String(sealOffices.length), note: 'Ministries, offices, commissions and Parliament' },
						{ label: 'Have a page', value: String(withPage), note: 'A Transparency Seal page on their own website', share: withPage / sealOffices.length },
						{ label: 'Read here', value: String(count('read')), note: 'Every document they post, listed' },
						{ label: 'No page', value: String(sealOffices.length - withPage), note: 'None found, a broken link, or no working website' },
					]}
				/>
			</Masthead>

			<section className='bb-container section-band'>
				<SectionTitle
					title='Every office'
					lead={`Each office’s page as found on its own website on ${asOfDate(officesChecked)}. The read ones open here; the rest link to the office’s own page.`}
					className='mb-8'
				/>
				<ul className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
					{sorted.map((office) => (
						<li key={office.slug}>
							<Card office={office} />
						</li>
					))}
				</ul>
			</section>

			<section className='tv-wash'>
				<div className='bb-container section-band'>
					<div className='flex items-center gap-3 text-[var(--accent)]'>
						<SealCheckIcon className='size-6' weight='fill' aria-hidden='true' />
						<SectionTitle title='What the seal asks for' />
					</div>
					<ol className='mt-8 grid gap-x-12 gap-y-4 text-[0.9375rem] leading-7 text-[var(--ink-2)] sm:grid-flow-col sm:grid-cols-2 sm:grid-rows-(--rows-sm) lg:grid-cols-3 lg:grid-rows-(--rows-lg)' style={byColumns(12, { sm: 2, lg: 3 })}>
						{[
							'The office’s mandate, vision, mission and officials',
							'Its annual financial reports: what it was given, committed and paid, quarter by quarter',
							'Its approved budget and the targets that go with it',
							'Its major programs and projects',
							'Its annual procurement plan',
							'Its programs’ beneficiaries and how far each has got',
							'How it ranks its own units for performance bonuses',
							'How it reviews its officials’ statements of assets',
							'Its Freedom of Information manual',
							'Its management accountability report card',
							'Its compliance with the Anti-Red Tape Act',
							'Its action plan and how far it has got',
						].map((item, i) => (
							<li key={item} className='flex gap-3'>
								<span className='w-7 shrink-0 font-mono text-[0.75rem] font-semibold text-[var(--accent)]'>{['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][i]}</span>
								<span>{item}</span>
							</li>
						))}
					</ol>
					<p className='mt-10 border-t border-[var(--rule)] pt-5 text-[0.875rem] leading-7 text-[var(--ink-3)]'>
						The list follows the items the offices themselves number on their pages. An office is listed here as having a
						page when its own website has one; whether that page holds every item is what reading it shows.
					</p>
				</div>
			</section>
		</>
	)
}
