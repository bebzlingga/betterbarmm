import { csvResponse } from '@betterbarmm/editorial/csv'
import { isInBarmm, nationalAreas, nationalLines, nationalSectors } from '@betterbarmm/budget-data/national'

export const dynamic = 'force-static'

const areas = new Map(nationalAreas.map((a) => [a.slug, a.name]))
const sectors = new Map(nationalSectors.map((s) => [s.slug, s.name]))

/** Every line, every year. */
export function GET() {
	return csvResponse(
		'national-budget-lines-for-the-bangsamoro',
		['Fiscal year', 'Area', 'In BARMM', 'Sector', 'Department', 'Agency', 'Office', 'Line', 'Amount (PHP)'],
		nationalLines.map((l) => [l.year, areas.get(l.area), isInBarmm(l.area) ? 'yes' : 'no', sectors.get(l.sector), l.department, l.agency, l.office, l.title, l.amount]),
	)
}
