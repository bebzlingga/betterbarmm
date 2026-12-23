'use client'

import { SquaresFourIcon } from '@phosphor-icons/react'
import { FunnelSimpleIcon } from '@phosphor-icons/react'
import { CaretLeftIcon, CaretRightIcon, CompassIcon, CornersOutIcon, InfoIcon, MagnifyingGlassIcon, MinusIcon, PlusIcon, XIcon } from '@phosphor-icons/react'
import { Select } from '@betterbarmm/editorial'
import { MapScene, controls, lift, type Solid } from '@betterbarmm/map'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { KIND_ICON } from './kind-icon'

/* ============================================================
   The map of what is being built

   The travel workspace's map of the Bangsamoro (the same engine, tiles and
   look, read from travel.betterbarmm.com), with the Ministry of Public
   Works' projects painted onto the ground: each road as the line its
   engineers drew in E-BARMM, each bridge, water system, port and
   building as a dot, coloured by kind. DPWH's own projects can be laid
   over them as ink squares. A tap on a line or a dot opens it.
   ============================================================ */

const TILES = process.env.NEXT_PUBLIC_MAP_TILES ?? 'https://travel.betterbarmm.com/map/v1'
const REGION = { x: 385000, y: 705000 }
const regionScale = (m: MapScene) => Math.min(m.w / 760000, m.h / 300000)

export type MapData = {
	kinds: string[]
	funds: [string, string][]
	/** id, title, kind, year, cost, ongoing, area, town slug, place, x, y, contractor, fund (index in funds, or -1) */
	p: [string, string, number, number | null, number, 0 | 1, string | null, string | null, string, number, number, string | null, number][]
	s: { l?: number[][]; p?: number[] }[]
	/** DPWH: id, name, x, y, year, cost, status, place */
	d: [string, string, number, number, number | null, number | null, string | null, string][]
	/** other offices: id, title, office, kind, year, cost, x, y, place, status, link, units, program, office's full name */
	o: [string, string, string, string, number | null, number | null, number, number, string, string | null, string | null, number | null, string | null, string][]
	landmarks: unknown[]
	trusses: { n: string; at: number[]; h: number; c: string }[]
}

/** Each kind's colour on the map, dark enough to read on the pale ground. */
export const KIND_COLOR: Record<string, string> = {
	Road: '#d1402c',
	Bridge: '#15171a',
	Footbridge: '#6d4aa8',
	Water: '#1677b3',
	'Flood control': '#c27c0e',
	Port: '#0f5f6e',
	Building: '#b4337a',
	Lighting: '#d49b00',
	Other: '#6b7078',
}
const DPWH_COLOR = '#4d525a'
const AGENCIES: [string, string][] = [
	['mpw', 'Ministry of Public Works'],
	['dpwh', 'DPWH (national)'],
	['other', 'Other BARMM offices'],
	['all', 'All of them'],
]
const OTHER_COLOR = '#0f5f6e'
const n = (x: number) => x.toLocaleString('en-PH')
const kindIcon = (k: string) => {
	const Icon = KIND_ICON[k] ?? SquaresFourIcon
	return <Icon size={16} weight='bold' style={{ color: KIND_COLOR[k] ?? '#15171a' }} />
}

const AREAS = [
	{ slug: 'cotabato-city', name: 'Cotabato City' },
	{ slug: 'lanao-del-sur', name: 'Lanao del Sur' },
	{ slug: 'maguindanao-del-norte', name: 'Maguindanao del Norte' },
	{ slug: 'maguindanao-del-sur', name: 'Maguindanao del Sur' },
	{ slug: 'special-geographic-area', name: 'Special Geographic Area' },
	{ slug: 'basilan', name: 'Basilan' },
	{ slug: 'tawi-tawi', name: 'Tawi-Tawi' },
]

type Label = [string, number, number, 'prov' | 'lgu' | 'brgy' | 'peak' | 'island' | 'water', number, string]
type Lgu = { slug: string; name: string; prov: string; provName: string; at: [number, number]; box: [number, number, number, number]; pop: number | null; area: number }
type Hit = { t: 'p' | 'd' | 'o'; i: number }

/** When each kind of name appears, in pixels per metre: [from, until] (the travel map's). */
const SHOW: Record<Label[3], (rank: number) => [number, number]> = {
	prov: () => [0, 0.011],
	lgu: (r) => (r === 1 ? [0.0024, 0.5] : [0.0055, 0.5]),
	brgy: () => [0.05, 1.2],
	peak: (r) => (r <= 2 ? [0.007, 0.6] : [0.025, 0.6]),
	island: (r) => (r <= 2 ? [0.003, 0.3] : [0.02, 0.4]),
	water: (r) => (r <= 1 ? [0.0016, 0.2] : [0.018, 0.4]),
}

