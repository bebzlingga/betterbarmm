import type { Metadata } from 'next'
import { ArrowRightIcon, CaretRightIcon } from '@phosphor-icons/react/ssr'
import { peso, pesoShort } from '@betterbarmm/budget-data'
import { areaHref, lguProvinces } from '@betterbarmm/lgu-data'
import { areaNta, ntaShares } from '@betterbarmm/lgu-data/nta'
import { Masthead } from '../_components/budget-parts'
import { SectionTitle } from '../_components/page-figures'
import { HEAD_ROW, ROW, TABLE, TD, TD_NUM, TH, TH_NUM } from '../_components/table'
import { Change, GREY, PartsBar, PartsLegend, YearHero, type HeroPart } from '../_components/year-hero'

export const metadata: Metadata = {
	title: 'National Tax Allotment in BARMM',
	description:
		'The share of national taxes set for BARMM’s provinces, cities, municipalities and barangays each year, FY 2022 to FY 2027: the regional total, the split by level, and every local government’s share.',
}

/* ============================================================
   The National Tax Allotment, apart from the national budget

   The local governments' own share in national taxes: neither
   the region's money nor a national office's (user decision: a
   section of its own). DBM's figures unit by unit; the LGU site
   ranks them and sets them beside each treasury's own report.
   ============================================================ */

const LGU = 'https://lgu.betterbarmm.com'
const YEARS = Object.keys(ntaShares.region).map(Number).sort((a, b) => a - b)
const proposed = (y: number) => ntaShares.budgetStatus[y] === 'proposed'
const STANDARD = YEARS.filter((y) => !proposed(y)).at(-1)!

const PARTS: HeroPart[] = [
	{ key: 'province', label: 'Provincial governments', tone: 'var(--src-grant)' },
	{ key: 'lgus', label: 'Cities and municipalities', tone: 'var(--src-sdf)' },
	{ key: 'barangays', label: 'Barangays', tone: 'var(--src-tax)' },
	{ key: 'apart', label: 'Not placed in a province', tone: GREY },
]
const amountsIn = (year: number) => {
	const sums: Record<string, number> = { province: 0, lgus: 0, barangays: 0 }
	for (const p of lguProvinces) {
		const area = areaNta(p.slug, year)
		sums.province! += area.province
		sums.lgus! += area.lgus
		sums.barangays! += area.barangays
	}
	// What DBM's regional total holds that no unit does: FY 2022 only, when Maguindanao was still one province.
	const apart = ntaShares.region[year]! - sums.province! - sums.lgus! - sums.barangays!
	return apart > 1e6 ? { ...sums, apart } : sums
}

/* The law's own split, Local Government Code, Section 285. */
const RULES = [
	{ title: '40% of national taxes', note: 'Taken from what the country collected 3 years before. Since FY 2022, after the Supreme Court’s Mandanas ruling, it counts all national taxes, not only those the BIR collects.', split: [['Local governments', 40], ['National government', 60]] },
	{ title: 'Then by level', note: 'Provinces, cities, municipalities and barangays each get a fixed part of that 40%, the same all over the country.', split: [['Provinces', 23], ['Cities', 23], ['Municipalities', 34], ['Barangays', 20]] },
	{ title: 'Then to each one', note: 'By population, by land area, and an equal part for all. Barangays have their own rule: 60% by population and 40% shared equally.', split: [['Population', 50], ['Land area', 25], ['Shared equally', 25]] },
] as const
const TONES = ['var(--src-grant)', 'var(--src-sdf)', 'var(--src-tax)', 'var(--exp-co)']

/** "1 city, 39 municipalities", or whichever of the two it has. */
const countOf = (units: { isCity?: boolean }[]) => {
	const cities = units.filter((u) => u.isCity).length
	const rest = units.length - cities
	return [cities ? `${cities} ${cities === 1 ? 'city' : 'cities'}` : null, rest ? `${rest} ${rest === 1 ? 'municipality' : 'municipalities'}` : null].filter(Boolean).join(', ')
}

