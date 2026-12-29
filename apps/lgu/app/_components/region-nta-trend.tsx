import { finances, row } from '@betterbarmm/lgu-data/fiscal'
import { lguProvinces } from '@betterbarmm/lgu-data'
import { ntaCoverage, ntaShares } from '@betterbarmm/lgu-data/nta'

/* What all of BARMM's local governments reported receiving as NTA, year by
   year. The old Maguindanao province, filed apart before its 2022 split, is
   added in; the count of units reporting each year is printed with it. */
const NTA_TREND = finances.years.map((year) => {
	let total = 0
	let units = 0
	for (const table of [finances.units, finances.former]) {
		for (const key of Object.keys(table)) {
			const nta = Number(row({ ...finances, units: table }, key, year)?.nta) || 0
			if (nta) {
				total += nta
				units += 1
			}
		}
	}
	return { year, total, units, allocated: false }
})

// DBM's allocation to the same units: provinces, cities and towns, barangays left out.
for (const year of ntaShares.years) {
	NTA_TREND.push({
		year,
		total: Object.values(ntaShares.units).reduce((t, u) => t + (u.province?.[year] ?? 0) + (u.lgu?.[year] ?? 0), 0),
		units: Object.values(ntaShares.units).filter((u) => u.province?.[year] != null || u.lgu?.[year] != null).length,
		allocated: true,
	})
}

/* Units DBM pays only through their barangays, by name. */
const NO_OWN = lguProvinces.flatMap((p) => p.municipalities.filter((m) => ntaCoverage().withoutOwnShare.includes(`${p.slug}/${m.slug}`)).map((m) => m.name))
const LAST = ntaShares.years.at(-1)!

export function RegionNtaTrend() {
	const top = Math.max(...NTA_TREND.map((y) => y.total))
	const cols = { gridTemplateColumns: `repeat(${NTA_TREND.length}, minmax(0, 1fr))` }
	return (
		<figure className='m-0 mt-16 lg:mt-20'>
			<div className='grid h-48 items-end gap-1.5 sm:gap-4' style={cols}>
				{NTA_TREND.map(({ year, total, allocated }) => (
					<div key={year} className='flex h-full flex-col items-center justify-end'>
						<span className='num mb-1.5 whitespace-nowrap text-[0.59375rem] text-[var(--ink-2)] sm:text-[0.78125rem]'>
							<span className='sm:hidden'>{(total / 1e9).toFixed(1)}B</span>
							<span className='hidden sm:inline'>₱{(total / 1e9).toFixed(1)}B</span>
						</span>
						<div
							className='w-full max-w-16'
							style={{
								height: `calc(${(total / top) * 100}% - 1.5rem)`,
								background: 'linear-gradient(to top, transparent, var(--accent))',
								opacity: allocated ? 0.5 : 1,
							}}
							title={`FY ${year}: ₱${total.toLocaleString('en-PH', { maximumFractionDigits: 0 })}`}
						/>
					</div>
				))}
			</div>
			<div className='grid gap-1.5 border-t border-[var(--rule)] pt-2 sm:gap-4' style={cols}>
				{NTA_TREND.map(({ year }) => (
					<span key={year} className='num text-center text-[0.65625rem] text-[var(--ink-3)] sm:text-[0.75rem]'>
						<span className='sm:hidden'>’{String(year).slice(2)}</span>
						<span className='hidden sm:inline'>{year}</span>
					</span>
				))}
			</div>
			<figcaption className='mt-4 flex flex-wrap items-baseline justify-between gap-2'>
				<span className='text-[0.78125rem] font-semibold text-[var(--ink)]'>
					National Tax Allotment received by BARMM’s local governments, by year
				</span>
				<span className='text-[0.6875rem] text-[var(--ink-3)]'>
					Reported to BLGF by {Math.min(...NTA_TREND.map((y) => y.units))}–{Math.max(...NTA_TREND.filter((y) => !y.allocated).map((y) => y.units))}{' '}
					units a year; FY {finances.years.at(-1)} is preliminary. FY {ntaShares.years.join(' and ')}, lighter, are DBM&rsquo;s allocation to the{' '}
					{NTA_TREND.at(-1)!.units} provinces, cities and municipalities with a share of their own
					{ntaShares.budgetStatus[LAST] === 'proposed' ? ` (FY ${LAST} under the national budget it proposed)` : ntaShares.budgetStatus[LAST] === 'final' ? ` (FY ${LAST} is final)` : ''}. Barangays are left
					out, so these are smaller than the regional total on the{' '}
					<a href='/nta' className='rule-link'>
						NTA page
					</a>
					{NO_OWN.length ? `; ${NO_OWN.join(' and ')} have no municipal share of their own yet` : ''}. The 2022 jump is the Mandanas ruling.
				</span>
			</figcaption>
		</figure>
	)
}
