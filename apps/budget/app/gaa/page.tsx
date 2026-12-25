import type { Metadata } from 'next'
import {
	BankIcon,
	BusIcon,
	CaretRightIcon,
	CraneTowerIcon,
	GavelIcon,
	GraduationCapIcon,
	HandHeartIcon,
	HeartbeatIcon,
	HouseLineIcon,
	PeaceIcon,
	PlantIcon,
	ShieldCheckIcon,
	StorefrontIcon,
	TreeIcon,
} from '@phosphor-icons/react/ssr'
import Link from 'next/link'
import { percent, peso, pesoShort } from '@betterbarmm/budget-data'
import {
	LATEST_ENACTED,
	areaTotal,
	barmmBySector,
	countryBySector,
	isInBarmm,
	nationalAreas,
	nationalLines,
	nationalReadOn,
	nationalSectors,
	nationalSource,
	nationalYears,
	total,
	type NationalLine,
} from '@betterbarmm/budget-data/national'
import { Masthead } from '../_components/budget-parts'
import { NationalBrowser } from '../_components/national-browser'
import { BarRows, SectionTitle } from '../_components/page-figures'
import { HEAD_ROW, ROW, SUB, TABLE, TD, TH } from '../_components/table'
import { Change, GREY, PartsBar, PartsLegend, YearHero, type HeroPart } from '../_components/year-hero'

export const metadata: Metadata = {
	title: 'The national budget in BARMM',
	description:
		'What national offices, hospitals, universities and projects in the Bangsamoro get from the national General Appropriations Act each year, FY 2020 to FY 2027: by sector, by province and line by line.',
}

/* ============================================================
   The national budget, and what of it is spent here directly

   Only what national offices hold for their own work in the
   region (user decision). What Manila hands the regional
   government is on Revenue, and the local governments' share in
   national taxes is on its own page (/nta).
   ============================================================ */

/* The 4 sectors that lead every year, each in one colour all down the page; everything else is one grey. Checked for
   colour-blind readers in this order, in both themes. */
const PARTS: HeroPart[] = [
	{ key: 'health', label: 'Health', tone: 'var(--src-grant)' },
	{ key: 'education', label: 'Education', tone: 'var(--src-sdf)' },
	{ key: 'peace', label: 'Peace and recovery', tone: 'var(--src-tax)' },
	{ key: 'works', label: 'Roads and public works', tone: 'var(--exp-co)' },
	{ key: 'other', label: 'Everything else', tone: GREY },
]
const LEAD = PARTS.slice(0, 4)
const leads = new Set(LEAD.map((p) => p.key))
const ICON = {
	education: GraduationCapIcon,
	health: HeartbeatIcon,
	works: CraneTowerIcon,
	peace: PeaceIcon,
	governance: BankIcon,
	safety: ShieldCheckIcon,
	welfare: HandHeartIcon,
	farming: PlantIcon,
	transport: BusIcon,
	environment: TreeIcon,
	economy: StorefrontIcon,
	housing: HouseLineIcon,
	justice: GavelIcon,
} as Record<string, typeof BankIcon>

const hrefOf = (y: number) => (y === LATEST_ENACTED ? '/gaa' : `/gaa?fy=${y}`)
const OPTIONS = [...nationalYears].reverse().map((y): [string, string] => [hrefOf(y), y > LATEST_ENACTED ? `FY ${y}, not signed` : `FY ${y}`])
const NEWEST_FIRST = [...nationalYears].reverse()
const NOTE = 'mt-4 text-[0.75rem] leading-6 text-[var(--ink-3)]'
const areaName = new Map(nationalAreas.map((a) => [a.slug, a.name]))
const sectorName = new Map(nationalSectors.map((s) => [s.slug, s.name]))

/** Any sums by sector, folded into the page's 5 colours. */
const fold = (sums: Record<string, number>) => {
	const out: Record<string, number> = {}
	for (const [sector, amount] of Object.entries(sums)) {
		const key = leads.has(sector) ? sector : 'other'
		out[key] = (out[key] ?? 0) + amount
	}
	return out
}

/** Who holds a line, by the name people know: the hospital or campus, or the agency when the office is one of its branches. */
const holderOf = (l: NationalLine) =>
	l.office && !/^(Central Office|Regional |Division |Lanao Provincial|Sulu &)|District Engineering/.test(l.office) ? l.office : l.agency === 'Office of the Secretary' ? l.department : l.agency

