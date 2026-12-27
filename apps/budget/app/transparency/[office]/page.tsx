import { ArrowUpRightIcon, CheckCircleIcon, CircleDashedIcon, HourglassIcon, LockSimpleIcon, MinusCircleIcon } from '@phosphor-icons/react/ssr'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { byColumns } from '@betterbarmm/editorial'
import { budgetFor, percent, peso, pesoShort } from '@betterbarmm/budget-data'
import { Masthead } from '../../_components/budget-parts'
import { SectionTitle } from '../../_components/page-figures'
import { GREY, HeroHead, PartsRow, TONES } from '../../_components/year-hero'
import { Money } from '../../_components/money'
import { HEAD_ROW, ROW, TABLE, TD, TD_NUM, TH, TH_NUM } from '../../_components/table'
import { Bars, Carried, Flow, Legend, Pace } from '../charts'
import { asOfDate, carried, CHECKLIST, FUND, hasPage, ITEM_TITLES, latestYear, otherFunds, paceByYear, readSlugs, reportedTo, sealFor, sealOffices, sealSlug, sectionState, type Doc, type Seal, type Section } from '../seal'

export const dynamicParams = false
export const generateStaticParams = () => readSlugs.map((office) => ({ office }))

export async function generateMetadata({ params }: { params: Promise<{ office: string }> }): Promise<Metadata> {
	const seal = sealFor((await params).office)
	if (!seal) return { title: 'Office not found' }
	return {
		title: `${seal.office.acronym} Transparency Seal`,
		description: `Every document the ${seal.office.name} posts under its Transparency Seal, item by item${reportedTo(seal) ? ', and what its financial reports say: what it was given, committed and paid' : ''}.`,
	}
}

/* ============================================================
   One office's Transparency Seal, read

   The office's own page lists its reports under twelve numbered
   items, most of them as rows of identical "Download" buttons.
   This page says which items are there and which are not, lists
   every document grouped by what it is, each date or name a link
   to the office's own file, and charts the figures in the
   financial reports that could be read.
   ============================================================ */

/* ---- Documents, grouped by what they are ---- */

const DATE = /(January|February|March|April|May|June|July|August|September|October|November|December) (\d{1,2}),? (\d{4})/i

function sentence(s: string) {
	return s === s.toUpperCase() ? s.charAt(0) + s.slice(1).toLowerCase() : s
}

/** The kinds the readings sort documents into, in the order a reader looks for them. */
const KINDS: [string, string][] = [
	['bfar', 'Budget and financial accountability reports'], ['far1', 'FAR No. 1: appropriations, allotments, obligations and disbursements'],
	['far1a', 'FAR No. 1-A'], ['far1b', 'FAR No. 1-B'], ['far1c', 'FAR No. 1-C'], ['far2', 'FAR No. 2: approved budget, utilization and disbursements'],
	['far3', 'FAR No. 3: aging of due and demandable obligations'], ['far4', 'FAR No. 4: monthly disbursements'], ['far5', 'FAR No. 5: revenue and other receipts'],
	['far6', 'FAR No. 6: transferred funds'], ['bar1', 'BAR No. 1: quarterly physical reports'], ['fs', 'Financial statements'],
	['report', 'Annual and accomplishment reports'], ['gaab', 'The General Appropriations Act of the Bangsamoro'], ['budget', 'Approved budgets'],
	['targets', 'Targets'], ['ppa', 'Programs, projects and activities'], ['app', 'Annual procurement plans'], ['procurement', 'Bids, awards and contracts'],
	['pbb', 'Performance-based bonus and ranking'], ['saln', 'Statements of assets and liabilities'], ['foi', 'Freedom of Information'],
	['charter', 'Citizen’s charter'], ['qms', 'Quality management'], ['aapsi', 'Agency action plan'], ['mandate', 'Mandate, vision and mission'],
	['officials', 'Officials'], ['structure', 'Organizational structure'], ['other', 'Other documents'],
]
const KIND_NAME = Object.fromEntries(KINDS)

