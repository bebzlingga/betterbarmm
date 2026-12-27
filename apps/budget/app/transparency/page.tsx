import { ArrowRightIcon, ArrowUpRightIcon, SealCheckIcon } from '@phosphor-icons/react/ssr'
import type { Metadata } from 'next'
import Link from 'next/link'
import { byColumns } from '@betterbarmm/editorial'
import { Masthead } from '../_components/budget-parts'
import { SectionTitle } from '../_components/page-figures'
import { GREY, HeroHead, HeroNote, PartsRow, TONES } from '../_components/year-hero'
import { percent, peso } from '@betterbarmm/budget-data'
import { Money } from '../_components/money'
import { HEAD_ROW, ROW, SUB, TABLE, TD, TD_NUM, TH, TH_NUM } from '../_components/table'
import { asOfDate, CHECKLIST, hasPage, ITEM_TITLES, itemsPosted, latestYear, logoFor, officesChecked, pageOf, reportedTo, sealFor, sealOffices, sealSlug, STATUS, statusOf, type SealOffice, type Status } from './seal'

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

/** The 12 items, short enough to sit under a column. */
const SHORT: Record<string, string> = {
	I: 'Mandate and officials', II: 'Financial reports', III: 'Budgets and targets', IV: 'Major programs', V: 'Procurement plan', VI: 'Beneficiaries',
	VII: 'Unit rankings', VIII: 'Statements of assets', IX: 'Freedom of Information', X: 'Report card', XI: 'Anti-Red Tape Act', XII: 'Action plan',
}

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
	const items = itemsPosted(seal).length
	const latest = seal && reportedTo(seal)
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
					? `${docs} ${docs === 1 ? 'document' : 'documents'}, ${items} of the 12 seal items posted${latest ? `, the latest financial report to ${asOfDate(latest)}` : ''}.`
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
	// No border: the white card on the tinted section is edge enough (user decision).
	const card = 'flex h-full flex-col rounded-[var(--dv-r)] bg-[var(--paper)] p-5 sm:p-6'
	const lift = `${card} transition hover:-translate-y-0.5`
	if (seal) return <Link href={`/transparency/${sealSlug(office)}`} className={lift}>{body}</Link>
	if (page) return <a href={page} target='_blank' rel='noreferrer' className={lift}>{body}</a>
	return <div className={card}>{body}</div>
}

