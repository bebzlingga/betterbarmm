'use client'

import { ArrowCounterClockwiseIcon, CompassIcon, CornersOutIcon, GpsFixIcon, InfoIcon, LinkSimpleIcon, MagnifyingGlassIcon, MinusIcon, PauseIcon, PlayIcon, PlusIcon, XIcon, CaretLeftIcon, CaretRightIcon, ArrowSquareOutIcon } from '@phosphor-icons/react'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Select } from '@betterbarmm/editorial'
import { MapScene, controls, lift, type Solid } from '@betterbarmm/map'
import { toUtm } from './utm'
import { MapLoader } from './map-loader'

/* ============================================================
   The map of the Bangsamoro

   One seamless drawing from the whole region down to a single house, in the look of Shma's "Retrofitting the
   Solid City": white blocks, grainy green, pale water, red people and pins. Everything that stands is measured
   (footprints from OpenStreetMap, Google and Microsoft through Overture Maps; heights from Google's 2023 Open
   Buildings 2.5D; terrain from Copernicus; land cover from ESA WorldCover); only the landmarks are modelled by
   hand from photographs. The tiles are built by datasets/map/scripts and served from /map/v1.
   ============================================================ */

const TILES = '/map/v1'
const REGION = { x: 385000, y: 705000, s: 0.0017 }

export type MapPlace = {
	slug: string
	name: string
	area: string | null
	municipality: string | null
	at: [number, number]
	precision: 'exact' | 'near' | 'area'
	line: string
	summary: string
	history: { year: string; text: string; source: string }[]
	travel: boolean
	kind: string | null
	photo: { url: string; author: string; license: string; page: string; caption?: string } | null
}

type Label = [string, number, number, 'prov' | 'lgu' | 'brgy' | 'peak' | 'island' | 'water', number, string]
type Lgu = { slug: string; name: string; prov: string; provName: string; at: [number, number]; box: [number, number, number, number]; pop: number | null; area: number }

/** The region's extent in metres: a reading outside it is not on this map. */
const BOUNDS = [100000, 480000, 800000, 960000]

const AREAS: { slug: string; name: string }[] = [
	{ slug: 'cotabato-city', name: 'Cotabato City' },
	{ slug: 'lanao-del-sur', name: 'Lanao del Sur' },
	{ slug: 'maguindanao-del-norte', name: 'Maguindanao del Norte' },
	{ slug: 'maguindanao-del-sur', name: 'Maguindanao del Sur' },
	{ slug: 'special-geographic-area', name: 'Special Geographic Area' },
	{ slug: 'basilan', name: 'Basilan' },
	{ slug: 'tawi-tawi', name: 'Tawi-Tawi' },
]
const AREA_NAME = Object.fromEntries(AREAS.map((a) => [a.slug, a.name]))

/** When each kind of name appears, in pixels per metre: [from, until]. */
const SHOW: Record<Label[3], (rank: number) => [number, number]> = {
	prov: () => [0, 0.011],
	lgu: (r) => (r === 1 ? [0.0024, 0.5] : [0.0055, 0.5]),
	brgy: () => [0.05, 1.2],
	peak: (r) => (r <= 2 ? [0.007, 0.6] : [0.025, 0.6]),
	island: (r) => (r <= 2 ? [0.003, 0.3] : [0.02, 0.4]),
	water: (r) => (r <= 1 ? [0.0016, 0.2] : [0.018, 0.4]),
}

