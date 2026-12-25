import { joinRenames } from '@betterbarmm/budget-data/trends'

export { joinRenames }
import trends from '../../../../datasets/budget/trends.json'

/* ============================================================
   What the region has been given, year on year

   The long view. Every Act is loaded now, so the series come
   off the Acts themselves rather than off the old seven-year
   extract — `packages/budget-data/src/build-trends.mts` reduces
   them to the few hundred integers a chart draws, and refuses to
   write the file if any office's latest figure disagrees with
   the one that Act was checked against.

   It runs FY 2020 to FY 2026, all seven. The file it replaced
   started at FY 2021 and carried no line for thirteen of the
   forty-four offices, because it could only match what the old
   extract's office codes matched.

   An office with fewer than two points has no line and falls
   back to the region's: a single column is not a trend, and an
   office the Act had not created yet was not given nothing.
   ============================================================ */

type Series = [year: number, total: number][]

export type Line = { slug: string; name: string; series: Series }

// `number[][]` is all TypeScript can infer from the JSON. The pairs are
// guaranteed by `build-trends.mts`, which is the only thing that writes it.
const TRENDS = trends as unknown as {
	meta: { years: number[]; notes: string[] }
	region: Series
	offices: Line[]
	sectors: Line[]
	areas: Line[]
}

/** The region's own series, for prose that has to quote it. */
export const regionTrend: Series = TRENDS.region ?? []

const index = (lines: Line[]) => new Map(lines.map((one) => [one.slug, one.series]))

const OFFICES = index(TRENDS.offices)
const SECTORS = index(TRENDS.sectors)
const AREAS = index(TRENDS.areas)

/** Every line in a grouping, largest last-year first — for the pages that
    compare them rather than look one up. */
export const officeLines: Line[] = TRENDS.offices
export const sectorLines: Line[] = TRENDS.sectors
export const areaLines: Line[] = TRENDS.areas

/** The years the series run across, oldest first. */
export const trendYears: number[] = TRENDS.meta.years

/* Every office's line under every name the Acts print it by. The trend file
   keys a line by the name's slug, so a renamed office — the interior ministry
   is printed three ways — is several lines there; `joinRenames` makes them one,
   and each of the old slugs is pointed at the joined line too, so an older
   year's page draws the same span as this year's. */
const JOINED = new Map<string, Series>()
for (const line of joinRenames(TRENDS.offices)) {
	const names = new Set([line.name, ...(line.was ?? [])])
	for (const one of TRENDS.offices)
		if (names.has(one.name) && one.series.every(([year]) => line.series.some(([at]) => at === year)))
			JOINED.set(one.slug, line.series)
}

/** One office's line, under all its names, where the Acts carry more than a
    single year of it. */
export const officeTrend = (slug: string): Series | undefined => JOINED.get(slug) ?? OFFICES.get(slug)

/** One sector's line. These overlap between sectors and are never summed. */
export const sectorTrend = (slug: string): Series | undefined => SECTORS.get(slug)

/** One area's line — the itemised projects there, not its whole budget. */
export const areaTrend = (slug: string): Series | undefined => AREAS.get(slug)
