import fs from 'node:fs'
import path from 'node:path'
import landmarks from '../../../../../datasets/map/landmarks.json'
import { nationalWorks } from '../../_lib/dpwh'
import { KINDS, fundLabel, mpw, mpwFunds } from '../../_lib/mpw'
import { AREA_NAMES, officeBySlug, officesData } from '../../_lib/offices'

/** The map's projects, their shapes, DPWH's points and the hand-built landmarks, fetched the first time the map opens:
 * built once, at build time. */
export const dynamic = 'force-static'

/* UTM zone 51N, the frame of the region map's tiles (Snyder 1987, as build_mpw.py, which checks it against pyproj). */
const A = 6378137
const E2 = (1 / 298.257223563) * (2 - 1 / 298.257223563)
const EP2 = E2 / (1 - E2)
function utm(lon: number, lat: number): [number, number] {
	const p = (lat * Math.PI) / 180
	const n = A / Math.sqrt(1 - E2 * Math.sin(p) ** 2)
	const t = Math.tan(p) ** 2
	const c = EP2 * Math.cos(p) ** 2
	const a = Math.cos(p) * (((lon - 123) * Math.PI) / 180)
	const m = A * ((1 - E2 / 4 - (3 * E2 ** 2) / 64 - (5 * E2 ** 3) / 256) * p - ((3 * E2) / 8 + (3 * E2 ** 2) / 32 + (45 * E2 ** 3) / 1024) * Math.sin(2 * p) + ((15 * E2 ** 2) / 256 + (45 * E2 ** 3) / 1024) * Math.sin(4 * p) - ((35 * E2 ** 3) / 3072) * Math.sin(6 * p))
	const x = 0.9996 * n * (a + ((1 - t + c) * a ** 3) / 6 + ((5 - 18 * t + t * t + 72 * c - 58 * EP2) * a ** 5) / 120) + 500000
	const y = 0.9996 * (m + n * Math.tan(p) * ((a * a) / 2 + ((5 - t + 9 * c + 4 * c * c) * a ** 4) / 24 + ((61 - 58 * t + t * t + 600 * c - 330 * EP2) * a ** 6) / 720))
	return [Math.round(x), Math.round(y)]
}

export function GET() {
	const file = [process.cwd(), path.join(process.cwd(), '../..')].map((r) => path.join(r, 'datasets/public-works/mpw-shapes.json')).find(fs.existsSync)!
	const shapes = (JSON.parse(fs.readFileSync(file, 'utf8')) as { shapes: Record<string, { l?: number[][]; p?: number[] }> }).shapes
	const mapped = mpw.filter((p) => p.at && shapes[p.id])
	return Response.json({
		kinds: KINDS,
		// each fund's code and its words, in the order of how many projects it has
		funds: mpwFunds.map((f) => [f, fundLabel(f)]),
		// id, title, kind, year, cost, ongoing, area, town slug, place, x, y, contractor, fund (index in funds, or -1)
		p: mapped.map((p) => [p.id, p.title, KINDS.indexOf(p.kind as (typeof KINDS)[number]), p.year, p.cost, p.status === 'ongoing' ? 1 : 0, p.area, p.town?.slug ?? null, [p.townName, p.areaName].filter((v, i, a) => v && a.indexOf(v) === i).join(', '), p.at![0], p.at![1], p.contractor, p.fund ? mpwFunds.indexOf(p.fund) : -1]),
		s: mapped.map((p) => shapes[p.id]),
		// DPWH's own: id, name, x, y, year, cost, status, place
		d: nationalWorks.filter((w) => w.lat != null && w.lon != null).map((w) => [w.id, w.name, ...utm(w.lon!, w.lat!), w.year, w.cost, w.status, `${w.town.name}, ${w.areaName}`]),
		// the other offices' projects that have a point: id, title, office (short), kind, year, cost, x, y, place, status, link, units, program, office (full)
		o: officesData.projects
			.filter((p) => p.lat != null && p.lng != null)
			.map((p) => [p.id, p.title, officeBySlug.get(p.office)?.short ?? p.office, p.kind, p.year, p.cost, ...utm(p.lng!, p.lat!), [p.town, p.area ? AREA_NAMES[p.area] : null].filter((v, i, a) => v && a.indexOf(v) === i).join(', '), p.status, p.href, p.units, p.program, officeBySlug.get(p.office)?.name ?? p.office]),
		landmarks: landmarks.parts,
		trusses: landmarks.trusses,
	})
}