export default function TransparencyPage() {
	const total = sealOffices.length
	const items = new Map(sealOffices.map((o) => [o, itemsPosted(sealFor(sealSlug(o)))]))
	const posting = sealOffices.filter((o) => items.get(o)!.length)
	const withPage = sealOffices.filter(hasPage).length
	const emptyPage = sealOffices.filter((o) => hasPage(o) && !items.get(o)!.length).length
	const elsewhere = sealOffices.filter((o) => !hasPage(o) && statusOf(o) === 'read').length
	// Each of the 12 items, with the offices that post it.
	const columns = CHECKLIST.map((no) => ({ no, by: posting.filter((o) => items.get(o)!.includes(no)) }))
	const parts = [
		{ key: 'posting', label: 'Post at least 1 item', tone: TONES[0]!, n: posting.length, note: 'On their own Transparency Seal page' },
		{ key: 'empty', label: 'Have a page with no items', tone: GREY, n: emptyPage, note: 'The page is up, with nothing posted under the 12' },
		{ key: 'elsewhere', label: 'No page, but some documents', tone: GREY, n: elsewhere, note: 'Found elsewhere on their websites' },
		{ key: 'none', label: 'Nothing found', tone: GREY, n: total - withPage - elsewhere, note: 'No page, a broken link, or no working website' },
	].filter((p) => p.n)
	// What each office's latest report on a yearly budget says, the newest reports first.
	const reports = sealOffices
		.flatMap((office) => {
			const report = latestYear(sealFor(sealSlug(office)))
			return report ? [{ office, report }] : []
		})
		.sort((a, b) => b.report.asOf.localeCompare(a.report.asOf) || b.report.appropriations - a.report.appropriations)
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
						{total} offices have one{emptyPage ? `, and ${emptyPage} of those have nothing posted under its 12 items` : ''}. Each office’s page was read twice,
						separately, and the two readings compared, along with the reports it keeps elsewhere on its site. {reports.length} post
						financial reports that could be read for their figures.
					</p>
				}
			>
				<HeroHead label='Offices that post at least 1 of the 12 items the seal asks for' value={`${posting.length} of ${total}`} note={`${withPage} have a Transparency Seal page`} />
				<div role='region' aria-label={`How many of the ${total} offices post each item`} tabIndex={0} className='relative mt-10 overflow-x-auto [scrollbar-width:thin]'>
					<ol className='flex min-w-[58rem] gap-2 sm:gap-3'>
						{columns.map(({ no, by }, i) => (
							<li key={no} title={by.length ? by.map((o) => o.acronym ?? 'Parliament').join(', ') : 'No office'} className='min-w-0 flex-1'>
								<span className='sr-only'>{no}, {ITEM_TITLES[no]}: {by.length} of {total} offices</span>
								<span aria-hidden='true' className='flex h-60 flex-col justify-end overflow-hidden rounded-xl bg-[var(--paper-2)]'>
									<span className={`num pb-2 text-center text-[0.9375rem] font-black ${by.length ? 'text-[var(--ink)]' : 'text-[var(--ink-3)]'}`}>{by.length}</span>
									<span className='bar-rise block shrink-0' style={{ height: `${(by.length / total) * 100}%`, background: TONES[0], '--bar-index': i } as React.CSSProperties} />
								</span>
								<span aria-hidden='true' className='block px-0.5 pt-3 text-center'>
									<span className='block text-[0.875rem] font-black text-[var(--ink-2)]'>{no}</span>
									<span className='mt-1 block text-[0.75rem] leading-snug text-[var(--ink-3)]'>{SHORT[no]}</span>
								</span>
							</li>
						))}
					</ol>
				</div>
				<PartsRow items={parts.map((p) => ({ ...p, value: String(p.n), right: percent((p.n / total) * 100, 0) }))} />
				<HeroNote>Only what an office posts on its Transparency Seal page is counted in the columns. Some keep reports elsewhere on their websites; each office’s own page here lists those too.</HeroNote>
			</Masthead>

			{/* ---- What the reports say ---- */}
			<section className='bb-container section-band'>
				<SectionTitle
					title='What the reports say'
					lead='What each office was given for the year, how much of it was committed and how much had left its account, at the latest report on its yearly budget that could be read. The newest reports come first.'
				/>
				<div className='mt-8 overflow-x-auto'>
					<table className={`${TABLE} min-w-[52rem]`}>
						<caption className='sr-only'>What each office was given, committed and paid, at its latest readable report</caption>
						<thead>
							<tr className={HEAD_ROW}>
								<th scope='col' className={TH}>Office</th>
								<th scope='col' className={TH}>Report to</th>
								<th scope='col' className={TH_NUM}>Given</th>
								<th scope='col' className={TH_NUM}>Committed</th>
								<th scope='col' className={TH_NUM}>Paid out</th>
							</tr>
						</thead>
						<tbody>
							{reports.map(({ office, report }) => (
								<tr key={office.slug} className={ROW}>
									<th scope='row' className={TD}>
										<Link href={`/transparency/${sealSlug(office)}`} className='text-[0.9375rem] font-semibold text-[var(--ink)] hover:text-[var(--accent)]'>{office.name}</Link>
										<span className={`${SUB} font-normal`}>FY {report.fy}</span>
									</th>
									<td className={`${TD} whitespace-nowrap`}>
										<a href={report.source} target='_blank' rel='noreferrer' className='rule-link'>{asOfDate(report.asOf)}</a>
									</td>
									<td className={`${TD_NUM} font-semibold`}><Money amount={report.appropriations} /></td>
									<td className={TD_NUM} title={peso(report.obligations)}>{percent((report.obligations / report.appropriations) * 100, 0)}</td>
									<td className={TD_NUM} title={peso(report.disbursements)}>{percent((report.disbursements / report.appropriations) * 100, 0)}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
				<p className='mt-4 text-[0.8125rem] leading-6 text-[var(--ink-3)]'>
					Compare only offices with the same date, as money is paid out through the year. Each figure is the grand total of the office’s own
					Statement of Appropriations, Allotments, Obligations, Disbursements and Balances (FAR No. 1), and each date opens it. Most are
					scans, read by eye and kept only where the statement’s own sums prove the reading; the ones too faint to read are left out.
				</p>
			</section>

			<section className='tv-wash'>
				<div className='bb-container section-band'>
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
				</div>
			</section>

			<section>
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
							<li key={item} className='flex items-baseline gap-2'>
								<span className='w-5 shrink-0 font-mono text-[0.75rem] font-semibold text-[var(--accent)]'>{CHECKLIST[i]}</span>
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
