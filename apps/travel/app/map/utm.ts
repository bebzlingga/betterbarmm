/* Latitude and longitude to the map's metres and back. The map is drawn in UTM zone 51N on WGS 84 (packages/map/src/data.js);
   these are Snyder's series (USGS Professional Paper 1395), good to well under a metre this close to the central meridian. */

const a = 6378137
const f = 1 / 298.257223563
const k0 = 0.9996
const e2 = f * (2 - f)
const ep2 = e2 / (1 - e2)
const L0 = (123 * Math.PI) / 180 // zone 51's central meridian, 123° E
const rad = Math.PI / 180
const M1 = 1 - e2 / 4 - (3 * e2 ** 2) / 64 - (5 * e2 ** 3) / 256

/** Degrees north and east to [x, y] metres. */
export function toUtm(lat: number, lon: number): [number, number] {
	const p = lat * rad
	const sin = Math.sin(p)
	const cos = Math.cos(p)
	const N = a / Math.sqrt(1 - e2 * sin * sin)
	const T = Math.tan(p) ** 2
	const C = ep2 * cos * cos
	const A = cos * (lon * rad - L0)
	const M = a * (M1 * p - ((3 * e2) / 8 + (3 * e2 ** 2) / 32 + (45 * e2 ** 3) / 1024) * Math.sin(2 * p) + ((15 * e2 ** 2) / 256 + (45 * e2 ** 3) / 1024) * Math.sin(4 * p) - ((35 * e2 ** 3) / 3072) * Math.sin(6 * p))
	const x = k0 * N * (A + ((1 - T + C) * A ** 3) / 6 + ((5 - 18 * T + T * T + 72 * C - 58 * ep2) * A ** 5) / 120) + 500000
	const y = k0 * (M + N * Math.tan(p) * ((A * A) / 2 + ((5 - T + 9 * C + 4 * C * C) * A ** 4) / 24 + ((61 - 58 * T + T * T + 600 * C - 330 * ep2) * A ** 6) / 720))
	return [x, y]
}

/** [x, y] metres to degrees [north, east]. */
export function fromUtm(x: number, y: number): [number, number] {
	const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2))
	const mu = y / k0 / (a * M1)
	const p1 = mu + ((3 * e1) / 2 - (27 * e1 ** 3) / 32) * Math.sin(2 * mu) + ((21 * e1 ** 2) / 16 - (55 * e1 ** 4) / 32) * Math.sin(4 * mu) + ((151 * e1 ** 3) / 96) * Math.sin(6 * mu) + ((1097 * e1 ** 4) / 512) * Math.sin(8 * mu)
	const sin = Math.sin(p1)
	const cos = Math.cos(p1)
	const N = a / Math.sqrt(1 - e2 * sin * sin)
	const T = Math.tan(p1) ** 2
	const C = ep2 * cos * cos
	const R = (a * (1 - e2)) / (1 - e2 * sin * sin) ** 1.5
	const D = (x - 500000) / (N * k0)
	const lat = p1 - ((N * Math.tan(p1)) / R) * ((D * D) / 2 - ((5 + 3 * T + 10 * C - 4 * C * C - 9 * ep2) * D ** 4) / 24 + ((61 + 90 * T + 298 * C + 45 * T * T - 252 * ep2 - 3 * C * C) * D ** 6) / 720)
	const lon = L0 + (D - ((1 + 2 * T + C) * D ** 3) / 6 + ((5 - 2 * C + 28 * T - 3 * C * C + 8 * ep2 + 24 * T * T) * D ** 5) / 120) / cos
	return [lat / rad, lon / rad]
}

// self-check: bun apps/travel/app/map/utm.ts
if ((import.meta as { main?: boolean }).main) {
	// Cotabato City Hall, 7.2236° N 124.2467° E, lands within 6 km of the middle of the city as the map labels it (633850, 796409)
	const [x, y] = toUtm(7.2236, 124.2467)
	console.assert(Math.abs(x - 633850) < 6000 && Math.abs(y - 796409) < 6000, `Cotabato at ${x}, ${y}`)
	for (const [la, lo] of [[7.2236, 124.2467], [5.03, 119.77], [8.0, 124.29]]) {
		const [b, c] = fromUtm(...toUtm(la!, lo!))
		console.assert(Math.abs(b - la!) < 1e-7 && Math.abs(c - lo!) < 1e-7, `round trip ${la}, ${lo} → ${b}, ${c}`)
	}
	console.log('utm ok', x.toFixed(0), y.toFixed(0))
}