/** MFBM's own page, read before the kinds were given: its document's kind from its label. */
function placeOf(label: string): { kind: string; row: string; chip: string } {
	const date = label.match(DATE)
	const day = date ? `${Number(date[2])} ${date[1]!.charAt(0).toUpperCase()}${date[1]!.slice(1).toLowerCase()} ${date[3]}` : ''
	const year = label.match(/20\d\d/)?.[0] ?? ''
	if (/BFARs?\b/i.test(label) && date) return { kind: 'Budget and financial accountability reports', row: `FY ${year}`, chip: `to ${day}` }
	if (/BAR No\. 1/i.test(label) || /^(March|June|September|December) \d+, \d{4}$/.test(label))
		return { kind: 'Quarterly physical reports (BAR No. 1)', row: date?.[3] ?? year, chip: `to ${day}` }
	if (/Financial Statement/i.test(label)) return { kind: 'Financial statements', row: '', chip: label.replace(/Financial Statement (as of |for )?/i, '') }
	if (/Performance Targets/i.test(label) && /GAAB/.test(label)) return { kind: 'Performance targets in the GAAB', row: '', chip: year }
	if (/GAAB/.test(label)) return { kind: 'The General Appropriations Act of the Bangsamoro', row: '', chip: `FY ${year}` }
	if (/APPROVED BUDGET|Approved Budget/.test(label)) return { kind: 'The ministry’s approved budget and targets', row: '', chip: `FY ${year}` }
	if (/Procurement Plan/i.test(label)) return { kind: 'Annual procurement plans', row: '', chip: `FY ${year}` }
	if (/Report of Collection/i.test(label)) return { kind: 'Collections', row: '', chip: label.split('|')[1]?.trim() ?? label }
	if (/Fund Transfers/i.test(label)) return { kind: 'Fund transfers to ministries and offices', row: '', chip: label.split('|')[1]?.trim() ?? label }
	if (/Local Government Support Fund/i.test(label)) return { kind: 'Local Government Support Fund releases', row: '', chip: label.split('|')[1]?.trim() ?? label }
	return { kind: 'Other documents', row: '', chip: sentence(label) }
}

/** The words on a document's chip: the last part of its label (the part that tells it from its neighbours), its date when it has one. */
function chipOf(d: Doc) {
	// A reading's own aside on a mislabelled button ("link opens …") is not the document's name.
	const last = (d.label.split(/\s+[—›|]\s+/).filter(Boolean).at(-1) ?? d.label).replace(/^link opens\s+/i, '')
	// A file name given as the label (MSSD-PB-2026-017-1-supply-and-…): its hyphens as spaces.
	const words = sentence(/\s/.test(last.trim()) ? last.trim() : last.trim().replace(/\.(pdf|xlsx?|docx?)$/i, '').replace(/[-_]+/g, ' '))
	const text = d.asOf && !/20\d\d/.test(words) ? `${words}, to ${asOfDate(d.asOf)}` : words
	return text.length > 84 ? `${text.slice(0, 82).replace(/\s+\S*$/, '')}…` : text
}

type Placed = Doc & { chip: string }

function grouped(docs: Doc[]) {
	const kinds = new Map<string, Map<string, Placed[]>>()
	for (const d of docs) {
		const place = d.kind
			? { kind: KIND_NAME[d.kind] ?? KIND_NAME.other!, row: d.fy ? `FY ${d.fy}` : '', chip: chipOf(d) }
			: placeOf(d.label)
		const rows = kinds.get(place.kind) ?? new Map()
		rows.set(place.row, [...(rows.get(place.row) ?? []), { ...d, chip: place.chip }])
		kinds.set(place.kind, rows)
	}
	const order = (k: string) => {
		const i = KINDS.findIndex(([, name]) => name === k)
		return i < 0 ? 0 : i
	}
	return [...kinds]
		.sort(([a], [b]) => order(a) - order(b))
		.map(([kind, rows]) => ({
			kind,
			// Newest year first, the documents with no year last.
			rows: [...rows].sort(([a], [b]) => (b || '0').localeCompare(a || '0')).map(([row, docs]) => ({ row, docs })),
		}))
}

