/* The tile store: which tiles exist, fetching and unpacking them, and the height of the ground anywhere.
   A tile of level k covers 4096 * 2^k metres (UTM zone 51N); the format is written by datasets/map/scripts/tiles.py. */

export const BASE = 4096
const Q = 16384
const T = { i2: Int16Array, u2: Uint16Array, u1: Uint8Array }

export class Store {
	constructor(url, onload) {
		this.url = url
		this.onload = onload
		this.tiles = new Map()
		this.has = new Set()
		this.active = 0
		this.queue = []
	}

	async init() {
		const r = await fetch(`${this.url}/index.json`)
		if (!r.ok) throw new Error('map index')
		const { levels, v } = await r.json()
		this.v = v ?? 0
		for (const k in levels) for (const [i, j] of levels[k]) this.has.add(`${k}/${i}_${j}`)
		this.top = Math.max(...Object.keys(levels).map(Number))
	}

	/** The deepest tile that covers node (L, i, j): itself, or the nearest ancestor that was cut. */
	source(L, i, j) {
		for (let k = L; k <= this.top; k++) {
			if (k >= 0 && this.has.has(`${k}/${i}_${j}`)) return `${k}/${i}_${j}`
			i = Math.floor(i / 2)
			j = Math.floor(j / 2)
		}
		return null
	}

	/** The tile if it is here; otherwise asks for it. */
	get(key, want = true) {
		const t = this.tiles.get(key)
		if (t) {
			t.used = performance.now()
			return t.ready ? t : null
		}
		if (want) {
			this.tiles.set(key, { used: performance.now() })
			this.queue.push(key)
			this.pump()
		}
		return null
	}

	pump() {
		while (this.active < 10 && this.queue.length) {
			const key = this.queue.pop()
			this.active++
			this.fetch(key)
				.then((t) => this.tiles.set(key, t))
				.catch(() => setTimeout(() => this.tiles.delete(key), 4000))
				.finally(() => {
					this.active--
					this.pump()
					this.onload()
				})
		}
	}

	async fetch(key) {
		const r = await fetch(`${this.url}/${key}.bin?v=${this.v}`)
		if (!r.ok) throw new Error(key)
		let buf = await r.arrayBuffer()
		// Some servers unpack it on the way; the gzip mark says whether this one did.
		const m = new Uint8Array(buf, 0, 2)
		if (m[0] === 0x1f && m[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
		return unpack(key, buf)
	}

	/** Drops the tiles not used for longest. */
	trim(max) {
		const all = [...this.tiles].filter(([k, t]) => t.ready && +k[0] < this.top - 1)
		if (all.length <= max) return
		all.sort((a, b) => a[1].used - b[1].used)
		for (const [k] of all.slice(0, all.length - max)) this.tiles.delete(k)
	}

	/** Ground height in metres, from the finest tile that is loaded. */
	elev(x, y) {
		for (let k = 0; k <= this.top; k++) {
			const S = BASE * 2 ** k
			const t = this.tiles.get(`${k}/${Math.floor(x / S)}_${Math.floor(y / S)}`)
			if (t?.ready) return t.elev(x - t.x, y - t.y)
		}
		return 0
	}
}

function unpack(key, buf) {
	const len = new Uint32Array(buf, 0, 1)[0]
	const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len)))
	const a = {}
	for (const n in head.a) {
		const [t, off, count] = head.a[n]
		a[n] = new T[t](buf, 4 + len + off, count)
	}
	const [k, ij] = key.split('/')
	const [i, j] = ij.split('_').map(Number)
	const S = BASE * 2 ** +k
	const n = head.nh
	const h = new Float32Array(n * n)
	for (let r = 0, left = 0, p = 0; r < n; r++) {
		left = r ? left + a.h[p] : a.h[p]
		let v = left
		h[p++] = v / 10
		for (let c = 1; c < n; c++) {
			v += a.h[p]
			h[p++] = v / 10
		}
	}
	const g = S / (n - 1)
	return {
		key,
		ready: true,
		used: performance.now(),
		k: +k,
		S,
		x: i * S,
		y: j * S,
		n,
		h,
		g,
		zmax: head.zmax,
		cover: a.c,
		a,
		bridges: head.br ?? [],
		names: head.nm ?? [],
		/** Bilinear, in metres from the tile's south-west corner. */
		elev(x, y) {
			const u = Math.min(Math.max(x / g, 0), n - 1.0001)
			const v = Math.min(Math.max(y / g, 0), n - 1.0001)
			const c = u | 0
			const r = v | 0
			const p = r * n + c
			const s = u - c
			const t = v - r
			return (h[p] * (1 - s) + h[p + 1] * s) * (1 - t) + (h[p + n] * (1 - s) + h[p + n + 1] * s) * t
		},
	}
}

/** Walks a packed layer: calls `each(points, count)` with metres from the tile's corner. Lines and rings are cached as Float32Arrays. */
export function shapes(t, name) {
	t.shapes ??= {}
	if (t.shapes[name]) return t.shapes[name]
	const out = []
	const n = t.a[`${name}n`]
	const c = t.a[`${name}c`]
	if (n) {
		const u = t.S / Q
		for (let i = 0, p = 0; i < n.length; i++) {
			const f = new Float32Array(n[i] * 2)
			let x = 0
			let y = 0
			let x0 = 1e9
			let y0 = 1e9
			let x1 = -1e9
			let y1 = -1e9
			for (let q = 0; q < n[i]; q++) {
				x += c[p++]
				y += c[p++]
				f[2 * q] = x * u
				f[2 * q + 1] = y * u
				if (x < x0) x0 = x
				if (x > x1) x1 = x
				if (y < y0) y0 = y
				if (y > y1) y1 = y
			}
			f.box = [x0 * u, y0 * u, x1 * u, y1 * u]
			out.push(f)
		}
	}
	t.shapes[name] = out
	return out
}
