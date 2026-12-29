/* ============================================================
   National Tax Allotment, by local government

   The NTA (the IRA before the Mandanas ruling) is each LGU's
   share of national taxes — for most BARMM towns, nearly all of
   the money they have. Two records, never mixed: `nta` below is what
   each treasurer reported receiving to the Bureau of Local Government
   Finance, year by year (for FY 2025 it agrees with DBM's provincial
   and city totals to the peso); `ntaShares` is the allocation DBM
   sets for every LGU and its barangays, which its COMPASS portal
   publishes unit by unit.

   It is the LGU's own share. Barangay NTA is paid to the barangays
   and is not in it. A missing year is a town that did not report,
   not a town that got nothing.
   ============================================================ */

import file from '../../../datasets/lgu/nta.json'

/** Pesos by fiscal year, keyed "2025". A year the LGU did not report is absent. */
export type NtaByYear = Record<string, number>

export type NtaUnit = {
	/** The province government's own share. Set on a province's key only. */
	province?: NtaByYear
	/** The city or municipality's own share, barangays excluded. */
	lgu?: NtaByYear
	/** Total of the unit's barangays' shares, where published. Not yet published for BARMM. */
	barangays?: NtaByYear
}

export const nta = file as {
	name: string
	generatedAt: string
	source: { label: string; href: string; fiscalYear: number }[]
	note: string
	years: number[]
	units: Record<string, NtaUnit>
}

/**
 * The NTA for a province (`ntaFor('lanao-del-sur')`) or a town in it
 * (`ntaFor('lanao-del-sur', 'marawi')`), by directory slug. Null where
 * nothing was reported — the eight Special Geographic Area towns, so far.
 */
export function ntaFor(provinceSlug: string, unitSlug?: string): NtaUnit | null {
	return nta.units[unitSlug ? `${provinceSlug}/${unitSlug}` : provinceSlug] ?? null
}

import sharesFile from '../../../datasets/lgu/nta-shares.json'

/**
 * DBM's NTA allocation by LGU, from its COMPASS portal: the year in force
 * and the next. An allocation, not a receipt — the BLGF figures in
 * `finances` are what treasurers reported receiving.
 */
export const ntaShares = sharesFile as {
	name: string
	generatedAt: string
	source: { label: string; href: string }[]
	note: string
	years: number[]
	/** Where each year's shares stand: "proposed" under a budget not yet passed, "final" by a DBM memorandum, "enacted" once the budget is law. */
	budgetStatus: Record<string, 'enacted' | 'final' | 'proposed'>
	/** DBM's BARMM total, barangays included. */
	region: Record<string, number>
	/** How many barangays DBM lists with a share, by year. */
	barangaysListed: Record<string, number>
	units: Record<string, NtaUnit>
}

/** The unit's own allocation for a year: a province's, or a city's or town's. */
export function ntaShare(unitKey: string, year: number): number | null {
	const unit = ntaShares.units[unitKey]
	return (unitKey.includes('/') ? unit?.lgu : unit?.province)?.[String(year)] ?? null
}

/**
 * A province's (or Cotabato City's, or the Special Geographic Area's) whole
 * DBM allocation for a year, by level: the province government's own share,
 * its cities and municipalities, and their barangays.
 */
export function areaNta(areaSlug: string, year: number) {
	const y = String(year)
	const province = ntaShares.units[areaSlug]?.province?.[y] ?? 0
	let lgus = 0
	let barangays = 0
	for (const [key, unit] of Object.entries(ntaShares.units)) {
		if (!key.startsWith(`${areaSlug}/`)) continue
		lgus += unit.lgu?.[y] ?? 0
		barangays += unit.barangays?.[y] ?? 0
	}
	return { province, lgus, barangays, total: province + lgus + barangays }
}

/**
 * The one NTA year every page headlines: the latest DBM has set. Chosen from
 * the data, not the clock, so a static build cannot drift a year behind its
 * neighbours; the label says whether that year's budget is law yet.
 */
export const NTA_YEAR = ntaShares.years.at(-1)!

/** "FY 2028, proposed national budget", "FY 2027, final" or "FY 2026": how a figure for `year` is labelled. */
export function ntaYearLabel(year: number = NTA_YEAR): string {
	const status = ntaShares.budgetStatus[String(year)]
	return `FY ${year}${status === 'proposed' ? ', proposed national budget' : status === 'final' ? ', final' : ''}`
}

/** What DBM's regional total for a year is made of: units with a share of their own, and barangays. */
export function ntaCoverage(year: number = NTA_YEAR) {
	const y = String(year)
	const entries = Object.entries(ntaShares.units)
	const own = entries.filter(([key, unit]) => key.includes('/') && unit.lgu?.[y] != null)
	return {
		provinces: entries.filter(([, unit]) => unit.province?.[y] != null).length,
		lgus: own.length,
		barangays: ntaShares.barangaysListed[y] ?? 0,
		/** Units DBM pays only through their barangays: no share of their own. */
		withoutOwnShare: entries.filter(([key, unit]) => key.includes('/') && unit.lgu?.[y] == null).map(([key]) => key),
	}
}