function Chip({ doc }: { doc: Placed }) {
	if (doc.dead)
		return (
			<span title='The office’s link to this file leads nowhere' className='inline-flex items-center rounded-full border border-dashed border-[color-mix(in_srgb,var(--accent)_25%,transparent)] px-3 py-1 text-[0.78125rem] text-[var(--accent)] line-through'>
				{doc.chip}
			</span>
		)
	return (
		<a
			href={doc.url}
			target='_blank'
			rel='noreferrer'
			title={[doc.label, doc.alsoAs ? `Also linked as: ${doc.alsoAs.join('; ')}` : '', doc.note ?? '', doc.login ? 'Asks for a sign-in' : ''].filter(Boolean).join('\n')}
			className='inline-flex max-w-full items-center gap-1.5 rounded-full border border-[var(--rule)] bg-[var(--paper)] px-3 py-1 text-left text-[0.78125rem] font-semibold text-[var(--ink)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]'
		>
			<span className='min-w-0'>{doc.chip}</span>
			{doc.alsoAs ? <span className='font-mono text-[0.625rem] text-[var(--accent)]'>×{doc.alsoAs.length + 1}</span> : null}
			{doc.login ? <LockSimpleIcon className='size-3 shrink-0 text-[var(--accent)]' aria-label='asks for a sign-in' /> : <ArrowUpRightIcon className='size-3 shrink-0 text-[var(--ink-3)]' aria-hidden='true' />}
		</a>
	)
}

/** How many chips a kind shows before the rest fold away behind "Show all". */
const SHOWN = 24

function Rows({ rows }: { rows: { row: string; docs: Placed[] }[] }) {
	return (
		<dl className='mt-2 grid gap-4 sm:gap-2'>
			{/* The year in a column of its own and the dates wrapping beside it, so a second line of dates starts
			    under the first date rather than under the year. */}
			{rows.map(({ row, docs }) => (
				<div key={row} className={row ? 'sm:grid sm:grid-cols-[4.75rem_minmax(0,1fr)] sm:items-start sm:gap-x-3' : ''}>
					{row ? <dt className='money mb-1.5 text-[0.875rem] font-semibold text-[var(--ink-2)] sm:mb-0 sm:pt-[0.3rem]'>{row}</dt> : null}
					<dd className='flex flex-wrap gap-2'>
						{docs.map((d) => (
							<Chip key={d.url + d.chip} doc={d} />
						))}
					</dd>
				</div>
			))}
		</dl>
	)
}

function Documents({ section }: { section: Section }) {
	return (
		<div className='grid gap-6'>
			{grouped(section.documents).map(({ kind, rows }) => {
				const all = rows.reduce((n, r) => n + r.docs.length, 0)
				// A long kind (one office posts 411 procurement files) shows its first rows and folds the rest.
				let left = SHOWN
				const first: typeof rows = []
				const rest: typeof rows = []
				for (const r of rows) {
					if (left > 0) {
						first.push({ row: r.row, docs: r.docs.slice(0, left) })
						if (r.docs.length > left) rest.push({ row: r.row, docs: r.docs.slice(left) })
						left -= r.docs.length
					} else rest.push(r)
				}
				return (
					<div key={kind}>
						<h4 className='text-[0.9375rem] font-normal text-[var(--ink-2)]'>
							{kind} <span className='font-normal text-[var(--ink-3)]'>· {all}</span>
						</h4>
						<Rows rows={first} />
						{rest.length ? (
							<details className='group mt-2'>
								<summary className='cursor-pointer text-[0.8125rem] font-semibold text-[var(--accent)]'>Show all {all}</summary>
								<Rows rows={rest} />
							</details>
						) : null}
					</div>
				)
			})}
		</div>
	)
}

/* ---- The checklist ---- */

const STATE = {
	posted: { label: 'Posted', icon: CheckCircleIcon, tone: 'text-[var(--accent)]' },
	pending: { label: 'Marked “To be updated”', icon: HourglassIcon, tone: 'text-[var(--accent)]' },
	empty: { label: 'A heading with nothing under it', icon: CircleDashedIcon, tone: 'text-[var(--accent)]' },
	absent: { label: 'Not on its page', icon: MinusCircleIcon, tone: 'text-[var(--accent)]' },
} as const

/** The reports an office keeps elsewhere on its website, by the seal item they belong to. */
const elsewhereFor = (seal: Seal, no: string) =>
	seal.sections.find((x) => x.no === 'E')?.documents.filter((d) => d.item === no && !d.dead).length ?? 0