export default async function NtaPage({ searchParams }: { searchParams: Promise<{ fy?: string }> }) {
	const asked = Number((await searchParams).fy)
	const fy = YEARS.includes(asked) ? asked : STANDARD
	const before = YEARS.includes(fy - 1) ? fy - 1 : null
	const areas = lguProvinces
		.map((p) => ({
			province: p,
			now: areaNta(p.slug, fy),
			was: before ? areaNta(p.slug, before) : null,
			units: p.municipalities
				.map((m) => {
					const u = ntaShares.units[`${p.slug}/${m.slug}`]
					return { name: `${m.name}${m.isCity && !/city$/i.test(m.name) ? ' City' : ''}`, own: u?.lgu?.[fy], barangays: u?.barangays?.[fy] }
				})
				.sort((a, b) => (b.own ?? 0) + (b.barangays ?? 0) - (a.own ?? 0) - (a.barangays ?? 0)),
		}))
		.sort((a, b) => b.now.total - a.now.total)
	const apart = (amountsIn(fy) as Record<string, number>).apart
	const cell = (v: number | undefined) => (v == null ? <span title='No share listed by DBM'>—</span> : <span title={peso(v)}>{pesoShort(v)}</span>)

	return (
		<>
			<Masthead
				kicker={`Local governments · FY ${fy}`}
				title='National Tax Allotment'
				lead='The share of national taxes that goes to BARMM’s provinces, cities, municipalities and barangays. It is their own money, apart from the regional budget and from what national offices spend here.'
			>
				<YearHero
					path='/nta'
					fy={fy}
					standard={STANDARD}
					label={`For local governments, FY ${fy}`}
					parts={PARTS}
					years={YEARS.map((year) => ({ year, amounts: amountsIn(year), flag: proposed(year) ? 'proposed' : undefined }))}
				>
					<p>
						An allocation, not money received.
						{proposed(fy) ? ` FY ${fy} is DBM’s figure under the budget it proposed; Congress ratified that budget on 23 December 2026 and it was not yet signed as of 25 December.` : ''}
						{apart ? ` In FY ${fy} DBM’s regional total holds ${pesoShort(apart)} more than its list by local government: that list has no share for the 2 Maguindanao provincial governments, which were one province until September 2022.` : ''}
					</p>
				</YearHero>
			</Masthead>

			<section className='tv-wash'>
				<div className='bb-container section-band'>
					<SectionTitle title='By province' lead='Barangays included. Open a province for each city’s and municipality’s share.' className='mb-8'>
						<PartsLegend parts={PARTS.slice(0, 3)} />
					</SectionTitle>
					<div className='overflow-hidden rounded-[var(--dv-r)] border border-[var(--rule)] bg-[var(--paper)]'>
						{areas.map(({ province, now, was, units }) => (
							<details key={province.slug} className='group/area border-t border-[var(--rule-soft)] first:border-t-0'>
								<summary className='grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-5 gap-y-3 px-5 py-5 transition hover:bg-[var(--paper-2)] sm:px-7 lg:grid-cols-[15rem_minmax(0,1fr)_9rem_auto] [&::-webkit-details-marker]:hidden'>
									<span>
										<span className='block font-[family-name:var(--font-display)] text-[1rem] font-bold leading-snug text-[var(--ink)]'>{province.name}</span>
										<span className='mt-0.5 block text-[0.8125rem] text-[var(--ink-3)]'>
											{countOf(province.municipalities)}
										</span>
									</span>
									<span className='order-last col-span-3 lg:order-none lg:col-span-1'>
										<PartsBar parts={PARTS} amounts={{ province: now.province, lgus: now.lgus, barangays: now.barangays }} of={areas[0]!.now.total} />
									</span>
									<span className='text-right'>
										<span className='num block text-[1rem] font-black text-[var(--ink)]' title={peso(now.total)}>{pesoShort(now.total)}</span>
										{was ? <Change now={now.total} before={was.total} className='mt-0.5 block text-[0.75rem]' /> : null}
									</span>
									<CaretRightIcon size={15} weight='bold' aria-hidden='true' className='text-[var(--accent)] transition-transform group-open/area:rotate-90' />
								</summary>
								<div className='px-5 pb-7 sm:px-7'>
									{now.province ? (
										<p className='mb-4 text-[0.875rem] text-[var(--ink-2)]'>
											The provincial government’s own share: <span className='num font-black text-[var(--ink)]' title={peso(now.province)}>{pesoShort(now.province)}</span>
										</p>
									) : null}
									<table className={TABLE}>
										<caption className='sr-only'>{province.name}: each city’s and municipality’s National Tax Allotment, FY {fy}</caption>
										<thead>
											<tr className={HEAD_ROW}>
												<th scope='col' className={TH}>City or municipality</th>
												<th scope='col' className={TH_NUM}>Own share</th>
												<th scope='col' className={`${TH_NUM} hidden sm:table-cell`}>Its barangays</th>
												<th scope='col' className={`${TH_NUM} hidden md:table-cell`}>Together</th>
											</tr>
										</thead>
										<tbody>
											{units.map((u) => (
												<tr key={u.name} className={ROW}>
													<th scope='row' className={`${TD} text-[0.90625rem] font-medium text-[var(--ink)]`}>{u.name}</th>
													<td className={TD_NUM}>{cell(u.own)}</td>
													<td className={`${TD_NUM} hidden sm:table-cell`}>{cell(u.barangays)}</td>
													<td className={`${TD_NUM} hidden md:table-cell`}>{cell(u.own == null && u.barangays == null ? undefined : (u.own ?? 0) + (u.barangays ?? 0))}</td>
												</tr>
											))}
										</tbody>
									</table>
									<a href={`${LGU}${areaHref(province)}`} className='mt-4 ml-auto flex w-fit items-center gap-1.5 text-[0.875rem] font-semibold text-[var(--accent)] hover:underline'>
										{province.name} in the LGU directory <ArrowRightIcon className='size-4 shrink-0' aria-hidden='true' />
									</a>
								</div>
							</details>
						))}
					</div>
				</div>
			</section>

			<section className='bb-container section-band'>
				<SectionTitle title='How each share is set' lead='The Local Government Code sets the split; DBM works out the amounts.' className='mb-8' />
				<ol className='grid gap-4 lg:grid-cols-3'>
					{RULES.map((rule) => (
						<li key={rule.title} className='tv-card'>
							<h3 className='font-[family-name:var(--font-display)] text-[1.25rem] font-extrabold tracking-[-0.02em] text-[var(--ink)]'>{rule.title}</h3>
							<p className='mt-2 text-[0.9375rem] leading-7 text-[var(--ink-2)]'>{rule.note}</p>
							<div className='mt-auto pt-6'>
								<div aria-hidden='true' className='flex h-3 gap-[2px] overflow-hidden rounded-full'>
									{rule.split.map(([name, share], i) => (
										<span key={name} style={{ flexGrow: share, flexBasis: 0, background: name === 'National government' ? GREY : TONES[i] }} />
									))}
								</div>
								<ul className='mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[0.75rem] text-[var(--ink-3)]'>
									{rule.split.map(([name, share], i) => (
										<li key={name} className='inline-flex items-center gap-1.5'>
											<span aria-hidden='true' className='size-2 rounded-[2px]' style={{ background: name === 'National government' ? GREY : TONES[i] }} />
											{name} {share}%
										</li>
									))}
								</ul>
							</div>
						</li>
					))}
				</ol>
				<a href={`${LGU}/nta`} className='mt-8 ml-auto flex w-fit items-center gap-1.5 text-[0.875rem] font-semibold text-[var(--accent)] hover:underline'>
					The highest shares, and what treasurers report receiving <ArrowRightIcon className='size-4 shrink-0' aria-hidden='true' />
				</a>
				<p className='mt-10 border-t border-[var(--rule)] pt-5 text-[0.75rem] leading-6 text-[var(--ink-3)]'>
					Data: <a href={ntaShares.source[0]!.href} target='_blank' rel='noreferrer' className='rule-link'>DBM COMPASS, National Tax Allotment</a>, read{' '}
					{new Date(`${ntaShares.generatedAt}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}. The sharing rules are Sections 284 and 285 of the{' '}
					<a href='https://lawphil.net/statutes/repacts/ra1991/ra_7160_1991.html' target='_blank' rel='noreferrer' className='rule-link'>Local Government Code</a> and{' '}
					<a href='https://lawphil.net/judjuris/juri2018/jul2018/gr_199802_2018.html' target='_blank' rel='noreferrer' className='rule-link'>Mandanas v. Ochoa</a>. Sulu is not included.
				</p>
			</section>
		</>
	)
}