/** Lines summed by a name, largest first. */
const rank = (lines: NationalLine[], name: (l: NationalLine) => string) => {
	const sums = new Map<string, number>()
	for (const l of lines) sums.set(name(l), (sums.get(name(l)) ?? 0) + l.amount)
	return [...sums].map(([key, amount]) => ({ key, amount })).sort((a, b) => b.amount - a.amount)
}

const billions = (amount: number, digits: number) => {
	const n = amount / 1e9
	if (n === 0) return '0'
	const least = 1 / 10 ** digits
	return n < least / 2 ? `<${least}` : n.toLocaleString('en-PH', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

/** Rows by year in ₱ billion, newest first, the name column held while the years scroll. `null` is a figure the source does not give. */
function YearTable({ caption, head, rows, years, bold, digits, foot }: {
	caption: string
	head: string
	rows: { key: string; name: string; note?: string; values: (number | null)[] }[]
	years: number[]
	/** The year the bars and the order are read from. */
	bold: number
	digits: number
	foot?: (number | null)[]
}) {
	const at = years.indexOf(bold)
	const most = Math.max(...rows.map((r) => r.values[at] ?? 0))
	const held = 'sticky left-0 z-10 bg-[var(--paper)] min-w-[11rem] sm:min-w-[17rem]'
	const num = 'money money-light whitespace-nowrap py-5 pl-6 text-right align-middle text-[0.9375rem]'
	const cells = (values: (number | null)[]) =>
		values.map((v, i) => (
			<td key={years[i]} title={v == null ? 'Not given in the source' : peso(v)} className={`${num} ${i === at ? 'font-semibold text-[var(--ink)]' : 'text-[var(--ink-2)]'}`}>
				{v == null ? '—' : billions(v, digits)}
			</td>
		))
	return (
		<>
			<p className='mb-3 text-[0.75rem] text-[var(--ink-3)] lg:hidden'>Slide the table sideways for earlier years.</p>
			<div className='overflow-x-auto rounded-[var(--dv-r)]' tabIndex={0} role='region' aria-label={caption}>
				<table className={TABLE}>
					<caption className='sr-only'>{caption}, in billions of pesos</caption>
					<thead>
						<tr className={HEAD_ROW}>
							<th scope='col' className={`${TH} sticky left-0 z-10 bg-[color-mix(in_srgb,var(--accent)_5%,var(--paper))]!`}>{head}</th>
							{years.map((y) => (
								<th key={y} scope='col' className={`whitespace-nowrap py-3.5 pl-6 text-right align-bottom font-[family-name:var(--font-display)] text-[0.6875rem] font-semibold uppercase tracking-[0.12em] ${y === bold ? 'text-[var(--ink)]' : 'text-[var(--ink-3)]'}`}>
									FY {y}
								</th>
							))}
						</tr>
					</thead>
					<tbody>
						{rows.map((r) => (
							<tr key={r.key} className={ROW}>
								<th scope='row' className={`${TD} ${held} font-normal group-hover:bg-[var(--paper-2)]`}>
									<span className='block text-[0.90625rem] font-medium leading-snug text-[var(--ink)]'>{r.name}</span>
									{r.note ? <span className={SUB}>{r.note}</span> : null}
									<span aria-hidden='true' className='rank-track mt-2 block'>
										<span className='rank-bar block' style={{ width: `${((r.values[at] ?? 0) / most) * 100}%` }} />
									</span>
								</th>
								{cells(r.values)}
							</tr>
						))}
					</tbody>
					{foot ? (
						<tfoot>
							<tr>
								<th scope='row' className={`${TD} sticky left-0 z-10 bg-[color-mix(in_srgb,var(--accent)_4%,var(--paper))]! text-[0.90625rem] font-semibold text-[var(--ink)]`}>Total</th>
								{cells(foot)}
							</tr>
						</tfoot>
					) : null}
				</table>
			</div>
		</>
	)
}

/** A table kept shut until asked for: the page's figures for every year at once. */
function Shut({ label, children }: { label: string; children: React.ReactNode }) {
	return (
		<details className='group/shut mt-4 rounded-[var(--dv-r)] border border-[var(--rule)] bg-[var(--paper)]'>
			<summary className='flex cursor-pointer list-none items-center justify-between gap-4 rounded-[var(--dv-r)] px-5 py-6 text-[0.9375rem] font-semibold text-[var(--ink)] transition hover:text-[var(--accent)] sm:px-7 [&::-webkit-details-marker]:hidden'>
				{label}
				<CaretRightIcon size={15} weight='bold' aria-hidden='true' className='shrink-0 text-[var(--accent)] transition-transform group-open/shut:rotate-90' />
			</summary>
			<div className='px-5 pb-6 sm:px-7'>{children}</div>
		</details>
	)
}

/** A sector to a row, largest first in the year being read; a sector with nothing in any year is left out. */
const sectorRows = (fy: number, sums: Record<string, Record<string, number>>) =>
	nationalSectors
		.map((s) => ({ key: s.slug, name: s.name, values: NEWEST_FIRST.map((y) => sums[y]![s.slug] ?? 0) }))
		.filter((r) => r.values.some((v) => v))
		.sort((a, b) => b.values[NEWEST_FIRST.indexOf(fy)]! - a.values[NEWEST_FIRST.indexOf(fy)]!)

/** One of the 4 leading sectors: its money this year, its 8 years as columns, and who or where it goes to. */
function SectorCard({ part, fy, lines, here }: { part: HeroPart; fy: number; lines: NationalLine[]; here: number }) {
	const Glyph = ICON[part.key]!
	const at = (y: number) => barmmBySector[y]?.[part.key] ?? 0
	const most = Math.max(...nationalYears.map(at))
	const byPlace = part.key === 'works'
	const top = rank(lines.filter((l) => l.sector === part.key), byPlace ? (l) => areaName.get(l.area)! : holderOf).slice(0, 3)
	const rest = at(fy) - top.reduce((t, one) => t + one.amount, 0)
	const step = (i: number) => (i ? `color-mix(in srgb, ${part.tone} ${i === 1 ? 60 : 32}%, var(--paper))` : part.tone)
	return (
		<li className='tv-card'>
			<div className='flex items-start justify-between gap-5'>
				<div className='min-w-0'>
					<h3 className='flex items-center gap-2.5 font-[family-name:var(--font-display)] text-[1.0625rem] font-bold text-[var(--ink)]'>
						<span className='grid size-9 shrink-0 place-items-center rounded-full' style={{ color: part.tone, background: `color-mix(in srgb, ${part.tone} 14%, var(--paper))` }}>
							<Glyph size={19} weight='bold' aria-hidden='true' />
						</span>
						{sectorName.get(part.key)}
					</h3>
					<p title={peso(at(fy))} className='num mt-5 font-[family-name:var(--font-display)] text-[1.875rem] font-black leading-none tracking-[-0.035em] text-[var(--ink)]'>{pesoShort(at(fy))}</p>
					<p className='mt-2.5 text-[0.8125rem] leading-snug text-[var(--ink-3)]'>
						{percent((at(fy) / here) * 100, 0)} of the total{nationalYears.includes(fy - 1) ? <> · <Change now={at(fy)} before={at(fy - 1)} /> on FY {fy - 1}</> : null}
					</p>
				</div>
				<ul className='flex h-[6.5rem] w-[38%] max-w-[13rem] shrink-0 items-end gap-1' aria-label={`${sectorName.get(part.key)} by year`}>
					{nationalYears.map((y) => (
						<li key={y} title={`FY ${y}: ${pesoShort(at(y))}`} className='flex h-full min-w-0 flex-1 flex-col justify-end gap-1.5'>
							<span className='sr-only'>FY {y}: {pesoShort(at(y))}</span>
							<span aria-hidden='true' className='rounded-t-[3px]' style={{ height: `${(at(y) / most) * 80}%`, background: y === fy ? part.tone : `color-mix(in srgb, ${part.tone} 32%, var(--paper))` }} />
							<span aria-hidden='true' className={`num text-center text-[0.5625rem] leading-none sm:text-[0.625rem] ${y === fy ? 'font-black text-[var(--ink)]' : 'text-[var(--ink-3)]'}`}><span className='max-sm:hidden'>’</span>{String(y).slice(2)}</span>
						</li>
					))}
				</ul>
			</div>
			<p className='mt-6 border-t border-[var(--rule)] pt-4 text-[0.75rem] font-semibold text-[var(--ink-3)]'>{byPlace ? 'Where the most goes' : 'Who holds the most'}</p>
			{/* The sector's whole amount as one bar: the 3 largest in steps of its colour, everyone else in grey. */}
			<div aria-hidden='true' className='mt-4 flex h-9 gap-[2px] overflow-hidden rounded-xl'>
				{top.map((t, i) => (
					<span key={t.key} title={`${t.key}: ${pesoShort(t.amount)}`} style={{ flexGrow: t.amount, flexBasis: 0, background: step(i) }} />
				))}
				{rest > 0 ? <span title={`Everyone else: ${pesoShort(rest)}`} className='bg-[var(--paper-3)]' style={{ flexGrow: rest, flexBasis: 0 }} /> : null}
			</div>
			<ul className='mt-4 space-y-2.5'>
				{top.map((t, i) => (
					<li key={t.key} className='flex items-baseline gap-3 text-[0.875rem]'>
						<span aria-hidden='true' className='size-2.5 shrink-0 rounded-[3px]' style={{ background: step(i) }} />
						<span className='min-w-0 flex-1 truncate text-[var(--ink-2)]' title={t.key}>{t.key}</span>
						<span className='num shrink-0 font-black text-[var(--ink)]' title={peso(t.amount)}>{pesoShort(t.amount)}</span>
						<span className='num w-9 shrink-0 text-right text-[0.75rem] text-[var(--ink-3)]'>{percent((t.amount / at(fy)) * 100, 0)}</span>
					</li>
				))}
			</ul>
		</li>
	)
}

/** Provinces as bars of the same 5 colours, longest first; the rows with no province named come last. */
function AreaRows({ areas, fy, lines }: { areas: { slug: string; name: string }[]; fy: number; lines: NationalLine[] }) {
	const rows = areas
		.map((a) => {
			const own = lines.filter((l) => l.area === a.slug)
			const sums: Record<string, number> = {}
			for (const l of own) sums[l.sector] = (sums[l.sector] ?? 0) + l.amount
			return { ...a, amount: areaTotal(a.slug, fy), sums: fold(sums), top: rank(own, holderOf)[0] }
		})
		.filter((a) => a.amount)
		.sort((a, b) => Number(a.slug === 'barmm') - Number(b.slug === 'barmm') || b.amount - a.amount)
	const most = Math.max(...nationalAreas.map((a) => areaTotal(a.slug, fy)))
	return (
		<BarRows
			rows={rows.map((a) => ({
				key: a.slug,
				name: a.name,
				bar: <PartsBar parts={PARTS} amounts={a.sums} of={most} />,
				note: a.top ? (a.top.amount === a.amount ? `All to ${a.top.key}` : `Most to ${a.top.key}, ${pesoShort(a.top.amount)}`) : null,
				value: pesoShort(a.amount),
				title: peso(a.amount),
				right: nationalYears.includes(fy - 1) ? <Change now={a.amount} before={areaTotal(a.slug, fy - 1)} className='mt-0.5 block text-[0.75rem]' /> : null,
			}))}
		/>
	)
}

export default async function NationalBudgetPage({ searchParams }: { searchParams: Promise<{ fy?: string }> }) {
	const asked = Number((await searchParams).fy)
	const fy = nationalYears.includes(asked) ? asked : LATEST_ENACTED
	const here = total(barmmBySector[fy]!)
	const country = total(countryBySector[fy]!)
	const all = nationalLines.filter((l) => l.year === fy)
	const inside = all.filter((l) => isInBarmm(l.area))
	const others = nationalSectors
		.filter((s) => !leads.has(s.slug) && barmmBySector[fy]![s.slug])
		.map((s) => ({ ...s, amount: barmmBySector[fy]![s.slug]!, before: barmmBySector[fy - 1]?.[s.slug], top: rank(inside.filter((l) => l.sector === s.slug), holderOf)[0]! }))
		.sort((a, b) => b.amount - a.amount)
	const rows = all
		.map((l) => ({ title: l.title, holder: [l.agency === 'Office of the Secretary' ? l.department : l.agency, l.office].filter(Boolean).join(', '), area: areaName.get(l.area)!, sector: sectorName.get(l.sector)!, here: isInBarmm(l.area), amount: l.amount }))
		.sort((a, b) => b.amount - a.amount)

	return (
		<>
			<Masthead
				kicker={`The General Appropriations Act · FY ${fy}`}
				title='National budget'
				lead='What national offices, hospitals, universities and projects in the Bangsamoro get from the national budget for their own work, by sector, by province and line by line.'
			>
				<YearHero
					path='/gaa'
					fy={fy}
					standard={LATEST_ENACTED}
					label={`For national offices and projects here, FY ${fy}`}
					parts={PARTS}
					years={nationalYears.map((year) => ({ year, amounts: fold(barmmBySector[year]!), flag: year > LATEST_ENACTED ? 'not signed' : undefined }))}
				>
					<p>
						That is {percent((here / country) * 100, 2)} of the ₱{(country / 1e12).toFixed(2)} trillion national budget. Not counted: the block grant, tax share and development fund the
						regional government budgets itself, on <Link href='/revenue' className='rule-link'>Revenue</Link>, and the local governments’ share in national taxes, on{' '}
						<Link href='/nta' className='rule-link'>National Tax Allotment</Link>.
						{fy > LATEST_ENACTED ? ` Congress ratified the FY ${fy} budget on 23 December 2026; the President had not signed it when it was read.` : ''}
					</p>
				</YearHero>
			</Masthead>

			<section className='tv-wash'>
				<div className='bb-container section-band'>
					<SectionTitle title='By sector' lead={`4 sectors take ${percent((LEAD.reduce((t, p) => t + (barmmBySector[fy]![p.key] ?? 0), 0) / here) * 100, 0)} of FY ${fy}. Each line is counted in one sector only.`} className='mb-8' />
					<ul className='grid grid-cols-1 gap-4 lg:grid-cols-2'>
						{[...LEAD].sort((a, b) => (barmmBySector[fy]![b.key] ?? 0) - (barmmBySector[fy]![a.key] ?? 0)).map((p) => (
							<SectorCard key={p.key} part={p} fy={fy} lines={inside} here={here} />
						))}
					</ul>

					<div className='mt-4 overflow-hidden rounded-[var(--dv-r)] border border-[var(--rule)] bg-[var(--paper)]'>
						<h3 className='px-5 pt-6 pb-3 font-[family-name:var(--font-display)] text-[1.0625rem] font-bold text-[var(--ink)] sm:px-7'>Everything else</h3>
						<ul>
							{others.map((s) => {
								const Glyph = ICON[s.slug] ?? BankIcon
								return (
									<li key={s.slug} className='grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 border-t border-[var(--rule-soft)] px-5 py-5 sm:px-7 lg:grid-cols-[auto_17rem_minmax(0,1fr)_9rem]'>
										<span className='grid size-9 place-items-center rounded-full bg-[var(--paper-2)] text-[var(--ink-2)]'><Glyph size={18} weight='bold' aria-hidden='true' /></span>
										<span className='min-w-0'>
											<span className='block text-[0.9375rem] font-semibold leading-snug text-[var(--ink)]'>{s.name}</span>
											<span className='mt-0.5 block truncate text-[0.8125rem] text-[var(--ink-3)]' title={s.top.key}>{s.top.key}</span>
										</span>
										<span aria-hidden='true' className='hidden h-2 overflow-hidden rounded-full bg-[var(--paper-3)] lg:block'>
											<span className='block h-full rounded-full' style={{ width: `${Math.max(1, (s.amount / others[0]!.amount) * 100)}%`, background: GREY }} />
										</span>
										<span className='text-right'>
											<span className='num block text-[0.9375rem] font-black text-[var(--ink)]' title={peso(s.amount)}>{pesoShort(s.amount)}</span>
											{nationalYears.includes(fy - 1) ? <Change now={s.amount} before={s.before} className='block text-[0.75rem]' /> : null}
										</span>
									</li>
								)
							})}
						</ul>
					</div>

					<Shut label='Every sector, every year'>
						<YearTable caption='National offices’ budget in BARMM by sector' head='Sector' years={NEWEST_FIRST} bold={fy} digits={2} rows={sectorRows(fy, barmmBySector)} foot={NEWEST_FIRST.map((y) => total(barmmBySector[y]!))} />
					</Shut>
					<Shut label='The whole country’s budget, every year'>
						<YearTable caption='The whole national budget by sector' head='Sector' years={NEWEST_FIRST} bold={fy} digits={1} rows={sectorRows(fy, countryBySector)} foot={NEWEST_FIRST.map((y) => total(countryBySector[y]!))} />
						<p className={NOTE}>
							This is the full budget, the block grant and local governments included. FY 2027 leaves out about ₱125 billion in automatic sums inside departments, such as retirement
							premiums, which the bill does not list and earlier years include. Money that depends on extra revenue (unprogrammed appropriations) is left out of every year.
						</p>
					</Shut>
				</div>
			</section>

			<section className='bb-container section-band'>
				<SectionTitle title='By province' lead='Only lines that name the province or an office in it, so each figure is a minimum.' className='mb-8'>
					<PartsLegend parts={PARTS} />
				</SectionTitle>
				<AreaRows areas={nationalAreas.filter((a) => a.inBarmm)} fy={fy} lines={all} />
				<h3 className='mt-10 mb-4 font-[family-name:var(--font-display)] text-[1.0625rem] font-bold text-[var(--ink)]'>Outside BARMM, not in the total</h3>
				<AreaRows areas={nationalAreas.filter((a) => !a.inBarmm)} fy={fy} lines={all} />
				<Shut label='Every area, every year'>
					<YearTable
						caption='National offices’ budget by province'
						head='Area'
						years={NEWEST_FIRST}
						bold={fy}
						digits={2}
						rows={nationalAreas
							.filter((a) => a.inBarmm)
							.map((a) => ({ key: a.slug, name: a.name, values: NEWEST_FIRST.map((y) => areaTotal(a.slug, y)) }))
							.sort((a, b) => b.values[NEWEST_FIRST.indexOf(fy)]! - a.values[NEWEST_FIRST.indexOf(fy)]!)}
						foot={NEWEST_FIRST.map((y) => total(barmmBySector[y]!))}
					/>
				</Shut>
				<p className={NOTE}>
					Sulu left BARMM under the Supreme Court’s 2024 ruling and Isabela City was never part of it, so both are kept apart in every year.
				</p>
			</section>

			<section id='lines' className='tv-wash scroll-mt-[var(--site-header-h)]'>
				<div className='bb-container section-band'>
					<SectionTitle title='Every line' lead='Largest first, as the budget words it. Sulu and Isabela City are under Area.' className='mb-8' />
					<NationalBrowser key={fy} lines={rows} fiscalYear={fy} here={hrefOf(fy)} years={OPTIONS} />
				</div>
			</section>

			<section className='bb-container section-band'>
				<SectionTitle title='How this was read' />
				<dl className='mt-8 grid gap-x-14 gap-y-8 text-[0.9375rem] leading-8 text-[var(--ink-2)] lg:grid-cols-3'>
					<div>
						<dt className='font-semibold text-[var(--ink)]'>Set aside, not spent</dt>
						<dd className='mt-2'>
							Every figure is an appropriation: the authority to spend. It is not what was released, and not what was spent. FY 2027 is the version Congress ratified on 23 December
							2026, not yet signed as of {new Date(`${nationalReadOn}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}.
						</dd>
					</div>
					<div>
						<dt className='font-semibold text-[var(--ink)]'>A minimum, not everything</dt>
						<dd className='mt-2'>
							A line is here if its office sits here or its title names a place here. Money run from offices outside that names no place, such as 4Ps cash grants and the armed forces,
							cannot be told apart, so it is not counted.
						</dd>
					</div>
					<div>
						<dt className='font-semibold text-[var(--ink)]'>One sector each, by office</dt>
						<dd className='mt-2'>
							The national budget has no sectors. BetterBARMM gives each line the sector of the department or agency that holds it: a school built by Public Works counts as public works.
							The region’s own <Link href='/sectors' className='rule-link'>sectors</Link> are sorted line by line and overlap, so the two do not compare.
						</dd>
					</div>
				</dl>
				<p className='mt-10 border-t border-[var(--rule)] pt-5 text-[0.75rem] leading-6 text-[var(--ink-3)]'>
					Data: <a href={nationalSource.href} target='_blank' rel='noreferrer' className='rule-link'>{nationalSource.credit}</a>, {nationalSource.license}, from the{' '}
					<a href={nationalSource.documents} target='_blank' rel='noreferrer' className='rule-link'>budgets DBM publishes</a>. Sorted by sector and place by BetterBARMM; each year’s whole
					budget matches its published total.
				</p>
			</section>
		</>
	)
}