function Checklist({ seal }: { seal: Seal }) {
	return (
		<ol className='grid gap-3 sm:grid-flow-col sm:grid-cols-2 sm:grid-rows-(--rows-sm) lg:grid-cols-3 lg:grid-rows-(--rows-lg)' style={byColumns(CHECKLIST.length, { sm: 2, lg: 3 })}>
			{CHECKLIST.map((no) => {
				const s = seal.sections.find((x) => x.no === no)
				const state = STATE[sectionState(s)]
				const live = s?.documents.filter((d) => !d.dead).length ?? 0
				const away = live ? 0 : elsewhereFor(seal, no)
				return (
					<li key={no}>
						<a href={live ? `#items-${no}` : away ? '#items-E' : undefined} className={`flex h-full items-baseline gap-2 rounded-[var(--dv-r)] border p-4 ${live ? 'border-[var(--rule)] bg-[var(--paper)] transition hover:border-[var(--accent)]' : 'border-dashed border-[color-mix(in_srgb,var(--accent)_25%,transparent)]'}`}>
							<span className='w-5 shrink-0 font-mono text-[0.75rem] font-semibold text-[var(--accent)]'>{no}</span>
							<span className='min-w-0'>
								<span className='block text-[0.9375rem] font-semibold leading-snug text-[var(--ink)]'>{s?.title ?? ITEM_TITLES[no]}</span>
								<span className={`mt-1.5 flex items-center gap-1.5 text-[0.78125rem] ${state.tone}`}>
									<state.icon className='size-4 shrink-0' weight={live ? 'fill' : 'regular'} aria-hidden='true' />
									{live ? `${live} ${live === 1 ? 'document' : 'documents'}` : state.label}
								</span>
								{away ? (
									<span className='mt-1 block text-[0.75rem] text-[var(--ink-3)]'>
										{/* Item I lives on the office's About pages, not in reports. */}
										{away} {no === 'I' ? (away === 1 ? 'page is' : 'pages are') : away === 1 ? 'report is' : 'reports are'} elsewhere on its site
									</span>
								) : null}
							</span>
						</a>
					</li>
				)
			})}
		</ol>
	)
}

/* ---- The figures, for an office whose reports have been read for them ---- */

