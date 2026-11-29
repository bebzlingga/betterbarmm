import type { Metadata } from 'next'
import { lguProvinces, unitClass } from '@betterbarmm/lgu-data'
import { finances, funds, incomeClass, row } from '@betterbarmm/lgu-data/fiscal'
import { ntaShare, ntaShares } from '@betterbarmm/lgu-data/nta'
import { LguMasthead } from '../_components/lgu-parts'
import { RegionNtaTrend } from '../_components/region-nta-trend'
import { StatsExplorer, type StatsData, type StatsUnit } from '../_components/stats-explorer'

export const metadata: Metadata = {
	title: 'LGU finances — Local government directory',
	description:
		'Every BARMM province, city and municipality ranked on what it collects and spends: local taxes, the NTA and how much of its income it is, operating income and spending, capital outlay and borrowing, FY 2016 to 2025, with DBM’s NTA allocation for the years after.',
}

/* The SRE lines the ranking reads, and the order they travel in. */
const FIELDS = ['localSources', 'nta', 'ntaDependency', 'operatingIncome', 'operatingExpenditures', 'capitalOutlay', 'borrowings']

export default function StatsPage() {
	const units: StatsUnit[] = lguProvinces.flatMap((province) => [
		...(province.kind === 'Province'
			? [
					{
						key: province.slug,
						name: province.name,
						href: `/${province.slug}#finances`,
						level: 'province' as const,
						meta: 'Province',
						area: province.name,
						type: 'Province' as const,
						klass: incomeClass.units[province.slug]?.['2024']?.class ?? null,
					},
				]
			: []),
		...province.municipalities.map((unit) => ({
			key: `${province.slug}/${unit.slug}`,
			name: unit.name,
			href: `/${province.slug}/${unit.slug}#finances`,
			level: 'town' as const,
			meta: province.name === unit.name ? unitClass(unit) : `${unitClass(unit)} · ${province.name}`,
			area: province.name,
			type: unit.isCity ? ('City' as const) : ('Municipality' as const),
			klass: incomeClass.units[`${province.slug}/${unit.slug}`]?.['2024']?.class ?? null,
		})),
	])

	// Only what the table shows crosses to the browser: seven figures a year.
	const data: StatsData = {}
	for (const unit of units) {
		for (const year of finances.years) {
			const sre = row(finances, unit.key, year)
			if (!sre) continue
			const dependency = row(funds.dependency, unit.key, year)?.ntaDependency
			data[unit.key] ??= {}
			data[unit.key]![year] = FIELDS.map((field) =>
				field === 'ntaDependency' ? (typeof dependency === 'number' ? dependency : null) : (sre[field] as number | null),
			)
		}
		// DBM's NTA allocation for the years BLGF has not reported yet.
		for (const year of ntaShares.years) {
			const nta = ntaShare(unit.key, year)
			if (nta == null) continue
			data[unit.key] ??= {}
			data[unit.key]![year] = FIELDS.map((field) => (field === 'nta' ? nta : null))
		}
	}

	return (
		<>
			<LguMasthead
				kicker='The money · Bangsamoro'
				name='Finances'
				chart
				note='Every province, city and municipality, ranked on what its treasurer reported to the Bureau of Local Government Finance. These are actual income and spending, not budgets. Filter, then sort any column.'
			>
				<RegionNtaTrend />
			</LguMasthead>

			<section className='bb-container bb-section'>
				<StatsExplorer years={[...finances.years, ...ntaShares.years]} ntaOnly={ntaShares.years} fields={FIELDS} units={units} data={data} />

				<div className='mt-10 space-y-2 text-[0.8125rem] leading-6 text-[var(--ink-3)]'>
					<p>
						<a href='/csv/lgus' className='rule-link font-semibold text-[var(--ink)]' download>
							Download every unit&rsquo;s figures, every year, as CSV
						</a>
					</p>
					<p>
						<strong className='font-semibold text-[var(--ink-2)]'>Local taxes and fees</strong> are what the
						unit raises itself: real property tax, business tax, fees and charges.{' '}
						<strong className='font-semibold text-[var(--ink-2)]'>NTA share</strong> is BLGF&rsquo;s
						own ratio of the National Tax Allotment to regular income.
					</p>
					<p>
						Source:{' '}
						<a href='https://blgf.gov.ph/lgu-fiscal-data/' target='_blank' rel='noreferrer' className='rule-link'>
							BLGF Statement of Receipts and Expenditures by LGU
						</a>
						, FY 2016–2025, and for FY {ntaShares.years.join(' and ')}, the NTA allocation on{' '}
						<a href='https://compass.dbm.gov.ph/nta' target='_blank' rel='noreferrer' className='rule-link'>
							DBM&rsquo;s COMPASS portal
						</a>
. Each area&rsquo;s whole allocation, barangays included, is on{' '}
						<a href='/nta' className='rule-link'>
							National Tax Allotment
						</a>
						. Barangays file none, so they are not here; the eight Special Geographic Area
						towns, created in 2024, have no rows yet.
					</p>
				</div>
			</section>
		</>
	)
}