export function MapView({ places, landmarks, trusses, embed = false, onClose, onLeave }: { places: MapPlace[]; landmarks: unknown[]; trusses: { n: string; at: number[]; h: number; c: string }[]; embed?: boolean; onClose?: () => void; /** Closes the map on the way to a place's page, leaving the address to the navigation. */ onLeave?: () => void }) {
	const canvas = useRef<HTMLCanvasElement>(null)
	const layer = useRef<HTMLDivElement>(null)
	const scene = useRef<MapScene | null>(null)
	const [failed, setFailed] = useState(false)
	const [ready, setReady] = useState(false) // the first ground is in: the opening lifts away
	const [labels, setLabels] = useState<Label[]>([])
	const [lgus, setLgus] = useState<Lgu[]>([])
	const [open, setOpen] = useState<MapPlace | null>(null)
	const [lgu, setLgu] = useState<Lgu | null>(null)
	const [area, setArea] = useState<string>('all')
	const [query, setQuery] = useState('')
	const [about, setAbout] = useState(false)
	const [az, setAz] = useState(0)
	const [me, setMe] = useState<[number, number] | null>(null)
	const [hot, setHot] = useState<string | null>(null) // the place under the pointer in the row of round views
	const [peek, setPeek] = useState<{ p?: MapPlace; l?: Lgu; x: number; y: number; up?: number } | null>(null)
	const [tour, setTour] = useState(false)
	const [note, setNote] = useState('')
	const [pick, setPick] = useState(0) // the search result the arrow keys are on
	const bySlug = useMemo(() => new Map(places.map((p) => [p.slug, p])), [places])
	const meEl = useRef<HTMLDivElement>(null)
	const search = useRef<HTMLInputElement>(null)
	const noteTimer = useRef(0)
	const say = (t: string) => {
		setNote(t)
		clearTimeout(noteTimer.current)
		if (t) noteTimer.current = window.setTimeout(() => setNote(''), 4000)
	}

	/* ---- names and pins over the canvas, placed every frame, the larger first and none over another ---- */
	const draw = useRef<(s: MapScene) => void>(() => {})
	const pool = useRef<HTMLElement[]>([])
	const hashTimer = useRef<number>(0)
	const busy = useRef(false) // a tool is out, so Escape puts it away rather than closing the map
	const outlines = useRef<Record<string, number[][]> | null>(null)
	const paint = useRef<(g: CanvasRenderingContext2D, x: number, y: number, size: number, px: number) => void>(() => {})
	useEffect(() => {
	/* the open municipality, painted onto the ground so it lies on the hills: the land around it washed out, it
	   tinted, its border drawn in red over a white casing */
	paint.current = (g, x0, y0, size, px) => {
		const rings = lgu && outlines.current?.[lgu.slug]
		if (!rings) return
		const k = px / size
		const shape = new Path2D()
		for (const r of rings) {
			shape.moveTo((r[0]! - x0) * k, px - (r[1]! - y0) * k)
			for (let i = 2; i < r.length; i += 2) shape.lineTo((r[i]! - x0) * k, px - (r[i + 1]! - y0) * k)
			shape.closePath()
		}
		const around = new Path2D()
		around.rect(-2, -2, px + 4, px + 4)
		around.addPath(shape)
		g.save()
		g.fillStyle = 'rgba(249,249,246,.55)'
		g.fill(around, 'evenodd')
		g.fillStyle = 'rgba(232,76,61,.07)'
		g.fill(shape, 'evenodd')
		g.lineJoin = 'round'
		g.strokeStyle = 'rgba(255,255,255,.9)'
		g.lineWidth = 6
		g.stroke(shape)
		g.strokeStyle = '#e84c3d'
		g.lineWidth = 2.5
		g.stroke(shape)
		g.restore()
	}
	busy.current = tour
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
		// pins for the places
		const pins: [MapPlace, number, number][] = []
		if (s > 0.004)
			for (const p of places) {
				if (p.kind === 'hall' && s < 0.05 && p.slug !== open?.slug && p.slug !== hot) continue // halls from the municipality's scale in
				const [x, y] = m.project(p.at[0], p.at[1], m.store.elev(p.at[0], p.at[1]) * ez)
				if (x < -50 || y < -50 || x > m.w + 50 || y > m.h + 50) continue
				pins.push([p, x, y])
			}
		const sel = open?.slug
		const lit = (p: MapPlace) => p.slug === sel || p.slug === hot
		pins.sort((a, b) => Number(lit(b[0])) - Number(lit(a[0])) || b[0].history.length - a[0].history.length)
		for (const [p, x, y] of pins) {
			const named = s > 0.02 || lit(p)
			const w = named ? p.name.length * 6.6 + 22 : 12
			if (!free(x - 6, y - 6, x - 6 + w, y + 8) && !lit(p)) continue
			const n = node()
			n.className = `mp-pin${p.kind === 'hall' ? ' mp-hall' : ''}${lit(p) ? ' is-open' : ''}`
			n.dataset.slug = p.slug
			n.textContent = named ? p.name : ''
			n.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`
		}
		for (const l of labels) {
			const [name, lx, ly, kind, rank] = l
			const [a, b] = SHOW[kind](rank)
			if (s < a || s > b) continue
			const [x, y] = m.project(lx, ly, kind === 'water' ? 0 : m.store.elev(lx, ly) * ez)
			if (x < -100 || y < -30 || x > m.w + 100 || y > m.h + 30) continue
			const size = kind === 'prov' ? 8.6 : kind === 'lgu' ? (rank === 1 ? 7.6 : 6.9) : 6.2
			const w = name.length * size + 8
			if (!free(x - w / 2, y - 9, x + w / 2, y + 9)) continue
			const n = node()
			n.className = `mp-label mp-${kind}${kind === 'lgu' && rank === 1 ? ' mp-major' : ''}`
			n.dataset.slug = kind === 'lgu' ? l[5] : ''
			n.textContent = kind === 'peak' ? `▲ ${name}` : name
			n.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`
		}
		for (let i = used; i < pool.current.length; i++) pool.current[i]!.style.transform = 'translate(-9999px,0)'
		// you ride on the ground
		const put = (el: HTMLElement | null, at: [number, number] | null) => {
			if (!el || !at) return
			const [x, y] = m.project(at[0], at[1], m.store.elev(at[0], at[1]) * ez)
			el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`
		}
		put(meEl.current, me)
		clearTimeout(hashTimer.current)
		hashTimer.current = window.setTimeout(() => {
			const v = m.view
			history.replaceState(null, '', `${location.pathname}${location.search}#${v.s.toPrecision(3)}/${Math.round(v.x)}/${Math.round(v.y)}${v.az ? `/${v.az.toFixed(3)}` : ''}`)
		}, 400)
	}
	})

	/* ---- the scene ---- */
	useEffect(() => {
		const cv = canvas.current
		if (!cv) return
		let m: MapScene
		try {
			m = new MapScene(cv, {
				url: TILES,
				landmarks: landmarks as Solid[],
				trusses: trusses as never,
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
			// up once nothing is loading (or after 8 s whatever is still coming), for the opening to lift
			const t = performance.now()
			const settle = () => alive && (m.idle || performance.now() - t > 8000 ? setReady(true) : window.setTimeout(settle, 150))
			window.setTimeout(settle, 400)
			const q = new URLSearchParams(location.search)
			const h = location.hash.match(/^#([\d.]+)\/(-?[\d.]+)\/(-?[\d.]+)(?:\/(-?[\d.]+))?/)
			const p = q.get('place') && bySlug.get(q.get('place')!)
			if (p) {
				m.place(REGION.x, REGION.y, 0, m.w / 2, m.h / 2, REGION.s)
				setOpen(p)
				setTimeout(() => flyTo(m, p), 300)
			} else if (h) {
				// the ground height is not known until tiles arrive, so settle onto it (hill cities like Marawi sit 700 m up)
				m.place(+h[2]!, +h[3]!, 0, m.w / 2, m.h / 2, +h[1]!, +(h[4] ?? 0))
				setTimeout(() => m.fly(+h[2]!, +h[3]!, +h[1]!, +(h[4] ?? 0), 900), 300)
			}
			else m.place(REGION.x, REGION.y, 0, m.w / 2, m.h / 2, Math.min(m.w / 760000, m.h / 300000))
		}, () => setFailed(true))
		fetch(`${TILES}/labels.json`)
			.then((r) => r.json())
			.then((d) => {
				setLabels(d.labels)
				setLgus(d.lgus)
			})
			.catch(() => {})
		return () => {
			alive = false
			m.dispose()
			clearTimeout(hashes.current) // no position written into the address after the map has closed
			scene.current = null
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [])

	/* ---- hands on the map ---- */
	useEffect(() => {
		const cv = canvas.current
		if (!cv) return
		const off = controls(cv, () => scene.current, { dblZoom: false }) // a click on the map never zooms; only a place or a search goes somewhere
		const hold = () => {
			setTour(false)
			setPeek(null)
		}
		cv.addEventListener('pointerdown', hold)
		return () => {
			off()
			cv.removeEventListener('pointerdown', hold)
		}
	}, [])
	// a municipality opened or closed: its outline (fetched the first time) painted onto the ground, or taken off
	const painted = useRef(false)
	useEffect(() => {
		if (!lgu) {
			if (painted.current) scene.current?.repaint()
			painted.current = false
			return
		}
		let live = true
		const ready = outlines.current ? Promise.resolve() : fetch(`${TILES}/outlines.json`).then((r) => r.json()).then((d) => void (outlines.current = d))
		ready.then(() => {
			if (!live) return
			painted.current = true
			scene.current?.repaint()
		}, () => {})
		return () => {
			live = false
		}
	}, [lgu])
	// what rides on the map changed: draw it again
	useEffect(() => scene.current?.dirty(), [me, hot, open, lgu])
	// "/" finds, Escape puts the tools away
	useEffect(() => {
		const k = (e: KeyboardEvent) => {
			if (e.key === '/' && !(e.target as HTMLElement).closest('input, textarea')) {
				e.preventDefault()
				search.current?.focus()
			} else if (e.key === 'Escape' && busy.current) {
				e.preventDefault() // the dialog the map sits in would close too
				setTour(false)
			}
		}
		window.addEventListener('keydown', k)
		return () => window.removeEventListener('keydown', k)
	}, [])

	/* ---- going places ---- */
	const go = useCallback((p: MapPlace) => {
		setOpen(p)
		setLgu(null)
		setPeek(null)
		if (scene.current) flyTo(scene.current, p)
		const u = new URL(location.href)
		u.searchParams.set('place', p.slug)
		history.replaceState(null, '', u)
	}, [])
	/** Opens a municipality's card and flies there, from the search or from its name on the map. */
	const goLgu = useCallback((l: Lgu, fly = true) => {
		setLgu(l)
		setOpen(null)
		setPeek(null)
		const m = scene.current
		if (!m || !fly) return
		const [x0, y0, x1, y1] = l.box
		m.fly((x0 + x1) / 2, (y0 + y1) / 2, Math.min(0.12, (m.w * 0.8) / (x1 - x0), (m.h * 0.8) / ((y1 - y0) * 0.62)))
	}, [])
	const close = () => {
		setOpen(null)
		setTour(false)
		const u = new URL(location.href)
		u.searchParams.delete('place')
		history.replaceState(null, '', u)
	}
	const onLayer = (e: React.MouseEvent) => {
		const t = (e.target as HTMLElement).closest<HTMLElement>('[data-slug]')
		const slug = t?.dataset.slug
		if (!slug) return
		const p = bySlug.get(slug)
		if (p) go(p)
		else {
			const l = lgus.find((q) => q.slug === slug)
			if (l) goLgu(l)
		}
	}

	/* a press on a name or pin that moves is a drag of the map, and a wheel over one zooms it: both handed to the canvas,
	   so the map moves wherever the hand starts; a press that does not move stays a click on the name */
	const press = useRef<{ id: number; x: number; y: number; init: PointerEvent } | null>(null)
	const onPress = (e: React.PointerEvent) => {
		press.current = { id: e.pointerId, x: e.clientX, y: e.clientY, init: e.nativeEvent }
	}
	const onDrag = (e: React.PointerEvent) => {
		const p = press.current
		// no button held: the press ended off the pins (the pin slid away under it), so it is over, not a drag to hand on
		if (p && !e.buttons) press.current = null
		if (!p || !e.buttons || p.id !== e.pointerId || Math.hypot(e.clientX - p.x, e.clientY - p.y) < 4) return
		press.current = null
		setPeek(null)
		canvas.current?.dispatchEvent(new PointerEvent('pointerdown', p.init))
	}
	const onLayerWheel = (e: React.WheelEvent) => canvas.current?.dispatchEvent(new WheelEvent('wheel', e.nativeEvent))
	const onOver = (e: React.MouseEvent) => {
		const t = (e.target as HTMLElement).closest<HTMLElement>('[data-slug]')
		const slug = t?.dataset.slug
		if (!t || !slug) return
		const r = t.getBoundingClientRect()
		const root = (e.currentTarget as HTMLElement).getBoundingClientRect()
		const p = bySlug.get(slug)
		const l = p ? undefined : lgus.find((q) => q.slug === slug)
		// in the lower half of the map the card opens above the pin, so it is never cut off at the foot
		if (p || l) setPeek({ p, l, x: r.left - root.left, y: r.bottom - root.top, up: r.top - root.top > root.height * 0.5 ? root.bottom - r.top + 6 : undefined })
	}

	// the round views are for the sights; the halls are pins and in the search
	const sights = places.filter((p) => p.kind !== 'hall')
	const shown = area === 'all' ? sights : sights.filter((p) => p.area === area)
	/** The next (or previous) sight in the row, from the open one. */
	const step = (k: number) => {
		const i = shown.findIndex((p) => p.slug === open?.slug)
		const n = i < 0 ? shown[k > 0 ? 0 : shown.length - 1] : shown[(i + k + shown.length) % shown.length]
		if (n) go(n)
	}
	// the tour: every sight in the row in turn, 8 seconds each, until a hand touches the map
	useEffect(() => {
		if (!tour) return
		const t = window.setTimeout(() => step(1), open ? 8000 : 0)
		return () => clearTimeout(t)
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [tour, open])
	const found = useMemo(() => {
		const q = query.trim().toLowerCase()
		if (q.length < 2) return []
		const hit = (s: string) => s.toLowerCase().includes(q)
		const out: { key: string; label: string; note: string; place?: MapPlace; lgu?: Lgu; at?: [number, number] }[] = []
		for (const p of places) if (hit(p.name)) out.push({ key: `p${p.slug}`, label: p.name, note: [p.municipality, AREA_NAME[p.area ?? '']].filter(Boolean).join(', '), place: p })
		for (const l of lgus) if (hit(l.name)) out.push({ key: `l${l.slug}`, label: l.name, note: l.provName, lgu: l })
		for (const l of labels)
			if (l[3] === 'brgy' && hit(l[0])) {
				const parent = lgus.find((q) => q.slug === l[5])
				out.push({ key: `b${l[0]}${l[5]}`, label: l[0], note: `Barangay, ${parent?.name ?? ''}`, at: [l[1], l[2]] })
			}
		return out.slice(0, 12)
	}, [query, places, lgus, labels])
	const choose = (f: (typeof found)[number]) => {
		if (f.place) go(f.place)
		else if (f.lgu) goLgu(f.lgu)
		else if (f.at) scene.current?.fly(f.at[0], f.at[1], 0.35)
		setQuery('')
	}
	const act = (k: string) => {
		const m = scene.current
		if (!m) return
		if (k === 'in') zoom(2)
		else if (k === 'out') zoom(0.5)
		else if (k === 'north') m.fly(...centre(m), m.view.s, 0, 500)
		else if (k === 'region') m.fly(REGION.x, REGION.y, Math.min(m.w / 760000, m.h / 300000), 0)
		else if (k === 'me') locate()
		else if (k === 'tour') setTour(!tour)
		else if (k === 'link')
			navigator.clipboard.writeText(location.href).then(
				() => say('A link to this view is copied.'),
				() => say('The link could not be copied.'),
			)
		else setAbout(true)
	}
	const locate = () => {
		if (!navigator.geolocation) return say('This browser cannot tell where you are.')
		say('Finding where you are…')
		navigator.geolocation.getCurrentPosition(
			({ coords }) => {
				const [x, y] = toUtm(coords.latitude, coords.longitude)
				if (x < BOUNDS[0]! || y < BOUNDS[1]! || x > BOUNDS[2]! || y > BOUNDS[3]!) return say('You are outside the Bangsamoro, so the map stays where it is.')
				setMe([x, y])
				say('')
				scene.current?.fly(x, y, 0.35, scene.current.view.az)
			},
			() => say('Your location is not available. The browser may have been told not to share it.'),
			{ enableHighAccuracy: true, timeout: 12000 },
		)
	}

	const zoom = (k: number) => {
		const m = scene.current
		if (m) m.fly(...centre(m), Math.min(4.5, Math.max(0.0011, m.view.s * k)), m.view.az, 350)
	}

	return (
		<div data-embed={embed || undefined} className='mp-root relative h-full w-full overflow-hidden bg-[#f9f9f6] text-[#15171a]'>
			<MapLoader done={ready || failed} onClose={onClose ?? (embed ? () => window.parent.postMessage({ type: 'bb-map-close' }, '*') : undefined)} />
			{failed ? (
				<div className='grid h-full place-items-center p-8 text-center'>
					<p className='max-w-md text-[0.9375rem]'>This map needs WebGL, which this browser has turned off or does not have. It works in current Chrome, Safari, Firefox and Edge.</p>
				</div>
			) : (
				<>
					<canvas ref={canvas} tabIndex={0} aria-label='Map of the Bangsamoro. Drag to move, scroll or pinch to zoom, right-drag or two fingers to turn.' className='absolute inset-0 h-full w-full touch-none outline-none' />
					<div ref={layer} onClick={onLayer} onMouseOver={onOver} onMouseOut={() => setPeek(null)} onPointerDown={onPress} onPointerMove={onDrag} onPointerUp={() => (press.current = null)} onWheel={onLayerWheel} className='mp-layer pointer-events-none absolute inset-0 touch-none' />
					{/* you, on the ground */}
					{me ? (
						<div ref={meEl} style={{ transform: 'translate(-9999px,0)' }} className='pointer-events-none absolute left-0 top-0'>
							<span role='img' aria-label='You are here' className='absolute -left-2 -top-2 block size-4 rounded-full border-[3px] border-white bg-[#2f6fde] shadow-[0_0_0_6px_rgba(47,111,222,.22)]' />
						</div>
					) : null}
				</>
			)}

			{/* the search and the area filter, floating over the map */}
				<div className='absolute left-4 right-[4.5rem] top-4 z-40 flex max-w-[24rem] gap-2 sm:left-6 sm:top-6 sm:right-[5.5rem]'>
				<div className='relative min-w-0 flex-1'>
					<label className='flex h-10 items-center gap-2 rounded-full border border-[#d8d8d3] bg-white/95 px-3.5 shadow-[0_6px_24px_-14px_rgba(0,0,0,.35)]'>
						<MagnifyingGlassIcon size={16} aria-hidden='true' className='shrink-0 text-[#4d525a]' />
						<span className='sr-only'>Find a place, municipality or barangay</span>
						<input
								ref={search}
								value={query}
								onChange={(e) => {
									setQuery(e.target.value)
									setPick(0)
								}}
								onKeyDown={(e) => {
									if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && found.length) {
										e.preventDefault()
										setPick((i) => (i + (e.key === 'ArrowDown' ? 1 : found.length - 1)) % found.length)
									} else if (e.key === 'Enter' && found.length) choose(found[pick] ?? found[0]!)
									else if (e.key === 'Escape') setQuery('')
								}}
								placeholder='Search the map  ( / )' className='w-full bg-transparent text-[0.875rem] text-[#15171a] outline-none placeholder:text-[#5f646b]' />
						{query ? (
							<button type='button' onClick={() => setQuery('')} aria-label='Clear' className='cursor-pointer text-[#4d525a]'>
								<XIcon size={14} />
							</button>
						) : null}
					</label>
					{found.length ? (
						<ul className='absolute left-0 right-0 top-12 z-20 max-h-[50vh] overflow-auto rounded-2xl border border-[#d8d8d3] bg-white p-1 shadow-[0_18px_40px_-20px_rgba(0,0,0,.4)]'>
							{found.map((f, i) => (
									<li key={f.key}>
										<button type='button' onClick={() => choose(f)} onMouseEnter={() => setPick(i)} className={`flex w-full cursor-pointer flex-col items-start rounded-xl px-3 py-2 text-left ${i === pick ? 'bg-[#f3f3ef]' : ''}`}>
										<span className='text-[0.875rem] font-semibold'>{f.label}</span>
										<span className='text-[0.75rem] text-[#5a5f66]'>{f.note}</span>
									</button>
								</li>
							))}
						</ul>
					) : null}
				</div>
				{/* which area's places the round views show */}
				<Select pill='w-[7.25rem] sm:w-[8.5rem]' label='Show places in' value={area} onChange={setArea} options={[['all', 'All areas'], ...AREAS.map((a): [string, string] => [a.slug, a.name])]} />
				</div>

			{/* the way out, then zoom, north and the whole region */}
			<div className='absolute right-4 top-4 z-30 flex flex-col gap-1.5 sm:right-6 sm:top-6'>
				{onClose || embed ? (
					<button type='button' onClick={() => (onClose ? onClose() : window.parent.postMessage({ type: 'bb-map-close' }, '*'))} aria-label='Close map' className='grid size-10 shrink-0 cursor-pointer place-items-center rounded-full bg-[#15171a] text-white shadow-[0_6px_24px_-14px_rgba(0,0,0,.35)] transition hover:bg-[#2c2f34]'>
						<XIcon size={16} weight='bold' aria-hidden='true' />
					</button>
				) : null}
				{embed ? (
					<a href='/#map' target='_blank' rel='noreferrer' aria-label='Open the map in a new tab' title='Open in a new tab' className='grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border border-[#d8d8d3] bg-white/95 text-[#15171a] shadow-[0_6px_24px_-14px_rgba(0,0,0,.35)] transition hover:bg-white'>
						<ArrowSquareOutIcon size={17} weight='bold' aria-hidden='true' />
					</a>
				) : null}
				{onClose || embed ? <span aria-hidden='true' className='h-2' /> : null}
				{[
					{ k: 'in', label: 'Zoom in', icon: <PlusIcon size={16} weight='bold' /> },
					{ k: 'out', label: 'Zoom out', icon: <MinusIcon size={16} weight='bold' /> },
					{ k: 'north', label: 'Face north', icon: <CompassIcon size={18} style={{ transform: `rotate(${(az * 180) / Math.PI}deg)` }} /> },
					{ k: 'region', label: 'The whole region', icon: <CornersOutIcon size={16} /> },
					{ k: 'me', label: 'Where I am', icon: <GpsFixIcon size={17} />, on: !!me },
					{ k: 'tour', label: tour ? 'Pause the tour' : 'Tour the places', icon: tour ? <PauseIcon size={16} weight='fill' /> : <PlayIcon size={16} weight='fill' />, on: tour },
					{ k: 'link', label: 'Copy a link to this view', icon: <LinkSimpleIcon size={17} /> },
					{ k: 'about', label: 'About this map', icon: <InfoIcon size={17} /> },
				].map((b) => (
					<button key={b.k} type='button' onClick={() => act(b.k)} aria-label={b.label} aria-pressed={'on' in b ? b.on : undefined} title={b.label} className={`grid size-10 cursor-pointer place-items-center rounded-full border shadow-[0_6px_24px_-14px_rgba(0,0,0,.35)] transition ${'on' in b && b.on ? 'border-[#15171a] bg-[#15171a] text-white hover:bg-[#2c2f34]' : 'border-[#d8d8d3] bg-white/95 text-[#15171a] hover:bg-white'}`}>
						{b.icon}
					</button>
				))}
			</div>

			{/* the round views: every place on the map, by area, in a row that scrolls sideways */}
			<div className='absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#f9f9f6] via-[#f9f9f6]/85 to-transparent pb-3 pt-10'>
				<Strip places={shown} open={open?.slug} onPick={go} onHot={setHot} />
			</div>

			{/* a look at a pin or a municipality's name before clicking it */}
			{peek && peek.p?.slug !== open?.slug ? (
				<div style={{ left: `min(${peek.x}px, calc(100% - 21rem))`, ...(peek.up ? { bottom: peek.up } : { top: peek.y + 6 }) }} className='pointer-events-none absolute z-30 w-[20rem] overflow-hidden rounded-[1.25rem] border border-[#d8d8d3] bg-white shadow-[0_18px_40px_-20px_rgba(0,0,0,.45)]'>
					{peek.p ? (
						<>
							{/* eslint-disable-next-line @next/next/no-img-element */}
							<img src={peek.p.photo?.url ?? `${TILES}/views/${peek.p.slug}.webp`} alt='' className='aspect-[16/9] w-full bg-[#eceae2] object-cover' onError={(e) => (e.currentTarget.style.display = 'none')} />
							<div className='p-4'>
								<p className='text-[1.0625rem] font-extrabold leading-tight'>{peek.p.name}</p>
								<p className='mt-1 text-[0.75rem] font-semibold uppercase tracking-[0.1em] text-[#b0322a]'>{peek.p.municipality ?? AREA_NAME[peek.p.area ?? '']}</p>
								<p className='mt-1.5 line-clamp-3 text-[0.875rem] leading-snug text-[#33373d]'>{peek.p.line || peek.p.summary}</p>
								<p className='mt-2 text-[0.75rem] font-semibold text-[#5a5f66]'>Click to zoom in</p>
							</div>
						</>
					) : peek.l ? (
						<div className='p-4'>
							<p className='text-[1.0625rem] font-extrabold leading-tight'>{peek.l.name}</p>
							<p className='mt-1 text-[0.875rem] text-[#5a5f66]'>
								{peek.l.provName}
								{peek.l.pop ? ` · ${peek.l.pop.toLocaleString('en-PH')} people` : ''} · {peek.l.area.toLocaleString('en-PH')} km²
							</p>
						</div>
					) : null}
				</div>
			) : null}

			<p role='status' className='pointer-events-none absolute bottom-[10.5rem] left-1/2 z-40 -translate-x-1/2 rounded-full bg-[#15171a] px-4 py-2 text-center text-[0.8125rem] font-medium text-white shadow-lg empty:hidden sm:bottom-[12.5rem]'>
				{note}
			</p>

			{open ? <PlaceCard p={open} onClose={close} onLeave={onLeave ?? onClose} embed={embed} /> : null}
			{lgu ? <LguCard l={lgu} onClose={() => setLgu(null)} /> : null}
			{about ? <About onClose={() => setAbout(false)} /> : null}
		</div>
	)
}

/** How close to stand, in pixels per metre, by kind of place: a building close up, a mountain or lake from far enough to see
 * the whole of it. A place known only to its area is seen wider still (Lake Lanao is 30 km across). Mirrored in scripts/views.py. */
const NEAR: Record<string, number> = { mountain: 0.03, lake: 0.05, island: 0.15, city: 0.08, nature: 0.25, coast: 0.25, beach: 0.3, falls: 0.4 }
const WIDE: Record<string, number> = { mountain: 0.02, lake: 0.006, island: 0.04 }
/** The ground point in the middle of the screen: view.x/y is the camera, which on high ground is not the point under the middle. */
const centre = (m: MapScene) => m.pick(m.w / 2, m.h / 2).slice(0, 2) as [number, number]
const zoomFor = (p: MapPlace) => (p.precision === 'area' ? (WIDE[p.kind ?? ''] ?? 0.06) : (NEAR[p.kind ?? ''] ?? 2.2))
/** Fly to a place, landing it in the open part of the map beside the card (right on wide screens, bottom sheet on phones). */
const flyTo = (m: MapScene, p: MapPlace) => {
	const s = Math.max(zoomFor(p), m.view.s) // a click goes in, never back out
	return m.w >= 640 ? m.fly(p.at[0], p.at[1], s, m.view.az, undefined, Math.max(m.w * 0.3, (m.w - 448) / 2), m.h * 0.45) : m.fly(p.at[0], p.at[1], s, m.view.az, undefined, m.w / 2, m.h * 0.29)
}

function Strip({ places, open, onPick, onHot }: { places: MapPlace[]; open?: string; onPick: (p: MapPlace) => void; onHot: (slug: string | null) => void }) {
	const row = useRef<HTMLDivElement>(null)
	const by = (k: number) => row.current?.scrollBy({ left: k * row.current.clientWidth * 0.8, behavior: 'smooth' })
	return (
		<div className='relative'>
			<div ref={row} data-drag-scroll className='flex snap-x gap-3 overflow-x-auto scroll-smooth px-4 pb-1 sm:gap-5 sm:px-6 [scrollbar-width:none]'>
				{places.map((p) => (
					<button key={p.slug} type='button' onClick={() => onPick(p)} onMouseEnter={() => onHot(p.slug)} onMouseLeave={() => onHot(null)} onFocus={() => onHot(p.slug)} onBlur={() => onHot(null)} className='group flex w-[5.5rem] shrink-0 snap-start cursor-pointer flex-col items-center text-center sm:w-[7.25rem]'>
						<span className={`relative block size-[4.75rem] overflow-hidden rounded-full border-2 bg-[#eceae2] transition sm:size-[6.25rem] ${open === p.slug ? 'border-[#e84c3d]' : 'border-white group-hover:border-[#e84c3d]'}`}>
							{/* eslint-disable-next-line @next/next/no-img-element */}
							<img src={`${TILES}/views/${p.slug}.webp`} alt='' loading='lazy' className='size-full object-cover' onError={(e) => { const i = e.currentTarget; if (p.photo && i.src !== p.photo.url) i.src = p.photo.url; else i.style.visibility = 'hidden' }} />
						</span>
						<span className='mt-1.5 line-clamp-2 text-[0.75rem] font-bold leading-tight sm:text-[0.8125rem]'>{p.name}</span>
					</button>
				))}
			</div>
			<button type='button' onClick={() => by(-1)} aria-label='Earlier places' className='absolute left-1 top-8 hidden size-9 cursor-pointer place-items-center rounded-full border border-[#d8d8d3] bg-white shadow sm:grid'>
				<CaretLeftIcon size={15} weight='bold' />
			</button>
			<button type='button' onClick={() => by(1)} aria-label='More places' className='absolute right-1 top-8 hidden size-9 cursor-pointer place-items-center rounded-full border border-[#d8d8d3] bg-white shadow sm:grid'>
				<CaretRightIcon size={15} weight='bold' />
			</button>
		</div>
	)
}

function Card({ children, onClose, label }: { children: React.ReactNode; onClose: () => void; label: string }) {
	useEffect(() => {
		const k = (e: KeyboardEvent) => {
			if (e.key !== 'Escape') return
			e.preventDefault() // the card closes, not the dialog the map sits in
			onClose()
		}
		window.addEventListener('keydown', k)
		return () => window.removeEventListener('keydown', k)
	}, [onClose])
	return (
		<aside aria-label={label} className='absolute inset-x-2 bottom-2 z-30 max-h-[62%] overflow-y-auto rounded-3xl border border-[#d8d8d3] bg-white p-7 shadow-[0_24px_60px_-24px_rgba(0,0,0,.45)] sm:inset-x-auto sm:bottom-auto sm:right-20 sm:top-[4.75rem] sm:max-h-[calc(100%-6.25rem)] xl:top-6 xl:max-h-[calc(100%-3rem)] sm:w-[23rem]'>
			<button type='button' onClick={onClose} aria-label='Close' className='absolute right-4 top-4 grid size-8 cursor-pointer place-items-center rounded-full bg-[#f3f3ef] text-[#15171a] hover:bg-[#e9e9e4]'>
				<XIcon size={14} weight='bold' />
			</button>
			{children}
		</aside>
	)
}

function PlaceCard({ p, onClose, onLeave, embed }: { p: MapPlace; onClose: () => void; onLeave?: () => void; embed?: boolean }) {
	return (
		<Card label={p.name} onClose={onClose}>
			{p.photo ? (
				<figure className='-mx-7 -mt-7 mb-5'>
					{/* eslint-disable-next-line @next/next/no-img-element */}
					<img src={p.photo.url} alt='' className='aspect-[16/9] w-full rounded-t-3xl object-cover' />
					<figcaption className='px-7 pt-2 text-[0.6875rem] text-[#5a5f66]'>
						{p.photo.caption ? `${p.photo.caption.replace(/\.$/, '')}. ` : ''}Photo: <a href={p.photo.page} target='_blank' rel='noreferrer' className='underline'>{p.photo.author}</a>, {p.photo.license}
					</figcaption>
				</figure>
			) : null}
			<p className='text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-[#b0322a]'>{[p.municipality, AREA_NAME[p.area ?? '']].filter((v, i, a) => v && a.indexOf(v) === i).join(', ')}</p>
			<h2 className='mt-1 pr-8 text-[1.375rem] font-extrabold leading-tight tracking-[-0.02em]'>{p.name}</h2>
			<p className='mt-2 text-[0.875rem] leading-relaxed text-[#33373d]'>{p.line || p.summary}</p>
			{p.precision !== 'exact' ? (
				<p className='mt-2 text-[0.75rem] text-[#5a5f66]'>{p.precision === 'near' ? 'The pin is within about 300 m of it.' : 'Only the area is known, so the pin is approximate.'}</p>
			) : null}
			{p.history.length ? (
				<>
					<h3 className='mt-5 text-[0.75rem] font-bold uppercase tracking-[0.12em]'>History</h3>
					<ol className='mt-2 border-l border-[#d8d8d3]'>
						{p.history.map((h) => (
							<li key={h.year + h.text} className='relative pb-3 pl-4'>
								<span aria-hidden='true' className='absolute -left-[4.5px] top-1.5 size-2 rounded-full bg-[#e84c3d]' />
								<p className='text-[0.8125rem] font-bold'>{h.year}</p>
								<p className='text-[0.8125rem] leading-relaxed text-[#33373d]'>
									{h.text}{' '}
									<a href={h.source} target='_blank' rel='noreferrer' className='whitespace-nowrap text-[#5a5f66] underline'>
										Source
									</a>
								</p>
							</li>
						))}
					</ol>
				</>
			) : null}
			{/* every place has its page; the map closes as it opens, and from betterbarmm.com's frame the page opens in the
			    window, not in the frame (Link does not read the embed's <base target>) */}
			<Link href={`/places/${p.slug}`} onClick={onLeave} target={embed ? '_top' : undefined} className='mt-5 flex w-full items-center justify-center rounded-full bg-[#15171a] px-4 py-3 text-[0.875rem] font-semibold text-white transition hover:bg-[#2c2f34]'>
				Open the place
			</Link>
		</Card>
	)
}

function LguCard({ l, onClose }: { l: Lgu; onClose: () => void }) {
	return (
		<Card label={l.name} onClose={onClose}>
			<p className='text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-[#b0322a]'>{l.provName}</p>
			<h2 className='mt-1 pr-8 text-[1.375rem] font-extrabold leading-tight tracking-[-0.02em]'>{l.name}</h2>
			<dl className='mt-3 grid grid-cols-2 gap-3 text-[0.8125rem]'>
				{l.pop ? (
					<div>
						<dt className='text-[#5a5f66]'>People, 2024 census</dt>
						<dd className='text-[1.125rem] font-bold'>{l.pop.toLocaleString('en-PH')}</dd>
					</div>
				) : null}
				<div>
					<dt className='text-[#5a5f66]'>Area on the map</dt>
					<dd className='text-[1.125rem] font-bold'>{l.area.toLocaleString('en-PH')} km²</dd>
				</div>
			</dl>
			<div className='mt-4 flex flex-wrap gap-2'>
				<a href={`https://lgu.betterbarmm.com/${l.prov}/${l.slug}`} className='inline-flex rounded-full bg-[#15171a] px-4 py-2 text-[0.8125rem] font-semibold text-white'>
					Its local government
				</a>
				<Link href={`/${l.prov}/${l.slug}`} className='inline-flex rounded-full border border-[#15171a] px-4 py-2 text-[0.8125rem] font-semibold'>
					Travel there
				</Link>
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
					Every building stands where it was mapped, at the height measured from satellite images, drawn 1.7 times taller so a low city still shows its shape. The hills are lifted
					more when you look at the whole region, up to 6 times, and close to true height when you zoom in.
				</p>
				<p>
					Measured: building outlines (OpenStreetMap, Google and Microsoft, through Overture Maps, November 2026), building heights (Google Open Buildings 2.5D, 2023), terrain
					(Copernicus GLO-30), land cover (ESA WorldCover 2021), water and roads (OpenStreetMap), and the borders of provinces, municipalities and barangays (PSA, through the
					Philippine Standard Geographic Code). PSA’s borders are simplified, good to recognise a place, not to settle where it ends.
				</p>
				<p>
					Drawn by hand: the landmarks, modelled from photographs; the gable roofs of small houses; the trees, placed one to a patch of tree cover rather than counted; and the
					people, who show the scale and mark open public ground. A dome on a building means it is mapped as a mosque.
				</p>
				<p>
					Each place’s history lists the page every line comes from. See something wrong? <a href='https://betterbarmm.com/contact' className='underline'>Tell us</a>.
				</p>
				<p className='text-[0.75rem] text-[#5a5f66]'>
					Drag to move · scroll or pinch to zoom · right-drag, Shift-drag or two fingers to turn · Q and E turn, arrows move, / searches, Escape puts the tools away. Where you are is read from your device and never leaves it.
				</p>
			</div>
			<button type='button' onClick={onClose} className='mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#15171a] px-4 py-2 text-[0.8125rem] font-semibold'>
				<ArrowCounterClockwiseIcon size={14} /> Back to the map
			</button>
		</Card>
	)
}
