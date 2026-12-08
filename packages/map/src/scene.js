/* The map: an orthographic camera looking down at 38 degrees, so the ground is drawn at 0.62 of its depth like the
   Shma drawings, buildings at 1.7 times their height, and hills lifted more the further out you are, so the region
   still shows its relief. Pieces of ground are chosen each frame so each covers about 560 screen pixels. */
import * as THREE from 'three'
import { BASE, Store, shapes } from './data.js'
import { Ground, PAPER } from './ground.js'
import { Builder, atlas, blocks, bridges, crowd, houses, landmark, material, mosque, spriteMaterial, sprites } from './solids.js'

const EL = Math.asin(0.62)
const BZ = 1.35 / Math.cos(EL)
const MIN_L = -5
export const SOLID_AT = 0.14 // pixels per metre at which buildings stand up
const FADE = 220 // ms for one detail level to dissolve into the next

/** Terrain lift by zoom: true height near the ground, up to 6 times at the whole region. */
export const lift = (s) => {
	const t = Math.min(1, Math.max(0, (Math.log(0.3) - Math.log(s)) / (Math.log(0.3) - Math.log(0.0016))))
	return 1.27 + 4.7 * t ** 1.3
}

export class MapScene {
	constructor(canvas, { url, landmarks = [], trusses = [], onframe, fade, overlay }) {
		this.canvas = canvas
		this.onframe = onframe
		this.landmarks = landmarks
		this.trusses = trusses
		const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
		gl.setClearColor(new THREE.Color(...PAPER), 1)
		gl.outputColorSpace = THREE.LinearSRGBColorSpace
		this.gl = gl
		this.dpr = Math.min(window.devicePixelRatio || 1, 2)
		gl.setPixelRatio(this.dpr)
		this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 10)
		this.camera.up.set(0, 0, 1)
		this.scene = new THREE.Scene()
		this.store = new Store(url, () => this.dirty())
		this.ground = new Ground(gl, fade)
		this.ground.overlay = overlay ?? null
		this.gen = 0 // which paint the pieces should have; repaint() moves it on
		const sh = this.ground.shared
		this.solidU = { uEz: sh.uEz, uBz: { value: BZ }, uLine: { value: 0.7 }, uWin: { value: 0 }, uHot: { value: 0 }, uThin: { value: 1 }, uInk: { value: new THREE.Color(0.68, 0.7, 0.73) } }
		this.markU = { ...this.solidU, uInk: { value: new THREE.Color(0.17, 0.18, 0.2) }, uLine: { value: 0.75 } }
		this.spriteU = { uEz: sh.uEz, uBz: { value: BZ }, uPx: { value: 1 }, uThin: this.solidU.uThin }
		this.atlas = atlas()
		this.nodes = new Map() // ground pieces, by "L/i_j"
		this.solids = new Map() // per level-0 tile
		this.queue = []
		this.view = { x: 640000, y: 760000, s: 0.002, az: 0 }
		this.w = 1
		this.h = 1
		this._dirty = true
		this.anim = null
		this.loop = this.loop.bind(this)
	}

	async start() {
		await this.store.init()
		// disposed while the index was loading (React mounts twice in development, or the map was closed): a second loop
		// on the same canvas would share its WebGL context with the scene that replaced this one, and the two corrupt each other
		if (this.disposed) return
		const ro = new ResizeObserver(() => this.resize())
		ro.observe(this.canvas)
		this.ro = ro
		this.resize()
		this.raf = requestAnimationFrame(this.loop)
	}

	dispose() {
		this.disposed = true
		cancelAnimationFrame(this.raf)
		this.ro?.disconnect()
		for (const n of this.nodes.values()) n.dispose()
		for (const s of this.solids.values()) s.dispose()
		this.gl.dispose()
	}

	resize() {
		const r = this.canvas.getBoundingClientRect()
		this.w = Math.max(1, r.width)
		this.h = Math.max(1, r.height)
		this.gl.setSize(this.w, this.h, false)
		this.dirty()
	}

	dirty() {
		this._dirty = true
	}

	/** Nothing waiting to load or build, and some ground drawn: the view in front of the camera is up. */
	get idle() {
		return !this.queue.length && !this.store.active && this.nodes.size > 0
	}

	/** Paints every piece again (the overlay changed): each is rebuilt in turn and dissolves into its new paint. */
	repaint() {
		this.gen++
		this.dirty()
	}

	/* ---- the view ---- */

	vectors() {
		const { az } = this.view
		const se = Math.sin(EL)
		const ce = Math.cos(EL)
		return {
			R: [Math.cos(az), -Math.sin(az)],
			F: [Math.sin(az), Math.cos(az)],
			se,
			ce,
		}
	}

	/** World point (z already lifted) to screen pixels from the top-left. */
	project(x, y, z) {
		const { s } = this.view
		const { R, F, se, ce } = this.vectors()
		const dx = x - this.view.x
		const dy = y - this.view.y
		return [this.w / 2 + s * (dx * R[0] + dy * R[1]), this.h / 2 - s * ((dx * F[0] + dy * F[1]) * se + z * ce)]
	}

	/** The ground under a screen point, following the terrain. */
	pick(px, py) {
		const { s } = this.view
		const { R, F, se, ce } = this.vectors()
		const cx = (px - this.w / 2) / s
		const cy = (this.h / 2 - py) / s
		const ez = this.ground.shared.uEz.value
		let z = 0
		let x = 0
		let y = 0
		for (let k = 0; k < 10; k++) {
			const f = (cy - z * ce) / se
			x = this.view.x + R[0] * cx + F[0] * f
			y = this.view.y + R[1] * cx + F[1] * f
			const z2 = this.store.elev(x, y) * ez
			z = z * 0.35 + z2 * 0.65
		}
		return [x, y, z / ez]
	}

	/** Puts the camera so that ground point (x, y, h) sits at screen point (px, py) at scale s. */
	place(x, y, h, px, py, s, az = this.view.az) {
		this.view.s = s
		this.view.az = az
		const { R, F, se, ce } = this.vectors()
		const z = h * lift(s)
		const cx = (px - this.w / 2) / s
		const cy = (this.h / 2 - py) / s
		const f = (cy - z * ce) / se
		this.view.x = x - (R[0] * cx + F[0] * f)
		this.view.y = y - (R[1] * cx + F[1] * f)
		this.dirty()
	}

	zoomAt(px, py, k) {
		const [x, y, h] = this.pick(px, py)
		const s = Math.min(4.5, Math.max(0.0011, this.view.s * k))
		this.place(x, y, h, px, py, s)
	}

	rotate(da) {
		const [x, y, h] = this.pick(this.w / 2, this.h / 2)
		this.place(x, y, h, this.w / 2, this.h / 2, this.view.s, this.view.az + da)
	}

	/** Glides to a ground point at scale s. */
	/** Ease to (x,y) at scale s; the point lands at screen (px,py), the middle by default. */
	fly(x, y, s, az = 0, ms = 1400, px = this.w / 2, py = this.h / 2) {
		const from = { ...this.view }
		const [cx, cy, ch] = this.pick(this.w / 2, this.h / 2)
		const da = (((az - from.az + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) - Math.PI
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) ms = 0
		this.anim = { t0: performance.now(), ms, from: { x: cx, y: cy, h: ch, s: from.s, az: from.az }, to: { x, y, s, az: from.az + da, px, py } }
		this.dirty()
	}

	step(now) {
		const a = this.anim
		if (!a) return
		const t = a.ms ? Math.min(1, (now - a.t0) / a.ms) : 1
		const e = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
		// zoom out a little on long flights, then in
		const far = Math.hypot(a.to.x - a.from.x, a.to.y - a.from.y)
		const mid = Math.min(a.from.s, a.to.s, Math.min(this.w, this.h) / (far * 1.3 + 1))
		const ls = Math.log(a.from.s) * (1 - e) + Math.log(a.to.s) * e
		const bump = Math.min(0, Math.log(mid) - Math.min(Math.log(a.from.s), Math.log(a.to.s))) * Math.sin(Math.PI * e)
		const x = a.from.x + (a.to.x - a.from.x) * e
		const y = a.from.y + (a.to.y - a.from.y) * e
		const h = this.store.elev(x, y)
		this.place(x, y, h * (t < 1 ? Math.min(1, e * 1.4) : 1), this.w / 2 + (a.to.px - this.w / 2) * e, this.h / 2 + (a.to.py - this.h / 2) * e, Math.exp(ls + bump), a.from.az + (a.to.az - a.from.az) * e)
		if (t >= 1) this.anim = null
	}

	/* ---- each frame ---- */

	loop(now) {
		this.raf = requestAnimationFrame(this.loop)
		this.step(now)
		const busy = this.queue.length > 0 || this.store.active > 0
		if (!this._dirty && !busy && !this.anim && !this._fading) return
		this._dirty = false
		this._fading = false
		this.frame()
		this.build(now)
	}

	frame() {
		const { s, az } = this.view
		const W = this.w
		const H = this.h
		const ez = lift(s)
		const sh = this.ground.shared
		sh.uEz.value = ez
		sh.uScale.value = s
		// light on the slopes; never under 3.5, or a town's hill (Bongao's capitol, Marawi) reads as flat ground up close
		sh.uRelief.value = Math.min(6, Math.max(3.5, 1.1 * ez))
		sh.uPr.value = 1
		// contour interval: lines about 24 px apart on a moderate (15%) slope; 24 px is 24 / s metres across, so 24 / s * .15 up
		const want = (24 / s) * 0.15
		const steps = [5, 10, 20, 50, 100, 200, 500, 1000]
		let iv = steps.find((v) => v >= want) ?? 1000
		sh.uIv.value = iv * 2
		sh.uIvMix.value = Math.min(1, Math.max(0, (iv * 2 - want) / iv))
		// speckle: a power of two of pixels per metre, so it stays the same size on screen
		const g = Math.log2(s * this.dpr * 1.4)
		sh.uGrainF.value = 2 ** Math.floor(g)
		sh.uGrainM.value = g - Math.floor(g)

		const cam = this.camera
		const D = (Math.max(W, H) / s) * 2 + 60000
		cam.left = -W / 2 / s
		cam.right = W / 2 / s
		cam.top = H / 2 / s
		cam.bottom = -H / 2 / s
		cam.near = 1
		cam.far = D * 2.2
		cam.position.set(-Math.sin(az) * Math.cos(EL) * D, -Math.cos(az) * Math.cos(EL) * D, Math.sin(EL) * D)
		cam.lookAt(0, 0, 0)
		cam.updateProjectionMatrix()

		this.scene.clear()
		this.want = []
		this.seen = new Set()
		this.t0 = performance.now()
		const before = this.drawn ?? new Set()
		this.drawn = new Set()
		const top = this.store.top
		const S = BASE * 2 ** top
		const [x0, y0, x1, y1] = this.groundBox()
		for (let i = Math.floor(x0 / S); i <= Math.floor(x1 / S); i++) for (let j = Math.floor(y0 / S); j <= Math.floor(y1 / S); j++) this.visit(top, i, j)
		this.dissolve(before)
		// level-0 solids, thinned out over a band of zoom rather than all gone in one step
		this.solidU.uThin.value = Math.min(1, (s - SOLID_AT) / (SOLID_AT * 0.6))
		if (s >= SOLID_AT) this.placeSolids(s)
		this.gl.render(this.scene, cam)
		this.trim()
		this.onframe?.(this)
	}

	/** Pieces that came in this frame dissolve in over FADE ms while the ones they replace dissolve out
	 * (one dither pattern split between them), so a change of detail level is not a one-frame jump. */
	dissolve(before) {
		const now = this.t0
		this.dying ??= new Map()
		for (const n of this.drawn) {
			if (!before.has(n)) n.born = this.dying.has(n) ? now - FADE * (1 - Math.min(1, (now - this.dying.get(n)) / FADE)) : now
			this.dying.delete(n)
			const u = n.mesh.material.uniforms
			u.uMix.value = Math.min(1, (now - n.born) / FADE)
			u.uSide.value = 1
			if (u.uMix.value < 1) this._fading = true
		}
		for (const n of before) if (!this.drawn.has(n) && !this.dying.has(n)) this.dying.set(n, now)
		for (const [n, t] of this.dying) {
			const m = (now - t) / FADE
			if (m >= 1 || n.gone) {
				this.dying.delete(n)
				if (n.retired && !n.gone) {
					n.dispose()
					n.gone = true
				}
				continue
			}
			const u = n.mesh.material.uniforms
			u.uMix.value = m
			u.uSide.value = 0
			n.used = now
			n.mesh.position.set(n.x - this.view.x, n.y - this.view.y, 0)
			this.scene.add(n.mesh)
			this._fading = true
		}
	}

	/** World x/y bounds of everything on screen (with room for hills). */
	groundBox() {
		const pts = []
		for (const [px, py] of [[0, 0], [this.w, 0], [0, this.h], [this.w, this.h]])
			for (const z of [0, 3000 * lift(this.view.s)]) {
				const { R, F, se, ce } = this.vectors()
				const cx = (px - this.w / 2) / this.view.s
				const cy = (this.h / 2 - py) / this.view.s
				const f = (cy - z * ce) / se
				pts.push([this.view.x + R[0] * cx + F[0] * f, this.view.y + R[1] * cx + F[1] * f])
			}
		return [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))]
	}

	onScreen(x, y, size, zmax) {
		let a = 1e9
		let b = -1e9
		let c = 1e9
		let d = -1e9
		const ez = this.ground.shared.uEz.value
		for (const [px, py] of [[x, y], [x + size, y], [x, y + size], [x + size, y + size]])
			for (const z of [0, zmax * ez]) {
				const [u, v] = this.project(px, py, z)
				a = Math.min(a, u)
				b = Math.max(b, u)
				c = Math.min(c, v)
				d = Math.max(d, v)
			}
		return b > -40 && a < this.w + 40 && d > -40 && c < this.h + 40 ? b - a : 0
	}

	visit(L, i, j) {
		const size = BASE * 2 ** L
		const key = `${L}/${i}_${j}`
		const src = this.store.source(L, i, j)
		if (!src) return
		const known = this.nodes.get(key)
		const wide = this.onScreen(i * size, j * size, size, known?.zmax ?? 3000)
		if (!wide) return
		const fine = wide * this.dpr > 560 && L > MIN_L
		const quad = [1, 1, 1, 1] // the quarters this piece itself fills
		if (fine) {
			// a quarter goes to finer pieces when its child is built, not needed, or (zooming out) still covered by the
			// finer pieces drawn a moment ago; this coarser piece fills only the rest, rather than stretching blurry over all
			const kids = this.kids(L, i, j)
			kids.forEach(([l, a, b], k) => {
				if (!this.needs(l, a, b) || this.nodes.has(`${l}/${a}_${b}`)) quad[k] = 0
				else {
					this.request(l, a, b, wide)
					if (this.covered(l, a, b, 8)) quad[k] = 0
				}
			})
			kids.forEach(([l, a, b], k) => quad[k] || this.cover(l, a, b, 8))
			if (!quad.some(Boolean)) return
		}
		// a piece painted before the last repaint stays up until its new paint is built
		const n = known?.gen === this.gen ? known : (this.request(L, i, j, wide) ?? known)
		if (!n) return
		n.used = performance.now()
		n.mesh.position.set(n.x - this.view.x, n.y - this.view.y, 0)
		n.mesh.material.uniforms.uQuad.value.set(...quad)
		this.scene.add(n.mesh)
		this.drawn.add(n)
	}

	kids(L, i, j) {
		return [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => [L - 1, 2 * i + a, 2 * j + b])
	}

	needs(L, i, j) {
		const sz = BASE * 2 ** L
		return Boolean(this.store.source(L, i, j)) && this.onScreen(i * sz, j * sz, sz, this.nodes.get(`${L}/${i}_${j}`)?.zmax ?? 3000) > 0
	}

	/** Whether a piece, or finer pieces already built under it (as far down as d levels), can fill its place this frame. */
	covered(L, i, j, d) {
		if (this.nodes.has(`${L}/${i}_${j}`)) return true
		return d > 0 && L > MIN_L && this.kids(L, i, j).every(([l, a, b]) => !this.needs(l, a, b) || this.covered(l, a, b, d - 1))
	}

	/** Draws a piece if built (refining as usual), or else the finer built pieces under it. */
	cover(L, i, j, d) {
		if (this.nodes.has(`${L}/${i}_${j}`) || d === 0 || L <= MIN_L) return this.visit(L, i, j)
		for (const [l, a, b] of this.kids(L, i, j)) if (this.needs(l, a, b)) this.cover(l, a, b, d - 1)
	}

	request(L, i, j, prio) {
		const key = `${L}/${i}_${j}`
		const have = this.nodes.get(key)
		if (have?.gen === this.gen) return have
		const t = this.store.get(this.store.source(L, i, j))
		if (!t) return null
		if (!this.queue.some((q) => q.key === key)) this.queue.push({ key, L, i, j, t, prio })
		return null
	}

	/** Builds waiting pieces for up to 9 ms a frame, biggest on screen first. */
	build(now) {
		const end = performance.now() + 9
		this.queue.sort((a, b) => a.prio - b.prio)
		while (this.queue.length && performance.now() < end) {
			const q = this.queue.pop()
			const old = this.nodes.get(q.key)
			if (old?.gen === this.gen) continue
			const n = this.ground.make(q.t, q.L, q.i, q.j)
			n.used = now
			n.gen = this.gen
			this.nodes.set(q.key, n)
			if (old) {
				// out of the pieces, dissolving out under the new one, then let go (dissolve())
				old.retired = true
				this.dying?.set(old, this.t0 ?? now)
			}
			this._dirty = true
		}
		while (this.solidQueue?.length && performance.now() < end + 4) {
			const key = this.solidQueue.pop()
			if (this.solids.has(key)) continue
			const t = this.store.get(key, false)
			if (t) this.solids.set(key, this.makeSolids(t))
			this._dirty = true
		}
	}

	trim() {
		const max = this.dpr > 1.5 ? 150 : 220
		if (this.nodes.size > max) {
			const all = [...this.nodes].filter(([, n]) => n.used < this.t0).sort((a, b) => a[1].used - b[1].used)
			for (const [k, n] of all.slice(0, this.nodes.size - max)) {
				n.dispose()
				n.gone = true
				this.nodes.delete(k)
			}
		}
		if (this.solids.size > 40) {
			const all = [...this.solids].filter(([, n]) => n.used < this.t0).sort((a, b) => a[1].used - b[1].used)
			for (const [k, n] of all.slice(0, this.solids.size - 40)) {
				n.dispose()
				this.solids.delete(k)
			}
		}
		this.store.trim(160)
	}

	/* ---- the standing things of one level-0 tile ---- */

	placeSolids(s) {
		const [x0, y0, x1, y1] = this.groundBox()
		this.solidQueue = []
		const z = Math.min(s, 1)
		this.solidU.uLine.value = 0.55 + z * 0.35
		this.solidU.uInk.value.setRGB(...(s < 0.35 ? [0.8, 0.81, 0.84] : s < 0.8 ? [0.74, 0.76, 0.79] : [0.66, 0.68, 0.72]))
		this.solidU.uWin.value = Math.min(1, Math.max(0, (s - 0.7) * 2))
		this.spriteU.uPx.value = s
		for (let i = Math.floor(x0 / BASE); i <= Math.floor(x1 / BASE); i++)
			for (let j = Math.floor(y0 / BASE); j <= Math.floor(y1 / BASE); j++) {
				const key = `0/${i}_${j}`
				if (!this.store.has.has(key)) continue
				const t = this.store.get(key)
				if (!t || !this.onScreen(t.x, t.y, BASE, t.zmax + 120)) continue
				let o = this.solids.get(key)
				if (!o) {
					this.solidQueue.push(key)
					continue
				}
				o.used = performance.now()
				for (const m of o.meshes) {
					if (m.userData.trees) {
						if (s < 0.2) continue
						m.geometry.instanceCount = Math.ceil(m.userData.n * Math.min(1, (s / 0.9) ** 2))
						m.material.uniforms.uBoost.value = Math.min(2.4, Math.max(1, 0.95 / s))
					}
					m.userData.org.set(this.view.x - t.x, this.view.y - t.y)
					this.scene.add(m)
				}
			}
	}

	makeSolids(t) {
		const lms = this.landmarks.filter((m) => m.at[0] >= t.x && m.at[0] < t.x + BASE && m.at[1] >= t.y && m.at[1] < t.y + BASE)
		const gone = this.landmarks.flatMap((m) => m.gone ?? [])
		const skip = gone.length
			? (x, y) => gone.some((g) => (g.r ? Math.hypot(x - g.c[0], y - g.c[1]) < g.r : inRing(g.ring, x, y)))
			: null
		const meshes = []
		const local = (mat) => {
			// every solid's coordinates are relative to its tile, so float32 stays sharp
			const m = mat.clone()
			m.uniforms = { ...mat.uniforms, uOrg: { value: new THREE.Vector2() } }
			return m
		}
		const instMat = local(this.instMat ??= material(true, this.solidU))
		const flatMat = local(this.flatMat ??= material(false, this.solidU))
		const markMat = local(this.markMat ??= material(false, this.markU))
		const tile = { ...t, x: 0, y: 0, elev: t.elev }
		const hs = houses(tile, instMat, skip && ((x, y) => skip(x + t.x, y + t.y)))
		if (hs) meshes.push(hs)
		const b = new Builder()
		blocks(b, tile, skip && ((x, y) => skip(x + t.x, y + t.y)))
		// mosques: a dome and a minaret
		const { bx, by, bl, bw, bh, bk } = t.a
		if (bk) for (let i = 0; i < bk.length; i++) if (bk[i] & 2) mosque(b, bx[i] / 16, by[i] / 16, t.elev(bx[i] / 16, by[i] / 16), bh[i] / 4, Math.min(bl[i], bw[i]) / 10)
		bridges(b, tile, this.trusses.map((q) => ({ ...q, at: [q.at[0] - t.x, q.at[1] - t.y] })))
		const bm = b.mesh(flatMat)
		if (bm) meshes.push(bm)
		if (lms.length) {
			const lb = new Builder()
			for (const m of lms) {
				const rel = shift(m, -t.x, -t.y)
				landmark(lb, rel, t.elev(m.at[0] - t.x, m.at[1] - t.y))
			}
			const lm = lb.mesh(markMat)
			if (lm) meshes.push(lm)
		}
		const occ = occupancy(t)
		const free = (x, y) => {
			const u = Math.floor((x / BASE) * 512)
			const v = Math.floor((1 - y / BASE) * 512)
			return u >= 0 && v >= 0 && u < 512 && v < 512 && !occ[v * 512 + u]
		}
		const ppl = crowd(t, (x, y) => !free(x, y))
		const sp = sprites(tile, local(this.spriteMat ??= spriteMaterial(this.spriteU, this.atlas)), free, ppl)
		if (sp) {
			sp.userData.trees = true
			meshes.push(sp)
		}
		for (const m of meshes) m.userData.org = m.material.uniforms.uOrg.value
		return {
			meshes,
			used: performance.now(),
			dispose() {
				for (const m of meshes) {
					m.geometry.dispose()
					m.material.dispose()
				}
			},
		}
	}
}

