import file from '../../../datasets/budget/national-budget.json'

/* ============================================================
   The national budget, and what of it lands here

   Every line of the national General Appropriations Act held by
   a national office in the region, or for a work that names a
   place in it, FY 2020 to FY 2027, each under one sector. Not
   here: the block grant, tax share and development fund (see
   revenue) and the local governments' National Tax Allotment
   (@betterbarmm/lgu-data/nta), which others budget. Read by
   datasets/budget/scripts/build_national_budget.py from the Acts
   as BetterGov.PH encoded them.

   1.5 MB: server components only. Hand the browser one year.
   ============================================================ */

export type NationalKind = 'office' | 'project'
export type NationalLine = {
	year: number
	area: string
	/** "province/municipality", when the line names one. */
	unit: string | null
	kind: NationalKind
	sector: string
	department: string
	agency: string
	office: string | null
	title: string
	amount: number
}
export type SectorSums = Record<string, number>

/** Oldest first. */
export const nationalYears: number[] = file.years
/** The latest year signed into law. */
export const LATEST_ENACTED = Math.max(...file.years.filter((y) => (file.status as Record<string, string>)[y] === 'enacted'))
export const nationalSource = file.source
export const nationalReadOn: string = file.generatedAt
export const nationalLines = file.lines as NationalLine[]
export const nationalAreas = file.areas
export const nationalSectors = file.sectors

const inBarmm = new Set(file.areas.filter((a) => a.inBarmm).map((a) => a.slug))
export const isInBarmm = (area: string) => inBarmm.has(area)

/** Year → sector → pesos: the part that lands in BARMM, and the whole country. */
export const barmmBySector = file.bySector as unknown as Record<string, SectorSums>
export const countryBySector = file.country as unknown as Record<string, SectorSums>
/** The ARMM's own budget. `sectors` is null in the 2 years the source gives only a total. */
export const armmYears = file.armm as unknown as Record<string, { total: number; sectors: SectorSums | null }>

const summary = file.summary as unknown as Record<string, Record<string, Partial<Record<NationalKind, number>>>>
export const areaTotal = (area: string, year: number) => Object.values(summary[area]?.[year] ?? {}).reduce((a, b) => a + b, 0)
/** What lands in BARMM in a year, by how it gets here. */
export const kindTotal = (kind: NationalKind, year: number) => nationalAreas.reduce((sum, a) => sum + (a.inBarmm ? (summary[a.slug]?.[year]?.[kind] ?? 0) : 0), 0)
export const total = (sums: SectorSums) => Object.values(sums).reduce((a, b) => a + b, 0)