function Figures({ seal }: { seal: Seal }) {
	const pace = paceByYear(seal)
	const now = pace.at(-1)!.reports.at(-1)!
	const lastYear = pace.at(-2)?.reports.find((r) => r.asOf.slice(5) === now.asOf.slice(5))
	const share = (r: { obligations: number; disbursements: number; appropriations: number }, k: 'obligations' | 'disbursements') => (r[k] / r.appropriations) * 100
	const yearEnds = pace.map(({ fy, reports }) => ({ fy, end: reports.find((r) => r.asOf.endsWith('12-31')) })).filter((y) => y.end)
	const carry = carried(seal)
	const spent = seal.expenses.at(-1)
	const spentTotal = spent ? Object.values(spent.groups).reduce((a, b) => a + b, 0) : 0
	const t = seal.treasury
	const act = budgetFor(String(now.fy)).offices.find((o) => o.name === seal.office.name)?.totals.total ?? 0
	const treasuryLinks = seal.sections.find((s) => s.no === 'T')?.documents.length ?? 0

	return (
		<>
			{/* ---- This year so far ---- */}
			<section className='bb-container section-band'>
				<SectionTitle
					title={`${percent(share(now, 'disbursements'), 0)} paid out, ${['one quarter in', 'half the year in', 'three quarters in', 'the year closed'][Number(now.asOf.slice(5, 7)) / 3 - 1]}`}
					lead={`Money moves through four steps: the Act appropriates it, the budget office releases it, the office commits it, and then it is paid. Of the ${peso(now.appropriations)} for FY ${now.fy}, this is where it stood at the end of the latest report.`}
				/>
				<div className='mt-10'>
					<Flow report={now} />
				</div>
				<p className='mt-8 text-[0.8125rem] leading-6 text-[var(--ink-3)]'>
					From the grand total of the office’s Statement of Appropriations, Allotments, Obligations, Disbursements and
					Balances (FAR No. 1).{' '}
					<a href={now.source} target='_blank' rel='noreferrer' className='rule-link'>
						The report
					</a>
					{act ? (
						<>
							. What was appropriated includes money transferred to the office during the year, so it can be more than the <Money amount={act} /> the FY {now.fy} Act itself gives.
						</>
					) : '.'}
					{now.scan ? ' The report is a scan, so its total was read by eye and kept only because the statement’s own sums prove it.' : ''}
				</p>
			</section>

			{/* ---- Year against year ---- */}
			<section className='tv-wash'>
				<div className='bb-container section-band'>
					<SectionTitle
						title='The same quarter, year against year'
						lead={
							lastYear
								? `By ${asOfDate(now.asOf).replace(/ \d{4}$/, '')} this year the office had committed ${percent(share(now, 'obligations'), 0)} of its money and paid ${percent(share(now, 'disbursements'), 0)}. A year earlier, at the same point, it was ${percent(share(lastYear, 'obligations'), 0)} and ${percent(share(lastYear, 'disbursements'), 0)}.`
								: 'How much of each year’s money had been committed and paid by the end of each quarter.'
						}
					/>
					<div className='mt-8'>
						<Legend />
						<div className='mt-4'>
							<Pace years={pace} />
						</div>
					</div>
					<p className='mt-6 text-[0.8125rem] leading-6 text-[var(--ink-3)]'>
						{yearEnds.length ? `By 31 December: ${yearEnds.map(({ fy, end }) => `FY ${fy}, ${percent(share(end!, 'obligations'), 0)} committed and ${percent(share(end!, 'disbursements'), 0)} paid`).join('; ')}. ` : ''}
						Each cell opens the report it was read from, and its shares are of what that report shows the office was given, which can grow
						during the year. A quarter is left blank when no report is posted for it, or the one posted is too faint to read.
					</p>
				</div>
			</section>

			{/* ---- Carried over ---- */}
			{carry.length ? (
				<section className='bb-container section-band'>
					<SectionTitle
						title='What a year leaves, the next one spends'
						lead='Money a year committed to nothing by 31 December is not lost: it carries into the next year as a continuing appropriation, and the office reports on it separately. Each row is one year’s leftover, at the latest report on it.'
					/>
					<div className='mt-8'>
						<Legend />
						<div className='mt-4'>
							<Carried rows={carry} />
						</div>
					</div>
				</section>
			) : null}

			{/* ---- What the money went on ---- */}
			{spent ? (
				<section className='bb-container section-band'>
					<SectionTitle
						title={`${pesoShort(spentTotal)} spent, by what it bought`}
						lead={`From the office’s year-end trial balance for ${spent.year}: every expense account, added up into kinds a reader would name. It received ${peso(spent.subsidy)} from the regional government that year.`}
					/>
					<div className='mt-10'>
						<Bars label={`What the office spent in ${spent.year}, by kind`} total={spentTotal} rows={Object.entries(spent.groups).map(([name, amount]) => ({ name, amount }))} />
					</div>

					<div className='mt-14 overflow-x-auto lg:-mx-8 lg:px-8'>
						<table className={`${TABLE} min-w-[44rem]`}>
							<caption className='sr-only'>What the office spent, by kind, in each year it posted a full-year statement</caption>
							<thead>
								<tr className={HEAD_ROW}>
									<th scope='col' className={TH}>Kind</th>
									{seal.expenses.map((e) => (
										<th key={e.year} scope='col' className={TH_NUM}>
											<a href={e.source} target='_blank' rel='noreferrer' className='hover:text-[var(--accent)]'>{e.year}</a>
										</th>
									))}
								</tr>
							</thead>
							<tbody>
								{Object.keys(spent.groups).map((name) => (
									<tr key={name} className={ROW}>
										<th scope='row' className={`${TD} text-[0.9375rem] font-semibold text-[var(--ink)]`}>{name}</th>
										{seal.expenses.map((e) => (
											<td key={e.year} className={TD_NUM}>{e.groups[name] ? <Money amount={e.groups[name]!} /> : '–'}</td>
										))}
									</tr>
								))}
								<tr className={ROW}>
									<th scope='row' className={`${TD} text-[0.9375rem] font-bold text-[var(--ink)]`}>All expenses</th>
									{seal.expenses.map((e) => (
										<td key={e.year} className={`${TD_NUM} font-semibold`}><Money amount={Object.values(e.groups).reduce((a, b) => a + b, 0)} /></td>
									))}
								</tr>
							</tbody>
						</table>
					</div>
					<p className='mt-4 text-[0.75rem] leading-6 text-[var(--ink-3)]'>
						Each year links to its statement. Years with no full-year statement posted are not here. Depreciation is the year’s share of
						what equipment and buildings cost, not cash paid.
					</p>
				</section>
			) : null}

			{/* ---- The Treasury ---- */}
			{t && (t.collections || t.transfers) ? (
				<section className='tv-wash'>
					<div className='bb-container section-band'>
						<SectionTitle
							title='What came in, and where it went'
							lead={`The Treasury, under the ministry, keeps the region’s accounts. Its quarterly summaries are the only place the region’s own collections are published. ${t.missing.length} of its ${treasuryLinks} report links on the page lead nowhere; these are the ${treasuryLinks - t.missing.length} that open.`}
						/>
						<div className='mt-10 grid grid-cols-1 gap-14'>
							{t.collections ? (
								<div>
									<h3 className='text-[1.0625rem] font-bold tracking-[-0.02em] text-[var(--ink)]'>
										Collected, {t.collections.period.toLowerCase()}: <Money amount={t.collections.total} />
									</h3>
									<div className='mt-6'>
										<Bars label='What the region collected, by source' total={t.collections.total} rows={t.collections.rows.filter((r) => r.amount > 0).sort((a, b) => b.amount - a.amount).map((r) => ({ name: r.source, amount: r.amount }))} />
									</div>
									<p className='mt-4 text-[0.75rem] leading-6 text-[var(--ink-3)]'>
										The region’s own collections, its taxes, fees, interest and other income, are the six smallest rows: {peso(t.collections.rows.filter((r) => /Tax|Fees|Income/.test(r.source) && !/National/.test(r.source)).reduce((a, r) => a + r.amount, 0))} together.{' '}
										<a href={t.collections.source} target='_blank' rel='noreferrer' className='rule-link'>The report</a>.
									</p>
								</div>
							) : null}
							{t.transfers ? (
								<div>
									<h3 className='text-[1.0625rem] font-bold tracking-[-0.02em] text-[var(--ink)]'>
										Transferred to ministries and offices, {t.transfers.period}: <Money amount={t.transfers.total} />
									</h3>
									<div className='mt-6 overflow-x-auto'>
										<table className={`${TABLE} min-w-[44rem]`}>
											<caption className='sr-only'>Fund transfers to ministries and offices, by fund and expense class</caption>
											<thead>
												<tr className={HEAD_ROW}>
													<th scope='col' className={TH}>Fund</th>
													<th scope='col' className={TH_NUM}>Personnel</th>
													<th scope='col' className={TH_NUM}>Running costs</th>
													<th scope='col' className={TH_NUM}>Capital outlay</th>
													<th scope='col' className={TH_NUM}>Total</th>
												</tr>
											</thead>
											<tbody>
												{[...t.transfers.rows].sort((a, b) => b.total - a.total).map((r) => (
													<tr key={r.fund} className={ROW}>
														<th scope='row' className={`${TD} text-[0.9375rem] font-semibold text-[var(--ink)]`}>{r.fund.replace('Contigent', 'Contingent')}</th>
														<td className={TD_NUM}>{r.ps ? <Money amount={r.ps} /> : '–'}</td>
														<td className={TD_NUM}>{r.mooe ? <Money amount={r.mooe} /> : '–'}</td>
														<td className={TD_NUM}>{r.co ? <Money amount={r.co} /> : '–'}</td>
														<td className={`${TD_NUM} font-semibold`}><Money amount={r.total} /></td>
													</tr>
												))}
											</tbody>
										</table>
									</div>
									<p className='mt-4 text-[0.75rem] leading-6 text-[var(--ink-3)]'>
										{t.lgsf ? <>The Local Government Support Fund released a further <Money amount={t.lgsf.total} /> to local governments from {t.lgsf.period.replace(' - ', ' to ')}. </> : null}
										<a href={t.transfers.source} target='_blank' rel='noreferrer' className='rule-link'>The report</a>.
									</p>
								</div>
							) : null}
						</div>
					</div>
				</section>
			) : null}
		</>
	)
}