const peso = (n: number) => (n >= 1e9 ? `₱${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `₱${(n / 1e6).toFixed(1)}M` : `₱${Math.round(n).toLocaleString('en-PH')}`)

/* ---- where everything is: a grid of 16 km cells, each listing what crosses it ---- */
const CELL = 16384
type Index = { cells: Map<string, number[]>; box: Float64Array; stamp: Uint32Array; n: number }
function grid(boxes: [number, number, number, number][]): Index {
	const cells = new Map<string, number[]>()
	const box = new Float64Array(boxes.length * 4)
	boxes.forEach(([x0, y0, x1, y1], i) => {
		box.set([x0, y0, x1, y1], i * 4)
		for (let a = Math.floor(x0 / CELL); a <= Math.floor(x1 / CELL); a++)
			for (let b = Math.floor(y0 / CELL); b <= Math.floor(y1 / CELL); b++) {
				const k = `${a}_${b}`
				const c = cells.get(k)
				if (c) c.push(i)
				else cells.set(k, [i])
			}
	})
	return { cells, box, stamp: new Uint32Array(boxes.length), n: 0 }
}
function query(ix: Index, x0: number, y0: number, x1: number, y1: number) {
	const out: number[] = []
	const n = ++ix.n
	for (let a = Math.floor(x0 / CELL); a <= Math.floor(x1 / CELL); a++)
		for (let b = Math.floor(y0 / CELL); b <= Math.floor(y1 / CELL); b++)
			for (const i of ix.cells.get(`${a}_${b}`) ?? []) {
				if (ix.stamp[i] === n) continue
				ix.stamp[i] = n
				const q = i * 4
				if (ix.box[q]! <= x1 && ix.box[q + 2]! >= x0 && ix.box[q + 1]! <= y1 && ix.box[q + 3]! >= y0) out.push(i)
			}
	return out
}
const segDist = (px: number, py: number, ax: number, ay: number, bx: number, by: number) => {
	const dx = bx - ax
	const dy = by - ay
	const t = dx || dy ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))) : 0
	return Math.hypot(px - ax - t * dx, py - ay - t * dy)
}

export function WorksMap({ data, onClose }: { data: MapData; onClose?: () => void }) {
	const canvas = useRef<HTMLCanvasElement>(null)
	const layer = useRef<HTMLDivElement>(null)
	const tip = useRef<HTMLDivElement>(null)
	const scene = useRef<MapScene | null>(null)
	const [failed, setFailed] = useState(false)
	const [labels, setLabels] = useState<Label[]>([])
	const [lgus, setLgus] = useState<Lgu[]>([])
	const [open, setOpen] = useState<Hit | null>(null)
	const [lgu, setLgu] = useState<Lgu | null>(null)
	const [kind, setKind] = useState('all')
	const [status, setStatus] = useState('all')
	const [area, setArea] = useState('all')
	// who built it: the ministry (its tracker), the national DPWH, or both
	const [agency, setAgency] = useState('mpw')
	const [year, setYear] = useState('all')
	const [fund, setFund] = useState('all')
	const dpwh = (agency === 'all' || agency === 'dpwh') && fund === 'all'
	const others = (agency === 'all' || agency === 'other') && fund === 'all'
	const [filtersOpen, setFiltersOpen] = useState(false)
	const bar = useRef<HTMLDivElement>(null)
	const active = [area !== 'all', kind !== 'all', status !== 'all', year !== 'all', fund !== 'all', agency !== 'mpw'].filter(Boolean).length
	const clearFilters = () => {
		setArea('all')
		setKind('all')
		setStatus('all')
		setYear('all')
		setFund('all')
		setAgency('mpw')
	}
	// the panel shuts on Escape or a press outside the bar (a menu's list opens inside the panel, so it counts as in)
	useEffect(() => {
		if (!filtersOpen) return
		const down = (e: PointerEvent) => !bar.current?.contains(e.target as Node) && setFiltersOpen(false)
		const key = (e: KeyboardEvent) => e.key === 'Escape' && setFiltersOpen(false)
		document.addEventListener('pointerdown', down)
		document.addEventListener('keydown', key)
		return () => {
			document.removeEventListener('pointerdown', down)
			document.removeEventListener('keydown', key)
		}
	}, [filtersOpen])
	const [query_, setQuery] = useState('')
	const [about, setAbout] = useState(false)
	const [az, setAz] = useState(0)

	const ix = useMemo(() => {
		const boxes: [number, number, number, number][] = data.s.map((s, i) => {
			let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
			const take = (f: number[]) => {
				for (let k = 0; k < f.length; k += 2) {
					x0 = Math.min(x0, f[k]!)
					x1 = Math.max(x1, f[k]!)
					y0 = Math.min(y0, f[k + 1]!)
					y1 = Math.max(y1, f[k + 1]!)
				}
			}
			s.l?.forEach(take)
			if (s.p) take(s.p)
			if (x0 === Infinity) [x0, y0, x1, y1] = [data.p[i]![9], data.p[i]![10], data.p[i]![9], data.p[i]![10]]
			return [x0, y0, x1, y1]
		})
		return { p: grid(boxes), d: grid(data.d.map((d) => [d[2], d[3], d[2], d[3]])), o: grid(data.o.map((o) => [o[6], o[7], o[6], o[7]])) }
	}, [data])
	// the areas with projects on the map, in the travel map's order
	const areas = useMemo(() => AREAS.filter((a) => data.p.some((p) => p[6] === a.slug)), [data])

	/* ---- which projects show, by the filters ---- */
	const shown = useMemo(() => {
		const k = data.kinds.indexOf(kind)
		const y = Number(year)
		const f = data.funds.findIndex(([code]) => code === fund)
		return Uint8Array.from(data.p, (p) =>
			Number((agency === 'mpw' || agency === 'all') && (kind === 'all' || p[2] === k) && (status === 'all' || p[5] === Number(status === 'ongoing')) && (year === 'all' || p[3] === y) && (fund === 'all' || p[12] === f)),
		)
	}, [data, kind, status, year, fund, agency])
	// DPWH's points by year; its record has no kind, status or fund to match the ministry's
	const shownCount = useMemo(() => shown.reduce((a, b) => a + b, 0), [shown])
	const dShown = useMemo(() => Uint8Array.from(data.d, (d) => Number(year === 'all' || d[4] === Number(year))), [data, year])
	// the other offices' by year and kind, where the kind is one the ministry's list has
	const oShown = useMemo(() => Uint8Array.from(data.o, (o) => Number((year === 'all' || o[4] === Number(year)) && (kind === 'all' || o[3] === kind) && (status === 'all' || o[9] === status))), [data, year, kind, status])
	const years = useMemo(() => [...new Set([...data.p.map((p) => p[3]), ...data.d.map((d) => d[4])].filter((y): y is number => y != null))].sort((a, b) => b - a), [data])
	/* the round views along the bottom: the shown projects of the chosen area, newest and largest first (as on the
	   travel map, the area picks the row, not the map) */
	const strip = useMemo(() => {
		const out: number[] = []
		data.p.forEach((p, i) => shown[i] && (area === 'all' || p[6] === area) && out.push(i))
		return out.sort((a, b) => (data.p[b]![3] ?? 0) - (data.p[a]![3] ?? 0) || data.p[b]![4] - data.p[a]![4]).slice(0, 150)
	}, [data, shown, area])

	/* ---- the paint: drawn onto each piece of ground by the engine, so it lies on the hills ---- */
	const paint = useRef<(g: CanvasRenderingContext2D, x: number, y: number, size: number, px: number) => void>(() => {})
	useEffect(() => {
		paint.current = (g, x0, y0, size, px) => {
			const s = px / size
			const X = (x: number) => (x - x0) * s
			const Y = (y: number) => px - (y - y0) * s
			const pad = 24 / s
			const ids = query(ix.p, x0 - pad, y0 - pad, x0 + size + pad, y0 + size + pad).filter((i) => shown[i])
			g.save()
			g.lineJoin = g.lineCap = 'round'
			// roads and lines: a white casing, then the colour, a kind at a time
			const w = Math.max(1.7, Math.min(16, 9 * s))
			for (const pass of [0, 1])
				for (let k = 0; k < data.kinds.length; k++) {
					g.beginPath()
					let any = false
					for (const i of ids) {
						if (data.p[i]![2] !== k) continue
						for (const f of data.s[i]!.l ?? []) {
							g.moveTo(X(f[0]!), Y(f[1]!))
							for (let q = 2; q < f.length; q += 2) g.lineTo(X(f[q]!), Y(f[q + 1]!))
							any = true
						}
					}
					if (!any) continue
					g.strokeStyle = pass ? KIND_COLOR[data.kinds[k]!]! : 'rgba(255,255,255,.92)'
					g.lineWidth = pass ? w : w + 2.6
					g.stroke()
				}
			// the open project, if it is a line: the whole of it lit, over everything else
			const lit = open?.t === 'p' ? data.s[open.i]!.l : undefined
			if (lit?.length) {
				g.beginPath()
				for (const f of lit) {
					g.moveTo(X(f[0]!), Y(f[1]!))
					for (let q = 2; q < f.length; q += 2) g.lineTo(X(f[q]!), Y(f[q + 1]!))
				}
				for (const [style, width] of [['rgba(232,76,61,.3)', w + 14], ['#fff', w + 6], ['#e84c3d', w + 2]] as const) {
					g.strokeStyle = style
					g.lineWidth = width
					g.stroke()
				}
			}
			// structures: a dot each, ringed in white
			const r = Math.max(2.4, Math.min(7, 5 * s))
			for (let k = 0; k < data.kinds.length; k++) {
				g.beginPath()
				let any = false
				for (const i of ids) {
					const p = data.p[i]!
					if (p[2] !== k || data.s[i]!.l?.length) continue
					const pts = data.s[i]!.p ?? [p[9], p[10]]
					// far out, one dot a project; near, each point it was drawn with
					const all = s > 0.02 ? pts : [p[9], p[10]]
					for (let q = 0; q < all.length; q += 2) {
						const cx = X(all[q]!)
						const cy = Y(all[q + 1]!)
						g.moveTo(cx + r, cy)
						g.arc(cx, cy, r, 0, Math.PI * 2)
						any = true
					}
				}
				if (!any) continue
				g.fillStyle = KIND_COLOR[data.kinds[k]!]!
				g.strokeStyle = '#fff'
				g.lineWidth = 1.3
				g.fill()
				g.stroke()
			}
			// DPWH's, as ink squares
			if (dpwh) {
				const d = Math.max(2.2, Math.min(6, 4 * s))
				g.beginPath()
				for (const i of query(ix.d, x0 - pad, y0 - pad, x0 + size + pad, y0 + size + pad)) if (dShown[i]) g.rect(X(data.d[i]![2]) - d, Y(data.d[i]![3]) - d, d * 2, d * 2)
				g.fillStyle = '#fff'
				g.strokeStyle = DPWH_COLOR
				g.lineWidth = 1.6
				g.fill()
				g.stroke()
			}
			// the other offices', as teal diamonds
			if (others) {
				const d = Math.max(2.8, Math.min(7, 5 * s))
				g.beginPath()
				for (const i of query(ix.o, x0 - pad, y0 - pad, x0 + size + pad, y0 + size + pad)) {
					if (!oShown[i]) continue
					const cx = X(data.o[i]![6])
					const cy = Y(data.o[i]![7])
					g.moveTo(cx, cy - d)
					g.lineTo(cx + d, cy)
					g.lineTo(cx, cy + d)
					g.lineTo(cx - d, cy)
					g.closePath()
				}
				g.fillStyle = OTHER_COLOR
				g.strokeStyle = '#fff'
				g.lineWidth = 1.4
				g.fill()
				g.stroke()
			}
			g.restore()
		}
		scene.current?.repaint()
	}, [data, ix, shown, dpwh, dShown, others, oShown, open])

	/* ---- what is under a point of the screen ---- */
	const hitAt = useCallback(
		(px: number, py: number): Hit | null => {
			const m = scene.current
			if (!m) return null
			const [x, y] = m.pick(px, py)
			const tol = 9 / m.view.s
			let best: Hit | null = null
			let bd = tol
			for (const i of query(ix.p, x - tol, y - tol, x + tol, y + tol)) {
				if (!shown[i]) continue
				const s = data.s[i]!
				const p = data.p[i]!
				if (s.l?.length)
					for (const f of s.l)
						for (let q = 2; q < f.length; q += 2) {
							const d = segDist(x, y, f[q - 2]!, f[q - 1]!, f[q]!, f[q + 1]!)
							if (d < bd) [bd, best] = [d, { t: 'p', i }]
						}
				else {
					const pts = m.view.s > 0.02 && s.p ? s.p : [p[9], p[10]]
					for (let q = 0; q < pts.length; q += 2) {
						const d = Math.hypot(x - pts[q]!, y - pts[q + 1]!) * 0.8 // a dot is easier to hit than a line
						if (d < bd) [bd, best] = [d, { t: 'p', i }]
					}
				}
			}
			if (dpwh)
				for (const i of query(ix.d, x - tol, y - tol, x + tol, y + tol)) {
					if (!dShown[i]) continue
					const d = Math.hypot(x - data.d[i]![2], y - data.d[i]![3]) * 0.8
					if (d < bd) [bd, best] = [d, { t: 'd', i }]
				}
			if (others)
				for (const i of query(ix.o, x - tol, y - tol, x + tol, y + tol)) {
					if (!oShown[i]) continue
					const d = Math.hypot(x - data.o[i]![6], y - data.o[i]![7]) * 0.8
					if (d < bd) [bd, best] = [d, { t: 'o', i }]
				}
			return best
		},
		[data, ix, shown, dpwh, dShown, others, oShown],
	)

	/* ---- names and the open project's pin over the canvas, placed every frame (the travel map's) ---- */
	const draw = useRef<(s: MapScene) => void>(() => {})
	const pool = useRef<HTMLElement[]>([])
	const hashTimer = useRef<number>(0)
	useEffect(() => {
		draw.current = (m: MapScene) => {
			const el = layer.current
			if (!el) return
			const { s } = m.view
			const ez = lift(s)
			setAz((a) => (Math.abs(a - m.view.az) > 0.001 ? m.view.az : a))
			const taken: number[][] = []
			const free = (x0: number, y0: number, x1: number, y1: number) => {
				for (const b of taken) if (x0 < b[2]! && x1 > b[0]! && y0 < b[3]! && y1 > b[1]!) return false
				taken.push([x0, y0, x1, y1])
				return true
			}
			let used = 0
			const node = () => {
				let n = pool.current[used]
				if (!n) {
					n = document.createElement('div')
					el.appendChild(n)
					pool.current.push(n)
				}
				used++
				return n
			}
			if (open && !(open.t === 'p' && data.s[open.i]!.l?.length)) {
				const [x0, y0] = open.t === 'p' ? [data.p[open.i]![9], data.p[open.i]![10]] : open.t === 'o' ? [data.o[open.i]![6], data.o[open.i]![7]] : [data.d[open.i]![2], data.d[open.i]![3]]
				const [x, y] = m.project(x0, y0, m.store.elev(x0, y0) * ez)
				const n = node()
				n.className = 'mp-pin is-open'
				n.dataset.slug = ''
				n.textContent = ''
				n.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`
				free(x - 10, y - 10, x + 10, y + 10)
			}
			for (const l of labels) {
				const [name, lx, ly, k, rank] = l
				const [a, b] = SHOW[k](rank)
				if (s < a || s > b) continue
				const [x, y] = m.project(lx, ly, k === 'water' ? 0 : m.store.elev(lx, ly) * ez)
				if (x < -100 || y < -30 || x > m.w + 100 || y > m.h + 30) continue
				const size = k === 'prov' ? 8.6 : k === 'lgu' ? (rank === 1 ? 7.6 : 6.9) : 6.2
				const w = name.length * size + 8
				if (!free(x - w / 2, y - 9, x + w / 2, y + 9)) continue
				const n = node()
				n.className = `mp-label mp-${k}${k === 'lgu' && rank === 1 ? ' mp-major' : ''}`
				n.dataset.slug = k === 'lgu' ? l[5] : ''
				n.textContent = k === 'peak' ? `▲ ${name}` : name
				n.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`
			}
			for (let i = used; i < pool.current.length; i++) pool.current[i]!.style.transform = 'translate(-9999px,0)'
			clearTimeout(hashTimer.current)
			hashTimer.current = window.setTimeout(() => {
				const v = m.view
				history.replaceState(null, '', `${location.pathname}${location.search}#${v.s.toPrecision(3)}/${Math.round(v.x)}/${Math.round(v.y)}${v.az ? `/${v.az.toFixed(3)}` : ''}`)
			}, 400)
		}
		scene.current?.dirty()
	})

	/* ---- going places ---- */
	const flyTo = useCallback(
		(h: Hit) => {
			const m = scene.current
			if (!m) return
			let x: number, y: number, s: number
			if (h.t === 'p') {
				const p = data.p[h.i]!
				const q = h.i * 4
				const b = ix.p.box
				const span = Math.max(b[q + 2]! - b[q]!, b[q + 3]! - b[q + 1]!, 150)
				;[x, y] = [p[9], p[10]]
				s = Math.min(1.2, Math.max(0.02, (Math.min(m.w, m.h) * 0.5) / span))
				if (data.s[h.i]!.l?.length) [x, y] = [(b[q]! + b[q + 2]!) / 2, (b[q + 1]! + b[q + 3]!) / 2]
			} else if (h.t === 'o') [x, y, s] = [data.o[h.i]![6], data.o[h.i]![7], 0.5]
			else [x, y, s] = [data.d[h.i]![2], data.d[h.i]![3], 0.5]
			// land it in the open part of the map beside the card
			if (m.w >= 640) m.fly(x, y, s, m.view.az, undefined, Math.max(m.w * 0.3, (m.w - 448) / 2), m.h * 0.45)
			else m.fly(x, y, s, m.view.az, undefined, m.w / 2, m.h * 0.29)
		},
		[data, ix],
	)
	const go = useCallback(
		(h: Hit) => {
			setOpen(h)
			setLgu(null)
			flyTo(h)
			const u = new URL(location.href)
			if (h.t === 'p') u.searchParams.set('project', data.p[h.i]![0])
			else u.searchParams.delete('project')
			history.replaceState(null, '', u)
		},
		[data, flyTo],
	)
	const goLgu = useCallback((l: Lgu) => {
		setLgu(l)
		setOpen(null)
		const m = scene.current
		if (!m) return
		const [x0, y0, x1, y1] = l.box
		m.fly((x0 + x1) / 2, (y0 + y1) / 2, Math.min(0.12, (m.w * 0.8) / (x1 - x0), (m.h * 0.8) / ((y1 - y0) * 0.62)))
	}, [])
	const close = () => {
		setOpen(null)
		const u = new URL(location.href)
		u.searchParams.delete('project')
		history.replaceState(null, '', u)
	}

	/* ---- the scene ---- */
	const latest = useRef({ hitAt, go })
	useEffect(() => {
		latest.current = { hitAt, go }
	})
	useEffect(() => {
		const cv = canvas.current
		if (!cv) return
		let m: MapScene
		try {
			m = new MapScene(cv, {
				url: TILES,
				landmarks: data.landmarks as Solid[],
				trusses: data.trusses as never,
				fade: [-120000, 420000, 820000, 990000],
				onframe: (s) => draw.current(s),
				overlay: (g, x, y, size, px) => paint.current(g, x, y, size, px),
			})
		} catch {
			queueMicrotask(() => setFailed(true))
			return
		}
		scene.current = m
		if (process.env.NODE_ENV === 'development') (window as unknown as { __map: MapScene }).__map = m // for the harness scripts
		let alive = true
		const hashes = hashTimer
		m.start().then(() => {
			if (!alive) return
			const id = new URLSearchParams(location.search).get('project')
			const i = id ? data.p.findIndex((p) => p[0] === id) : -1
			const h = location.hash.match(/^#([\d.]+)\/(-?[\d.]+)\/(-?[\d.]+)(?:\/(-?[\d.]+))?/)
			m.place(REGION.x, REGION.y, 0, m.w / 2, m.h / 2, regionScale(m))
			if (i >= 0) setTimeout(() => latest.current.go({ t: 'p', i }), 300)
			else if (h) {
				m.place(+h[2]!, +h[3]!, 0, m.w / 2, m.h / 2, +h[1]!, +(h[4] ?? 0))
				setTimeout(() => m.fly(+h[2]!, +h[3]!, +h[1]!, +(h[4] ?? 0), 900), 300)
			}
		}, () => setFailed(true))
		fetch(`${TILES}/labels.json`)
			.then((r) => r.json())
			.then((d) => {
				setLabels(d.labels)
				setLgus(d.lgus)
			})
			.catch(() => {})
		const off = controls(cv, () => scene.current, {
			onTap: (x, y) => {
				const h = latest.current.hitAt(x, y)
				if (h) latest.current.go(h)
			},
			onHover: (x, y) => {
				const h = latest.current.hitAt(x, y)
				cv.style.cursor = h ? 'pointer' : ''
				const t = tip.current
				if (!t) return
				if (h) {
					t.textContent = h.t === 'p' ? data.p[h.i]![1] : `DPWH · ${data.d[h.i]![1]}`
					t.style.transform = `translate(${Math.min(x + 14, cv.clientWidth - 300)}px,${y + 16}px)`
					t.style.opacity = '1'
				} else t.style.opacity = '0'
			},
		})
		return () => {
			alive = false
			off()
			m.dispose()
			clearTimeout(hashes.current)
			scene.current = null
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [])

	const onLayer = (e: React.MouseEvent) => {
		const slug = (e.target as HTMLElement).closest<HTMLElement>('[data-slug]')?.dataset.slug
		const l = slug ? lgus.find((q) => q.slug === slug) : null
		if (l) goLgu(l)
	}

	const found = useMemo(() => {
		const q = query_.trim().toLowerCase()
		if (q.length < 2) return []
		const out: { key: string; label: string; note: string; hit?: Hit; lgu?: Lgu }[] = []
		for (const l of lgus) if (l.name.toLowerCase().includes(q)) out.push({ key: `l${l.slug}`, label: l.name, note: l.provName, lgu: l })
		for (let i = 0; i < data.p.length && out.length < 14; i++) {
			const p = data.p[i]!
			if (p[1].toLowerCase().includes(q) || p[11]?.toLowerCase().includes(q)) out.push({ key: p[0], label: p[1], note: [data.kinds[p[2]], p[3], p[8]].filter(Boolean).join(' · '), hit: { t: 'p', i } })
		}
		for (let i = 0; i < data.o.length && out.length < 14; i++) {
			const o = data.o[i]!
			if (o[1].toLowerCase().includes(q) || o[12]?.toLowerCase().includes(q)) out.push({ key: o[0], label: o[1], note: [o[2], o[3], o[4], o[8]].filter(Boolean).join(' · '), hit: { t: 'o', i } })
		}
		return out.slice(0, 14)
	}, [query_, lgus, data])
	const choose = (f: (typeof found)[number]) => {
		if (f.hit) {
			if (f.hit.t === 'p' ? !shown[f.hit.i] : f.hit.t === 'o' ? !others || !oShown[f.hit.i] : !dpwh || !dShown[f.hit.i]) {
				setKind('all')
				setStatus('all')
				setYear('all')
				setFund('all')
				const need = { p: ['mpw', 'all'], d: ['dpwh', 'all'], o: ['other', 'all'] }[f.hit.t]
				setAgency((a) => (need.includes(a) ? a : 'all'))
			}
			go(f.hit)
		} else if (f.lgu) goLgu(f.lgu)
		setQuery('')
	}
	const zoom = (k: number) => {
		const m = scene.current
		if (m) m.fly(m.view.x, m.view.y, Math.min(4.5, Math.max(0.0011, m.view.s * k)), m.view.az, 350)
	}
	const act = (k: string) => {
		const m = scene.current
		if (!m) return
		if (k === 'in') zoom(2)
		else if (k === 'out') zoom(0.5)
		else if (k === 'north') m.fly(m.view.x, m.view.y, m.view.s, 0, 500)
		else if (k === 'region') m.fly(REGION.x, REGION.y, regionScale(m), 0)
		else setAbout(true)
	}

	return (
		<div className='mp-root relative h-full w-full overflow-hidden bg-[#f9f9f6] text-[#15171a]'>
			{failed ? (
				<div className='grid h-full place-items-center p-8 text-center'>
					<p className='max-w-md text-[0.9375rem]'>This map needs WebGL, which this browser has turned off or does not have. It works in current Chrome, Safari, Firefox and Edge.</p>
				</div>
			) : (
				<>
					<canvas ref={canvas} tabIndex={0} aria-label='Map of the Ministry of Public Works’ projects. Drag to move, scroll or pinch to zoom, right-drag or two fingers to turn; tap a line or a dot to open it.' className='absolute inset-0 h-full w-full touch-none outline-none' />
					<div ref={layer} onClick={onLayer} className='mp-layer pointer-events-none absolute inset-0' />
					<div ref={tip} aria-hidden='true' className='pointer-events-none absolute left-0 top-0 z-20 max-w-[18rem] rounded-lg bg-[#15171a] px-2.5 py-1.5 text-[0.75rem] font-semibold leading-snug text-white opacity-0 shadow-lg transition-opacity' />
				</>
			)}

			{/* the search and the filters, floating over the map, as on the travel map */}
			<div ref={bar} className='absolute left-4 right-[4.5rem] top-4 z-40 flex max-w-[26rem] gap-2 sm:left-6 sm:right-[5.5rem] sm:top-6'>
				{/* every filter behind one button, so the top of the map stays clear; the count says how many are on */}
				<button
					type='button'
					onClick={() => setFiltersOpen((v) => !v)}
					aria-expanded={filtersOpen}
					aria-controls='map-filters'
					className={`relative flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-[0.8125rem] font-semibold shadow-[0_6px_24px_-14px_rgba(0,0,0,.35)] transition ${filtersOpen ? 'border-[#15171a] bg-[#15171a] text-white' : 'border-[#d8d8d3] bg-white/95 text-[#15171a] hover:bg-white'}`}
				>
					<FunnelSimpleIcon size={16} weight='bold' aria-hidden='true' />
					<span className='hidden sm:inline'>Filters</span>
					{active ? <span className='num grid size-5 place-items-center rounded-full bg-[#e84c3d] text-[0.6875rem] font-bold text-white'>{active}</span> : null}
					<span className='sr-only'>{active ? `, ${active} on` : ''}</span>
				</button>
				{filtersOpen ? (
					<div id='map-filters' className='absolute left-0 top-12 w-[min(22rem,calc(100vw-6.5rem))] rounded-2xl border border-[#d8d8d3] bg-white p-4 text-[#15171a] shadow-[0_18px_40px_-20px_rgba(0,0,0,.4)]'>
						<div className='grid grid-cols-2 gap-x-3 gap-y-3'>
							{(
								[
									['Area', <Select key='a' pill='w-full' label='Show projects in' value={area} onChange={setArea} options={[['all', 'All areas'], ...areas.map((a): [string, string] => [a.slug, a.name])]} />, true],
									['Kind of work', <Select key='k' pill='w-full' label='Kind of work' value={kind} onChange={setKind} options={[['all', 'All kinds', kindIcon('all')], ...data.kinds.map((k): [string, string, React.ReactNode] => [k, k, kindIcon(k)])]} />, false],
									['Status', <Select key='s' pill='w-full' label='Status' value={status} onChange={setStatus} options={[['all', 'Any status'], ['completed', 'Completed'], ['ongoing', 'Ongoing']]} />, false],
									['Year funded', <Select key='y' pill='w-full' label='Year funded' value={year} onChange={setYear} options={[['all', 'All years'], ...years.map((y): [string, string] => [String(y), String(y)])]} />, false],
									['Fund', <Select key='f' pill='w-full' label='Fund' value={fund} onChange={setFund} options={[['all', 'All funds'], ...data.funds]} />, false],
									['Implementing agency', <Select key='g' pill='w-full' label='Implementing agency' value={agency} onChange={setAgency} options={AGENCIES} />, true],
								] as [string, React.ReactNode, boolean][]
							).map(([label, control, wide]) => (
								<div key={label} className={wide ? 'col-span-2' : ''}>
									<p aria-hidden='true' className='mb-1 pl-1 text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-[#5a5f66]'>
										{label}
									</p>
									{control}
								</div>
							))}
						</div>
						<div className='mt-4 flex items-center justify-between border-t border-[#ecebe6] pt-3 text-[0.8125rem]'>
							<button type='button' disabled={!active} onClick={clearFilters} className='cursor-pointer font-semibold text-[#b0322a] disabled:cursor-default disabled:text-[#9a9a92]'>
								Clear filters
							</button>
							<span className='text-[#5a5f66]'>{agency === 'dpwh' || agency === 'other' ? `${n(agency === 'dpwh' ? dShown.reduce((x, y) => x + y, 0) : oShown.reduce((x, y) => x + y, 0))} projects on the map` : `${n(shownCount)} ministry projects on the map`}</span>
						</div>
					</div>
				) : null}
				<div className='relative min-w-0 flex-1'>
					<label className='flex h-10 items-center gap-2 rounded-full border border-[#d8d8d3] bg-white/95 px-3.5 shadow-[0_6px_24px_-14px_rgba(0,0,0,.35)]'>
						<MagnifyingGlassIcon size={16} aria-hidden='true' className='shrink-0 text-[#4d525a]' />
						<span className='sr-only'>Find a project, contractor or municipality</span>
						<input value={query_} onChange={(e) => setQuery(e.target.value)} placeholder='Find a project or town' className='w-full bg-transparent text-[0.875rem] text-[#15171a] outline-none placeholder:text-[#5f646b]' />
						{query_ ? (
							<button type='button' onClick={() => setQuery('')} aria-label='Clear' className='cursor-pointer text-[#4d525a]'>
								<XIcon size={14} />
							</button>
						) : null}
					</label>
					{found.length ? (
						<ul className='absolute left-0 right-0 top-12 z-20 max-h-[50vh] overflow-auto rounded-2xl border border-[#d8d8d3] bg-white p-1 shadow-[0_18px_40px_-20px_rgba(0,0,0,.4)]'>
							{found.map((f) => (
								<li key={f.key}>
									<button type='button' onClick={() => choose(f)} className='flex w-full cursor-pointer flex-col items-start rounded-xl px-3 py-2 text-left hover:bg-[#f3f3ef]'>
										<span className='text-[0.875rem] font-semibold'>{f.label}</span>
										<span className='text-[0.75rem] text-[#5a5f66]'>{f.note}</span>
									</button>
								</li>
							))}
						</ul>
					) : null}
				</div>
			</div>

			{/* the way out, then zoom, north and the whole region */}
			<div className='absolute right-4 top-4 z-30 flex flex-col gap-1.5 sm:right-6 sm:top-6'>
				{onClose ? (
					<>
						<button type='button' onClick={onClose} aria-label='Close map' className='grid size-10 shrink-0 cursor-pointer place-items-center rounded-full bg-[#15171a] text-white shadow-[0_6px_24px_-14px_rgba(0,0,0,.35)] transition hover:bg-[#2c2f34]'>
							<XIcon size={16} weight='bold' aria-hidden='true' />
						</button>
						<span aria-hidden='true' className='h-2' />
					</>
				) : null}
				{[
					{ k: 'in', label: 'Zoom in', icon: <PlusIcon size={16} weight='bold' /> },
					{ k: 'out', label: 'Zoom out', icon: <MinusIcon size={16} weight='bold' /> },
					{ k: 'north', label: 'Face north', icon: <CompassIcon size={18} style={{ transform: `rotate(${(az * 180) / Math.PI}deg)` }} /> },
					{ k: 'region', label: 'The whole region', icon: <CornersOutIcon size={16} /> },
					{ k: 'about', label: 'About this map', icon: <InfoIcon size={17} /> },
				].map((b) => (
					<button key={b.label} type='button' onClick={() => act(b.k)} aria-label={b.label} title={b.label} className='grid size-10 cursor-pointer place-items-center rounded-full border border-[#d8d8d3] bg-white/95 text-[#15171a] shadow-[0_6px_24px_-14px_rgba(0,0,0,.35)] transition hover:bg-white'>
						{b.icon}
					</button>
				))}
			</div>

			{/* the round views: the projects of the chosen area, each drawn as its engineers drew it, in a row that scrolls sideways */}
			<div className='absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#f9f9f6] via-[#f9f9f6]/85 to-transparent pb-3 pt-10'>
				<Strip data={data} items={strip} open={open?.t === 'p' ? open.i : -1} onPick={(i) => go({ t: 'p', i })} />
			</div>

			{open?.t === 'p' ? <ProjectCard p={data.p[open.i]!} kind={data.kinds[data.p[open.i]![2]]!} onClose={close} /> : null}
			{open?.t === 'd' ? <DpwhCard d={data.d[open.i]!} onClose={close} /> : null}
			{open?.t === 'o' ? <OfficeCard o={data.o[open.i]!} onClose={close} /> : null}
			{lgu ? <LguCard l={lgu} data={data} shown={shown} onClose={() => setLgu(null)} /> : null}
			{about ? <About onClose={() => setAbout(false)} /> : null}
		</div>
	)
}

/** The travel map's strip of round views: here each project drawn in its circle as its engineers drew it. */
function Strip({ data, items, open, onPick }: { data: MapData; items: number[]; open: number; onPick: (i: number) => void }) {
	const row = useRef<HTMLDivElement>(null)
	const by = (k: number) => row.current?.scrollBy({ left: k * row.current.clientWidth * 0.8, behavior: 'smooth' })
	return (
		<div className='relative'>
			<div ref={row} data-drag-scroll className='flex snap-x gap-3 overflow-x-auto scroll-smooth px-4 pb-1 sm:gap-5 sm:px-6 [scrollbar-width:none]'>
				{items.map((i) => {
					const p = data.p[i]!
					const kind = data.kinds[p[2]]!
					return (
						<button key={p[0]} type='button' onClick={() => onPick(i)} title={p[1]} className='group flex w-[5.5rem] shrink-0 snap-start cursor-pointer flex-col items-center text-center sm:w-[7.25rem]'>
							<span className={`relative block size-[4.75rem] overflow-hidden rounded-full border-2 bg-[#e3e8d3] transition sm:size-[6.25rem] ${open === i ? 'border-[#e84c3d]' : 'border-white group-hover:border-[#e84c3d]'}`}>
								<RoundView s={data.s[i]!} at={[p[9], p[10]]} color={KIND_COLOR[kind]!} />
							</span>
							<span className='mt-1.5 line-clamp-2 w-full text-[0.75rem] font-bold leading-tight [overflow-wrap:anywhere] sm:text-[0.8125rem]'>{p[1]}</span>
							<span className='num mt-0.5 text-[0.75rem] font-semibold text-[#15171a]'>{peso(p[4])}</span>
							<span className='text-[0.6875rem] text-[#5a5f66]'>
								{kind}
								{p[3] ? ` · ${p[3]}` : ''}
							</span>
						</button>
					)
				})}
			</div>
			<button type='button' onClick={() => by(-1)} aria-label='Earlier projects' className='absolute left-1 top-8 hidden size-9 cursor-pointer place-items-center rounded-full border border-[#d8d8d3] bg-white shadow sm:grid'>
				<CaretLeftIcon size={15} weight='bold' />
			</button>
			<button type='button' onClick={() => by(1)} aria-label='More projects' className='absolute right-1 top-8 hidden size-9 cursor-pointer place-items-center rounded-full border border-[#d8d8d3] bg-white shadow sm:grid'>
				<CaretRightIcon size={15} weight='bold' />
			</button>
		</div>
	)
}

/** A project's shape in a circle: its lines (a road) or points (a bridge, a water system), fitted to the middle. */
function RoundView({ s, at, color }: { s: MapData['s'][number]; at: [number, number]; color: string }) {
	const lines = s.l ?? []
	const pts = s.p ?? (lines.length ? [] : at)
	let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
	for (const f of [...lines, pts])
		for (let q = 0; q < f.length; q += 2) {
			x0 = Math.min(x0, f[q]!)
			x1 = Math.max(x1, f[q]!)
			y0 = Math.min(y0, f[q + 1]!)
			y1 = Math.max(y1, f[q + 1]!)
		}
	const k = 62 / Math.max(x1 - x0, y1 - y0, 80)
	const cx = (x0 + x1) / 2
	const cy = (y0 + y1) / 2
	const X = (x: number) => (50 + (x - cx) * k).toFixed(1)
	const Y = (y: number) => (50 - (y - cy) * k).toFixed(1)
	// points closer than a dot's width are drawn once, so a bridge traced point by point does not pile up
	const dots: [number, number][] = []
	for (let q = 0; q < pts.length && dots.length < 24; q += 2) {
		const x = 50 + (pts[q]! - cx) * k
		const y = 50 - (pts[q + 1]! - cy) * k
		if (dots.every(([a, b]) => Math.hypot(a - x, b - y) > 13)) dots.push([x, y])
	}
	const path = (f: number[]) => f.reduce((d, v, q) => (q % 2 ? d : `${d}${q ? 'L' : 'M'}${X(v)} ${Y(f[q + 1]!)}`), '')
	return (
		<svg viewBox='0 0 100 100' aria-hidden='true' className='size-full'>
			<circle cx='50' cy='50' r='34' fill='#d6ddc2' opacity='.55' />
			{lines.map((f, j) => (
				<path key={`c${j}`} d={path(f)} fill='none' stroke='#fff' strokeWidth='7' strokeLinecap='round' strokeLinejoin='round' />
			))}
			{lines.map((f, j) => (
				<path key={`l${j}`} d={path(f)} fill='none' stroke={color} strokeWidth='4' strokeLinecap='round' strokeLinejoin='round' />
			))}
			{dots.map(([x, y], q) => (
				<circle key={q} cx={x} cy={y} r='5.5' fill={color} stroke='#fff' strokeWidth='2' />
			))}
		</svg>
	)
}

function Card({ children, onClose, label }: { children: React.ReactNode; onClose: () => void; label: string }) {
	useEffect(() => {
		const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
		window.addEventListener('keydown', k)
		return () => window.removeEventListener('keydown', k)
	}, [onClose])
	return (
		<aside aria-label={label} className='absolute inset-x-2 bottom-2 z-30 max-h-[62%] overflow-y-auto rounded-3xl border border-[#d8d8d3] bg-white p-7 shadow-[0_24px_60px_-24px_rgba(0,0,0,.45)] sm:inset-x-auto sm:bottom-auto sm:right-20 sm:top-[4.75rem] sm:max-h-[calc(100%-6.25rem)] sm:w-[23rem] xl:top-6 xl:max-h-[calc(100%-3rem)]'>
			<button type='button' onClick={onClose} aria-label='Close' className='absolute right-4 top-4 grid size-8 cursor-pointer place-items-center rounded-full bg-[#f3f3ef] text-[#15171a] hover:bg-[#e9e9e4]'>
				<XIcon size={14} weight='bold' />
			</button>
			{children}
		</aside>
	)
}

const Facts = ({ rows }: { rows: [string, React.ReactNode, boolean?][] }) => (
	<dl className='mt-4 grid grid-cols-2 gap-3 text-[0.8125rem]'>
		{rows.map(([k, v, wide]) => (
			<div key={k} className={wide ? 'col-span-2' : ''}>
				<dt className='text-[#5a5f66]'>{k}</dt>
				<dd className='font-bold leading-snug'>{v}</dd>
			</div>
		))}
	</dl>
)

function ProjectCard({ p, kind, onClose }: { p: MapData['p'][number]; kind: string; onClose: () => void }) {
	// the newest photos from the ministry's engineers, fetched fresh: E-BARMM's links last 10 minutes
	const [photos, setPhotos] = useState<{ id: string; list: { src: string; at: string | null }[] } | null>(null)
	useEffect(() => {
		const c = new AbortController()
		fetch(`/api/mpw/photos/${p[0]}`, { signal: c.signal })
			.then((r) => r.json())
			.then((list) => setPhotos({ id: p[0], list }))
			.catch(() => {})
		return () => c.abort()
	}, [p])
	const shots = photos?.id === p[0] ? photos.list : null
	return (
		<Card label={p[1]} onClose={onClose}>
			{shots === null ? (
				<div className='-mx-1 mb-4 h-36 animate-pulse rounded-2xl bg-[#eceae2]' />
			) : shots.length ? (
				<div data-drag-scroll className='-mx-1 mb-4 flex snap-x gap-2 overflow-x-auto [scrollbar-width:none]'>
					{shots.map((ph) => (
						// eslint-disable-next-line @next/next/no-img-element
						<img key={ph.src} src={ph.src} alt={`${p[1]}${ph.at ? `, ${ph.at}` : ''}`} loading='lazy' className='h-36 w-auto max-w-[85%] shrink-0 snap-start rounded-2xl bg-[#eceae2] object-cover' />
					))}
				</div>
			) : null}
			<p className='flex items-center gap-2 text-[0.6875rem] font-semibold uppercase tracking-[0.12em]' style={{ color: KIND_COLOR[kind] === '#15171a' ? '#b0322a' : KIND_COLOR[kind] }}>
				{kind} · {p[5] ? 'Ongoing' : 'Completed'}
			</p>
			<h2 className='mt-1 pr-8 text-[1.25rem] font-extrabold leading-tight tracking-[-0.02em]'>{p[1]}</h2>
			<p className='mt-1.5 text-[0.8125rem] text-[#5a5f66]'>{p[8] || 'Place not given'}</p>
			<Facts rows={[['Cost', peso(p[4])], ['Funded', p[3] ?? 'Not given'], ['Contractor', p[11] ?? 'Not given', true]]} />
			{shots?.length ? <p className='mt-3 text-[0.6875rem] text-[#5a5f66]'>Photos by the ministry&rsquo;s engineers, from E-BARMM.</p> : null}
			<div className='mt-5'>
				<a href={`/projects/${p[0]}`} className='flex w-full items-center justify-center rounded-full bg-[#15171a] px-4 py-3 text-[0.875rem] font-semibold text-white transition hover:bg-[#2c2f34]'>
					Open the project
				</a>
			</div>
		</Card>
	)
}

function OfficeCard({ o, onClose }: { o: MapData['o'][number]; onClose: () => void }) {
	const [, title, short, kind, year, cost, , , place, status, href, units, program, office] = o
	return (
		<Card label={title} onClose={onClose}>
			<p className='text-[0.6875rem] font-semibold uppercase tracking-[0.12em]' style={{ color: OTHER_COLOR }}>
				{short}
				{program ? ` · ${program}` : ''} · {kind}
			</p>
			<h2 className='mt-1 pr-8 text-[1.125rem] font-extrabold leading-tight tracking-[-0.02em] [overflow-wrap:anywhere]'>{title}</h2>
			<p className='mt-1.5 text-[0.8125rem] text-[#5a5f66]'>{place || 'Place not given'}</p>
			<Facts
				rows={[
					['Status', status ? status[0]!.toUpperCase() + status.slice(1) : 'Not given'],
					['Year', year ?? 'Not given'],
					...(units ? [['Units', units.toLocaleString('en-PH')] as [string, string]] : []),
					...(cost ? [['Cost', peso(cost)] as [string, string]] : []),
					['Built by', office, true] as [string, string, boolean],
				]}
			/>
			<p className='mt-4 text-[0.75rem] leading-relaxed text-[#5a5f66]'>From the office&rsquo;s own project map. Not a Ministry of Public Works project.</p>
			<a href={`/offices?q=${encodeURIComponent(title.slice(0, 60))}`} className='mt-5 flex w-full items-center justify-center rounded-full bg-[#15171a] px-4 py-3 text-[0.875rem] font-semibold text-white transition hover:bg-[#2c2f34]'>
				See it among the other offices
			</a>
			{href ? (
				<a href={href} target='_blank' rel='noreferrer' className='mt-2 flex w-full items-center justify-center rounded-full border border-[#d8d8d3] px-4 py-3 text-[0.875rem] font-semibold text-[#15171a] transition hover:border-[#15171a]'>
					The office&rsquo;s record
				</a>
			) : null}
		</Card>
	)
}

function DpwhCard({ d, onClose }: { d: MapData['d'][number]; onClose: () => void }) {
	return (
		<Card label={d[1]} onClose={onClose}>
			<p className='text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-[#4d525a]'>DPWH · {d[6] ?? 'Status not given'}</p>
			<h2 className='mt-1 pr-8 text-[1.125rem] font-extrabold leading-tight tracking-[-0.02em]'>{d[1]}</h2>
			<p className='mt-1.5 text-[0.8125rem] text-[#5a5f66]'>{d[7]}</p>
			<Facts rows={[['Contract cost', d[5] ? peso(d[5]) : 'Not given'], ['Year', d[4] ?? 'Not given']]} />
			<p className='mt-4 text-[0.75rem] leading-relaxed text-[#5a5f66]'>Built by the national Department of Public Works and Highways, not the ministry.</p>
			<a href={`/dpwh?q=${encodeURIComponent(d[0])}`} className='mt-5 flex w-full items-center justify-center rounded-full bg-[#15171a] px-4 py-3 text-[0.875rem] font-semibold text-white transition hover:bg-[#2c2f34]'>
				See its contract
			</a>
		</Card>
	)
}

function LguCard({ l, data, shown, onClose }: { l: Lgu; data: MapData; shown: Uint8Array; onClose: () => void }) {
	const here = data.p.filter((p, i) => p[7] === l.slug && p[6] === l.prov && shown[i])
	return (
		<Card label={l.name} onClose={onClose}>
			<p className='text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-[#b0322a]'>{l.provName}</p>
			<h2 className='mt-1 pr-8 text-[1.375rem] font-extrabold leading-tight tracking-[-0.02em]'>{l.name}</h2>
			<Facts
				rows={[
					['Projects on the map', here.length.toLocaleString('en-PH')],
					['Their cost', peso(here.reduce((s, p) => s + p[4], 0))],
					['Ongoing', here.filter((p) => p[5]).length.toLocaleString('en-PH')],
					...(l.pop ? [['People, 2024 census', l.pop.toLocaleString('en-PH')] as [string, string]] : []),
				]}
			/>
			<div className='mt-5 flex flex-wrap gap-2'>
				<a href={`/?area=${encodeURIComponent(l.provName)}&q=${encodeURIComponent(l.name)}`} className='inline-flex rounded-full bg-[#15171a] px-4 py-2 text-[0.8125rem] font-semibold text-white'>
					Every project here
				</a>
				<a href={`https://lgu.betterbarmm.com/${l.prov}/${l.slug}`} className='inline-flex rounded-full border border-[#15171a] px-4 py-2 text-[0.8125rem] font-semibold'>
					Its local government
				</a>
			</div>
		</Card>
	)
}

function About({ onClose }: { onClose: () => void }) {
	return (
		<Card label='About this map' onClose={onClose}>
			<h2 className='pr-8 text-[1.25rem] font-extrabold tracking-[-0.02em]'>About this map</h2>
			<div className='mt-3 space-y-3 text-[0.8125rem] leading-relaxed text-[#33373d]'>
				<p>
					The lines and dots are the Ministry of Public Works&rsquo; own drawings of its projects, from its tracker, E-BARMM: a road as the line its engineers traced, a
					bridge, water system, port or building as the points they placed. About half the ministry&rsquo;s projects are drawn there; the rest are in the list, by town,
					but not on this map.
				</p>
				<p>
					A project&rsquo;s colour is its kind of work, from the kind of feature it was drawn as, or else the words of its title. DPWH&rsquo;s squares are the national
					department&rsquo;s contracts, at the point its Transparency Portal gives.
				</p>
				<p>
					The ground is the BetterBARMM map of the Bangsamoro: buildings from OpenStreetMap, Google and Microsoft through Overture Maps, heights from Google Open Buildings,
					terrain from Copernicus, land cover from ESA WorldCover, borders from PSA. See something wrong?{' '}
					<a href='https://betterbarmm.com/contact' className='underline'>
						Tell us
					</a>
					.
				</p>
				<p className='text-[0.75rem] text-[#5a5f66]'>Drag to move · scroll or pinch to zoom · right-drag, Shift-drag or two fingers to turn · tap a line or a dot to open it.</p>
			</div>
		</Card>
	)
}