function shift(m, dx, dy) {
	const p = (q) => [q[0] + dx, q[1] + dy]
	return { ...m, sub: m.sub.map((s) => ({ ...s, ...(s.ring ? { ring: s.ring.map(p) } : {}), ...(s.at ? { at: p(s.at) } : {}) })) }
}

function inRing(r, x, y) {
	let c = false
	for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c
	return c
}

/** Where a tree may not stand: water, roads and buildings, as an 8 m grid. */
function occupancy(t) {
	const cv = document.createElement('canvas')
	cv.width = cv.height = 512
	const g = cv.getContext('2d', { willReadFrequently: true })
	const s = 512 / BASE
	g.setTransform(s, 0, 0, -s, 0, 512)
	g.lineCap = 'round'
	const draw = (name, w, fill) => {
		const list = shapes(t, name)
		g.beginPath()
		for (const f of list) {
			g.moveTo(f[0], f[1])
			for (let i = 2; i < f.length; i += 2) g.lineTo(f[i], f[i + 1])
			if (fill) g.closePath()
		}
		if (fill) g.fill('evenodd')
		else {
			g.lineWidth = w
			g.stroke()
		}
	}
	g.fillStyle = g.strokeStyle = '#000'
	for (const n of ['sea', 'lake', 'runway', 'court']) draw(n, 0, true)
	for (const [n, w] of [['river', 14], ['main', 16], ['second', 13], ['third', 10], ['minor', 7]]) draw(n, w)
	const { bx, by, bl, bw } = t.a
	if (bx) for (let i = 0; i < bx.length; i++) g.fillRect(bx[i] / 16 - bl[i] / 20, by[i] / 16 - bw[i] / 20, bl[i] / 10, bw[i] / 10)
	const d = g.getImageData(0, 0, 512, 512).data
	const o = new Uint8Array(512 * 512)
	for (let i = 0; i < o.length; i++) o[i] = d[4 * i + 3] > 40 ? 1 : 0
	return o
}

export { controls } from './controls.js'