/** Supplemental budgets, the Special Development Fund and the contingent fund, which an office reports on by themselves. */
function OtherFunds({ seal }: { seal: Seal }) {
	const rows = otherFunds(seal)
	const share = (amount: number, whole: number) => <span className='ml-2 inline-block w-10 text-[0.75rem] font-normal text-[var(--ink-3)]'>{percent((amount / whole) * 100, 0)}</span>
	return (
		<section className='tv-wash'>
			<div className='bb-container section-band'>
				<SectionTitle
					title='Money outside the yearly budget'
					lead='Supplemental budgets, the Special Development Fund and the contingent fund each have a report of their own. Each row is one year’s fund, at the latest report on it.'
				/>
				<div className='mt-8 overflow-x-auto'>
					<table className={`${TABLE} min-w-[52rem]`}>
						<caption className='sr-only'>What the office was given, committed and paid under each fund outside its yearly budget</caption>
						<thead>
							<tr className={HEAD_ROW}>
								<th scope='col' className={TH}>Fund</th>
								<th scope='col' className={TH}>Report to</th>
								<th scope='col' className={TH_NUM}>Given</th>
								<th scope='col' className={TH_NUM}>Committed</th>
								<th scope='col' className={TH_NUM}>Paid out</th>
							</tr>
						</thead>
						<tbody>
							{rows.map((r) => (
								<tr key={r.fund + r.fy} className={ROW}>
									<th scope='row' className={`${TD} text-[0.9375rem] font-semibold text-[var(--ink)]`}>{FUND[r.fund]}, FY {r.fy}</th>
									<td className={TD}>
										<a href={r.source} target='_blank' rel='noreferrer' className='rule-link'>{asOfDate(r.asOf)}</a>
									</td>
									<td className={`${TD_NUM} font-semibold`}><Money amount={r.appropriations} /></td>
									<td className={TD_NUM}><Money amount={r.obligations} />{share(r.obligations, r.appropriations)}</td>
									<td className={TD_NUM}><Money amount={r.disbursements} />{share(r.disbursements, r.appropriations)}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
				<p className='mt-4 text-[0.75rem] leading-6 text-[var(--ink-3)]'>
					Each date opens the office’s own report. Some offices also count these funds in their yearly total, so the two are not added together here.
				</p>
			</div>
		</section>
	)
}

export default async function SealPage({ params }: { params: Promise<{ office: string }> }) {
	const slug = (await params).office
	const seal = sealFor(slug)
	if (!seal) notFound()
	// Interior and Settler Communities have documents on their sites but no working seal page.
	const ownPage = sealOffices.some((o) => sealSlug(o) === slug && hasPage(o))

	const docs = seal.sections.flatMap((s) => s.documents)
	const dead = docs.filter((d) => d.dead).length
	const login = docs.filter((d) => d.login).length
	const items = CHECKLIST.map((no) => seal.sections.find((s) => s.no === no))
	const posted = items.filter((s) => sectionState(s) === 'posted').length
	const pending = items.filter((s) => sectionState(s) === 'pending').length
	const absent = items.filter((s) => !s).length
	const elsewhere = seal.sections.find((s) => s.no === 'E')?.documents.length ?? 0
	const now = latestYear(seal)
	const latest = reportedTo(seal)
	const share = (r: { disbursements: number; appropriations: number }) => (r.disbursements / r.appropriations) * 100
	const page = seal.page ?? seal.office.page
	const shared = seal.office.acronym === 'MFBM' ? docs.find((d) => (d.alsoAs?.length ?? 0) >= 3) : undefined

	return (
		<div>
			<Masthead
				back={{ href: '/transparency', label: 'Every office' }}
				kicker={`Transparency Seal · ${seal.office.acronym}`}
				wideLead
				title={seal.office.name}
				lead={
					<p>
						{seal.office.acronym === 'MFBM' ? 'The ministry that prepares the region’s budget and keeps its treasury. ' : ''}
						{ownPage ? (
							<>
								Its{' '}
								{page ? (
									<a href={page} target='_blank' rel='noreferrer' className='underline decoration-white/40 underline-offset-4 hover:decoration-white'>
										Transparency Seal page
									</a>
								) : (
									'Transparency Seal page'
								)}{' '}
								links {docs.length - elsewhere} {docs.length - elsewhere === 1 ? 'document' : 'documents'}
								{elsewhere ? `, and ${elsewhere} more sit elsewhere on its website` : ''}. {posted} of the 12 items have something posted
								{pending ? `, ${pending} say “To be updated”` : ''}
								{absent ? `, ${absent} are not on its page at all` : ''}.{latest ? ` Its latest financial report runs to ${asOfDate(latest)}.` : ''}
							</>
						) : (
							`It has no working Transparency Seal page. The ${elsewhere} documents listed here sit elsewhere on its website.`
						)} Read on{' '}
						{asOfDate(seal.checked)}.
					</p>
				}
			>
				{now ? (
					<HeroHead label={`Paid out of FY ${now.fy}’s budget by ${asOfDate(now.asOf)}`} value={pesoShort(now.disbursements)} title={peso(now.disbursements)} note={`${percent(share(now), 1)} of the ${pesoShort(now.appropriations)} it was given`} />
				) : (
					<HeroHead label='Documents that open' value={String(docs.length - dead)} note={`of the ${docs.length} it links`} />
				)}
				<PartsRow
					items={[
						...(now ? [{ key: 'open', label: 'Documents that open', tone: TONES[0]!, value: String(docs.length - dead), note: `Of the ${docs.length} it links` }] : []),
						{ key: 'posted', label: 'Seal items posted', tone: TONES[1]!, value: `${posted} of 12`, note: pending ? `${pending} more say “To be updated”` : 'Of what the circular asks for' },
						{ key: 'dead', label: 'Links that lead nowhere', tone: TONES[2]!, value: String(dead), note: 'Listed, but nothing opens' },
						{ key: 'login', label: 'Files that ask for a sign-in', tone: GREY, value: String(login), note: 'They open only with an account' },
					]}
				/>
			</Masthead>

			{/* ---- The checklist ---- */}
			<section className='bb-container section-band'>
				<SectionTitle
					title={posted === 12 ? 'All 12 items posted' : `${posted} of 12 items posted`}
					lead='The twelve items the Transparency Seal asks for. An item with documents opens their list below; the rest say what the office’s page shows for it, if it shows the item at all.'
				/>
				<div className='mt-8'>
					<Checklist seal={seal} />
				</div>
			</section>

			{now ? <Figures seal={seal} /> : null}
			{seal.funds.length ? <OtherFunds seal={seal} /> : null}

			{/* ---- Every document ---- */}
			<section className='bb-container section-band'>
				<SectionTitle
					title={`${docs.length} ${docs.length === 1 ? 'link,' : 'links,'} by what they are`}
					lead='Each date or name opens the office’s own file. A struck-through one is a link on its page that leads nowhere, a lock marks a file that asks for a sign-in, and ×2 or more marks one file the page links under several names.'
				/>
				<div className='mt-10 grid gap-12'>
					{seal.sections
						.filter((s) => s.documents.length)
						.map((s) => (
							<div key={s.no} id={`items-${s.no}`} className='scroll-mt-28 border-t border-[var(--rule)] pt-6 lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-10'>
								<h3 className='mb-4 text-[1.0625rem] font-bold leading-snug tracking-[-0.02em] text-[var(--ink)] lg:mb-0'>
									<span className='mr-2 font-mono text-[0.75rem] text-[var(--accent)]'>{CHECKLIST.includes(s.no) ? s.no : '+'}</span>
									{s.title}
								</h3>
								<Documents section={s} />
							</div>
						))}
				</div>
				{shared ? (
					<p className='mt-10 border-t border-[var(--rule)] pt-5 text-[0.8125rem] leading-6 text-[var(--ink-3)]'>
						One file, <a href={shared.url} target='_blank' rel='noreferrer' className='rule-link'>a single page</a>, is linked under {shared.alsoAs!.length + 1} different
						report names on the ministry’s page, among them FAR No. 1, 1-A, 1-B, 1-C and 6, so most of the older Financial
						Accountability Reports it lists cannot be opened. The FY 2021 report prints its figures as “#####”, and the
						FAR No. 3 files (prior years’ unpaid bills) are a different statement, so those are listed here but not charted.
					</p>
				) : null}
				{seal.notes?.length ? (
					<details className='mt-10 border-t border-[var(--rule)] pt-5 text-[0.8125rem] leading-6 text-[var(--ink-3)]'>
						<summary className='cursor-pointer font-semibold text-[var(--ink-2)]'>How this page was read</summary>
						<p className='mt-3'>
							The office’s site was read twice, separately, and the two readings compared document by document; every link was then opened
							once more to see which still work. What each reading noted:
						</p>
						{seal.notes.map((n, i) => (
							<p key={i} className='mt-3'>{n}</p>
						))}
					</details>
				) : null}
			</section>
		</div>
	)
}
