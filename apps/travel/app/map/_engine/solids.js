/* Everything that stands up: houses and blocks from their measured footprints and heights, hand-built landmarks,
   bridges, trees, and the people, cars and boats that give the drawing its scale. */
import * as THREE from 'three'
import { shapes } from './data.js'
import { DITHER } from './ground.js'

const rnd = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647

/* One shader for every solid. Each vertex carries `e`: four distances that are 0 on a face's outer edges, so the
   edges are inked at a steady pixel width at any zoom. `w` is wall position in bays and floors, for windows. */
const VERT = /* glsl */ `
attribute vec4 e; attribute vec3 col; attribute vec4 w;
#ifdef INST
attribute vec4 iA; // x, y, ground z, angle
attribute vec4 iB; // length, width, height, kind
#endif
uniform float uEz, uBz; uniform vec2 uOrg;
varying vec4 vE, vW; varying vec3 vC; varying float vK;
void main() {
	vec3 p = position; vE = e; vC = col; vW = w; vK = 0.;
#ifdef INST
	float big = step(8.5, iB.z) + step(280., iB.x * iB.y); float rise = big > 0. ? 0. : iB.y * .22;
	vec3 q = vec3(p.x * iB.x, p.y * iB.y, p.z < 0. ? -4. : p.z > 1.5 ? iB.z + rise : p.z * iB.z);
	if (rise == 0. && p.z > 1.5) vE = vec4(1.); // a flat roof has no ridge
	float c = cos(iA.w), s = sin(iA.w); p = vec3(iA.x + q.x * c - q.y * s, iA.y + q.x * s + q.y * c, iA.z * uEz + q.z * uBz);
	vW = vec4(w.x * max(1., floor((p.z > 0. ? 1. : 1.) * (w.z > .5 ? iB.y : iB.x) / 4.)), w.y * max(1., floor(iB.z / 3.4)), iB.z, w.w);
	vK = iB.w; vC = col;
#else
	p.z = w.z * uEz + p.z * uBz; vW = vec4(w.xy, w.w, 1.);
#endif
	gl_Position = projectionMatrix * modelViewMatrix * vec4(p.xy - uOrg, p.z, 1.);
}`

const FRAG = /* glsl */ `
precision highp float;
uniform float uLine, uWin, uHot, uThin; uniform vec3 uInk;
varying vec4 vE, vW; varying vec3 vC; varying float vK;
${DITHER}
float edge(vec4 e) { vec4 d = e / max(fwidth(e), vec4(1e-5)); float m = min(min(d.x, d.y), min(d.z, d.w)); return 1. - smoothstep(uLine - .5, uLine + .5, m); }
void main() {
	if (dither() > uThin) discard; // thinned out as the map zooms away
	vec3 c = vC;
	if (mod(vK, 2.) > .5) c = mix(c, vec3(1., .985, .95), .0);
	if (uWin > 0. && vW.z > 4.5 && vW.w > .5) { // windows on taller walls
		vec2 f = fract(vW.xy), d = fwidth(vW.xy);
		vec2 lo = smoothstep(vec2(.22, .3) - d, vec2(.22, .3), f) - smoothstep(vec2(.78) - d, vec2(.78), f);
		c = mix(c, c * .9, lo.x * lo.y * uWin);
	}
	gl_FragColor = vec4(mix(c, uInk, edge(vE)), 1.);
}`

export function material(inst, shared) {
	return new THREE.ShaderMaterial({
		vertexShader: VERT,
		fragmentShader: FRAG,
		defines: inst ? { INST: 1 } : {},
		uniforms: { ...shared, uOrg: { value: new THREE.Vector2() } },
		side: THREE.DoubleSide,
	})
}

/* The house: a unit box with a gable that the shader flattens on blocks. z<0 marks the footing, z=2 the ridge. */
function houseGeometry() {
	const P = []
	const E = []
	const C = []
	const W = []
	const quad = (a, b, c, d, col, wall, side) => {
		for (const [p, e] of [[a, [0, 0, 1, 1]], [b, [1, 0, 0, 1]], [c, [1, 1, 0, 0]], [a, [0, 0, 1, 1]], [c, [1, 1, 0, 0]], [d, [0, 1, 1, 0]]]) {
			P.push(...p)
			E.push(...e)
			C.push(...col)
			W.push(e[0], e[1] ? 1 : 0, side, wall)
		}
	}
	const tri = (a, b, c, col) => {
		for (const [p, e] of [[a, [0, 1, 1, 1]], [b, [1, 0, 1, 1]], [c, [1, 1, 0, 1]]]) {
			P.push(...p)
			E.push(e[0] + e[1] - 1, e[1] + e[2] - 1, e[0] + e[2] - 1, 1)
			C.push(...col)
			W.push(0, 0, 0, 0)
		}
	}
	const h = 0.5
	const w1 = [0.965, 0.965, 0.96]
	const w2 = [0.88, 0.885, 0.895]
	const w3 = [0.925, 0.928, 0.935]
	// walls: z from -1 (footing) to 1 (eaves)
	quad([-h, -h, -1], [h, -h, -1], [h, -h, 1], [-h, -h, 1], w1, 1, 0)
	quad([h, -h, -1], [h, h, -1], [h, h, 1], [h, -h, 1], w3, 1, 1)
	quad([h, h, -1], [-h, h, -1], [-h, h, 1], [h, h, 1], w2, 1, 0)
	quad([-h, h, -1], [-h, -h, -1], [-h, -h, 1], [-h, h, 1], w2, 1, 1)
	// roof: two slopes to a ridge along x (z = 2), and the gable ends
	const r1 = [0.975, 0.975, 0.97]
	const r2 = [0.93, 0.93, 0.93]
	quad([-h, -h, 1], [h, -h, 1], [h, 0, 2], [-h, 0, 2], r1, 0, 0)
	quad([h, h, 1], [-h, h, 1], [-h, 0, 2], [h, 0, 2], r2, 0, 0)
	tri([h, -h, 1], [h, h, 1], [h, 0, 2], w3)
	tri([-h, h, 1], [-h, -h, 1], [-h, 0, 2], w2)
	const g = new THREE.InstancedBufferGeometry()
	g.setAttribute('position', new THREE.Float32BufferAttribute(P.map((v, i) => (i % 3 === 2 ? (v < 0 ? -1 : v === 1 ? 1 : v) : v)), 3))
	g.setAttribute('e', new THREE.Float32BufferAttribute(E, 4))
	g.setAttribute('col', new THREE.Float32BufferAttribute(C, 3))
	g.setAttribute('w', new THREE.Float32BufferAttribute(W, 4))
	return g
}
let HOUSE = null

/** Every rectangular building of a tile as one instanced draw; returns null when there are none. */
export function houses(t, mat, skip) {
	const { bx, by, bl, bw, ba, bh, bk } = t.a
	if (!bx) return null
	HOUSE ??= houseGeometry()
	const n = bx.length
	const A = new Float32Array(n * 4)
	const B = new Float32Array(n * 4)
	let m = 0
	for (let i = 0; i < n; i++) {
		const x = bx[i] / 16
		const y = by[i] / 16
		if (skip && skip(t.x + x, t.y + y)) continue
		A[m * 4] = t.x + x
		A[m * 4 + 1] = t.y + y
		A[m * 4 + 2] = t.elev(x, y)
		A[m * 4 + 3] = (ba[i] / 256) * Math.PI
		B[m * 4] = bl[i] / 10
		B[m * 4 + 1] = bw[i] / 10
		B[m * 4 + 2] = bh[i] / 4
		B[m * 4 + 3] = bk[i]
		m++
	}
	const g = new THREE.InstancedBufferGeometry()
	for (const k of ['position', 'e', 'col', 'w']) g.setAttribute(k, HOUSE.getAttribute(k))
	g.setAttribute('iA', new THREE.InstancedBufferAttribute(A.subarray(0, m * 4), 4))
	g.setAttribute('iB', new THREE.InstancedBufferAttribute(B.subarray(0, m * 4), 4))
	g.instanceCount = m
	const mesh = new THREE.Mesh(g, mat)
	mesh.frustumCulled = false
	return mesh
}

/* ---- merged solids: odd-shaped buildings, landmarks and bridges, built on the CPU into one geometry ---- */

export class Builder {
	constructor() {
		this.P = []
		this.E = []
		this.C = []
		this.W = []
	}
	push(p, e, c, w) {
		this.P.push(...p)
		this.E.push(...e)
		this.C.push(...c)
		this.W.push(...w)
	}
	/** A wall from a to b, between z0 and z1 (true metres above ground z g). */
	wall(a, b, z0, z1, g, col, win) {
		const dx = b[0] - a[0]
		const dy = b[1] - a[1]
		const len = Math.hypot(dx, dy)
		const k = 1 - ((-dy / len + 1) / 2) * 0.12 - (dx < 0 ? 0.04 : 0)
		const c = col.map((v) => v * k)
		const bays = win ? Math.max(1, Math.floor(len / (win.bay || 4))) : 0
		const fl = win ? win.floors || Math.max(1, Math.round((z1 - z0) / 3.6)) : 0
		const ws = win ? 1 : 0
		const v = [
			[a, z0, [0, 0, 1, 1], 0, 0],
			[b, z0, [1, 0, 0, 1], bays, 0],
			[b, z1, [1, 1, 0, 0], bays, fl],
			[a, z0, [0, 0, 1, 1], 0, 0],
			[b, z1, [1, 1, 0, 0], bays, fl],
			[a, z1, [0, 1, 1, 0], 0, fl],
		]
		for (const [p, z, e, u, f] of v) this.push([p[0], p[1], z], e, c, [u, f, g, ws ? z1 - z0 : 0])
	}
	/** A flat polygon at height z, triangulated; only its outline is inked. */
	cap(ring, z, g, col) {
		const tris = THREE.ShapeUtils.triangulateShape(ring.map((p) => new THREE.Vector2(p[0], p[1])), [])
		const n = ring.length
		for (const t of tris) {
			const ex = [0, 1, 2].map((q) => {
				const a = t[q]
				const b = t[(q + 1) % 3]
				return Math.abs(a - b) === 1 || Math.abs(a - b) === n - 1
			})
			// barycentric distance to each outer edge; an inner edge never inks
			const bc = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
			t.forEach((vi, q) => {
				const b = bc[q]
				const e = [ex[0] ? b[2] : 1, ex[1] ? b[0] : 1, ex[2] ? b[1] : 1, 1]
				this.push([ring[vi][0], ring[vi][1], z], e, col, [0, 0, g, 0])
			})
		}
	}
	tri(a, b, c, col, g) {
		const bc = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
		;[a, b, c].forEach((p, q) => this.push(p, [bc[q][2], bc[q][0], bc[q][1], 1], col, [0, 0, g, 0]))
	}
	quad(a, b, c, d, col, g) {
		for (const [p, e] of [[a, [0, 0, 1, 1]], [b, [1, 0, 0, 1]], [c, [1, 1, 0, 0]], [a, [0, 0, 1, 1]], [c, [1, 1, 0, 0]], [d, [0, 1, 1, 0]]]) this.push(p, e, col, [0, 0, g, 0])
	}
	/** A smooth round solid (cylinder, cone or dome) as a lathe; inked only at its rims and silhouette. */
	lathe(x, y, g, prof, col, seg = 20) {
		// ink the rims where the profile turns sharply, never the apex
		const crease = prof.map((p, i) => {
			if (p[0] < 0.05) return false
			if (i === 0 || i === prof.length - 1) return true
			const a = Math.atan2(p[1] - prof[i - 1][1], p[0] - prof[i - 1][0])
			const b = Math.atan2(prof[i + 1][1] - p[1], prof[i + 1][0] - p[0])
			return Math.abs(((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI) > 0.6
		})
		for (let i = 0; i < prof.length - 1; i++) {
			const [r0, z0] = prof[i]
			const [r1, z1] = prof[i + 1]
			for (let s = 0; s < seg; s++) {
				const a0 = (s / seg) * Math.PI * 2
				const a1 = ((s + 1) / seg) * Math.PI * 2
				const sh = (a) => 0.84 + 0.16 * (0.5 - 0.5 * Math.cos(a + 2.4))
				const P = (r, z, a) => [x + r * Math.cos(a), y + r * Math.sin(a), z]
				const k0 = col.map((v) => v * sh(a0))
				const k1 = col.map((v) => v * sh(a1))
				const rim0 = crease[i] ? 0 : 1
				const rim1 = crease[i + 1] ? 0 : 1
				const V = [
					[P(r0, z0, a0), k0, rim0],
					[P(r0, z0, a1), k1, rim0],
					[P(r1, z1, a1), k1, rim1],
					[P(r0, z0, a0), k0, rim0],
					[P(r1, z1, a1), k1, rim1],
					[P(r1, z1, a0), k0, rim1],
				]
				for (const [p, c, r] of V) this.push(p, [r, 1, 1, 1], c, [0, 0, g, 0])
			}
		}
	}
	mesh(mat) {
		if (!this.P.length) return null
		const g = new THREE.BufferGeometry()
		g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3))
		g.setAttribute('e', new THREE.Float32BufferAttribute(this.E, 4))
		g.setAttribute('col', new THREE.Float32BufferAttribute(this.C, 3))
		g.setAttribute('w', new THREE.Float32BufferAttribute(this.W, 4))
		const m = new THREE.Mesh(g, mat)
		m.frustumCulled = false
		return m
	}
}

const hex = (h) => {
	const n = parseInt(h.slice(1), 16)
	return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}
const WALL = [0.96, 0.96, 0.955]
const ROOF = [0.975, 0.975, 0.97]

/** Buildings that are not rectangles, as walls and a roof on their own outline. */
export function blocks(b, t, skip) {
	const { pn, pc, ph } = t.a
	if (!pn) return
	for (let i = 0, p = 0; i < pn.length; i++) {
		const ring = []
		let x = 0
		let y = 0
		for (let q = 0; q < pn[i]; q++) {
			x += pc[p++]
			y += pc[p++]
			ring.push([t.x + x / 4, t.y + y / 4])
		}
		const cx = ring.reduce((s, q) => s + q[0], 0) / ring.length
		const cy = ring.reduce((s, q) => s + q[1], 0) / ring.length
		if (skip && skip(cx, cy)) continue
		const g = t.elev(cx - t.x, cy - t.y)
		const h = ph[i] / 4
		const win = h > 4.5 ? { bay: 4 } : null
		for (let q = 0; q < ring.length; q++) b.wall(ring[q], ring[(q + 1) % ring.length], -4, h, g, WALL, win)
		b.cap(ring, h, g, ROOF)
	}
}

/** Bridges: a deck on piers, with steel trusses where the data or a landmark asks for them. */
export function bridges(b, t, trusses = []) {
	for (const br of t.bridges) {
		const p = br.p.map((q) => [t.x + q[0], t.y + q[1], q[2]])
		const n = p.length
		const hw = br.w / 2 + 1
		const g = (q) => t.elev(q[0] - t.x, q[1] - t.y)
		const side = (k) =>
			p.map((q, i) => {
				const a = p[Math.max(0, i - 1)]
				const c = p[Math.min(n - 1, i + 1)]
				const dx = c[0] - a[0]
				const dy = c[1] - a[1]
				const l = Math.hypot(dx, dy) || 1
				return [q[0] - (dy / l) * hw * k, q[1] + (dx / l) * hw * k, q[2]]
			})
		const A = side(1)
		const D = side(-1)
		const ge = Math.min(g(p[0]), g(p[n - 1]))
		for (let i = 0; i < n - 1; i++) {
			const z0 = A[i][2] + 0
			const z1 = A[i + 1][2]
			b.quad([A[i][0], A[i][1], z0], [A[i + 1][0], A[i + 1][1], z1], [D[i + 1][0], D[i + 1][1], z1], [D[i][0], D[i][1], z0], [1, 1, 1], ge)
			for (const S of [A, D]) b.quad([S[i][0], S[i][1], S[i][2] - 1.6], [S[i + 1][0], S[i + 1][1], S[i + 1][2] - 1.6], [S[i + 1][0], S[i + 1][1], S[i + 1][2]], [S[i][0], S[i][1], S[i][2]], [0.85, 0.855, 0.865], ge)
			if (i % 3 === 2 && p[i][2] > 3) for (const S of [A, D]) b.lathe(S[i][0], S[i][1], ge, [[1.2, -4], [1.2, S[i][2] - 1.6]], [0.92, 0.92, 0.925], 8)
		}
		const mid = p[n >> 1]
		const truss = trusses.find((q) => Math.hypot(q.at[0] - mid[0], q.at[1] - mid[1]) < 90 && n > 12)
		if (truss) {
			const ht = truss.h
			const col = hex(truss.c)
			for (const S of [A, D]) {
				const m = S.filter((_, i) => i > n * 0.12 && i < n * 0.88)
				for (let i = 0; i < m.length - 1; i++) {
					const a = m[i]
					const c = m[i + 1]
					const bar = (u, v) => {
						const dx = v[0] - u[0]
						const dy = v[1] - u[1]
						const l = Math.hypot(dx, dy) || 1
						const ox = (-dy / l) * 0.25
						const oy = (dx / l) * 0.25
						b.quad([u[0] - ox, u[1] - oy, u[2]], [v[0] - ox, v[1] - oy, v[2]], [v[0] + ox, v[1] + oy, v[2] + 0.5], [u[0] + ox, u[1] + oy, u[2] + 0.5], col, ge)
					}
					bar([a[0], a[1], a[2] + ht], [c[0], c[1], c[2] + ht])
					bar([a[0], a[1], a[2] + (i % 2 ? ht : 0)], [c[0], c[1], c[2] + (i % 2 ? 0 : ht)])
				}
			}
		}
	}
}

/* ---- landmarks: the solids of landmarks.json, in true metres ---- */

export function landmark(b, m, ground) {
	const g = ground
	for (const s of m.sub) {
		if (s.t === 'prism') {
			const r = s.ring
			const wc = hex(s.wall || '#ffffff')
			const win = s.win ? { bay: s.bay, floors: s.floors } : null
			for (let i = 0; i < r.length; i++) b.wall(r[i], r[(i + 1) % r.length], s.z0, s.z1, g, wc, win)
			const rc = hex(s.roofc || '#f4f4f3')
			if ((s.roof === 'hip' || s.roof === 'gable') && r.length === 4) {
				let p = r.slice()
				const d = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1])
				if (d(p[0], p[1]) < d(p[1], p[2])) p.push(p.shift())
				const W = d(p[1], p[2])
				const Ln = d(p[0], p[1])
				const ins = s.roof === 'hip' ? Math.min(0.45, (W * 0.5) / Ln) : 0
				const mid = (a, c) => [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]
				const e1 = mid(p[1], p[2])
				const e0 = mid(p[3], p[0])
				const A = [e0[0] + (e1[0] - e0[0]) * ins, e0[1] + (e1[1] - e0[1]) * ins, s.z1 + s.rise]
				const D = [e1[0] + (e0[0] - e1[0]) * ins, e1[1] + (e0[1] - e1[1]) * ins, s.z1 + s.rise]
				const P = p.map((q) => [q[0], q[1], s.z1])
				b.quad(P[0], P[1], D, A, rc.map((v) => v * 0.97), g)
				b.quad(P[2], P[3], A, D, rc, g)
				b.tri(P[1], P[2], D, s.roof === 'gable' ? wc : rc.map((v) => v * 0.93), g)
				b.tri(P[3], P[0], A, s.roof === 'gable' ? wc : rc.map((v) => v * 0.93), g)
			} else b.cap(r, s.z1, g, rc)
		} else if (s.t === 'cyl') b.lathe(s.at[0], s.at[1], g, [[s.r, s.z0], [s.r2 ?? s.r, s.z1], [0, s.z1]], hex(s.c))
		else if (s.t === 'cone') b.lathe(s.at[0], s.at[1], g, [[s.r, s.z0], [0.01, s.z1]], hex(s.c))
		else if (s.t === 'dome') {
			const prof = []
			for (let i = 0; i <= 8; i++) {
				const a = (i / 8) * (Math.PI / 2)
				prof.push([Math.max(0.01, s.r * Math.cos(a) * (1 + 0.12 * Math.sin(a * 2))), s.z0 + s.hz * Math.sin(a)])
			}
			b.lathe(s.at[0], s.at[1], g, prof, hex(s.c))
			if (s.fin) b.lathe(s.at[0], s.at[1], g, [[0.12, s.z0 + s.hz], [0.08, s.z0 + s.hz + s.fin]], [0.2, 0.2, 0.22], 6)
		} else if (s.t === 'cross') {
			const u = s.r
			const [x, y] = s.at
			b.lathe(x, y, g, [[0.12 * u, s.z0], [0.12 * u, s.z0 + 3 * u]], [0.2, 0.2, 0.22], 6)
			b.quad([x - u, y, s.z0 + 2 * u - 0.1], [x + u, y, s.z0 + 2 * u - 0.1], [x + u, y, s.z0 + 2 * u + 0.1], [x - u, y, s.z0 + 2 * u + 0.1], [0.2, 0.2, 0.22], g)
		}
	}
}

/** A small dome and minaret on every building mapped as a mosque, so mosques read from far off. */
export function mosque(b, x, y, g, h, size) {
	const r = Math.min(Math.max(size * 0.22, 1.6), 5)
	b.lathe(x, y, g, [[r * 0.9, h], [r * 0.9, h + r * 0.35]], [0.96, 0.95, 0.93], 12)
	const prof = []
	for (let i = 0; i <= 6; i++) {
		const a = (i / 6) * (Math.PI / 2)
		prof.push([Math.max(0.01, r * Math.cos(a) * (1 + 0.12 * Math.sin(a * 2))), h + r * 0.35 + r * 1.15 * Math.sin(a)])
	}
	b.lathe(x, y, g, prof, [0.88, 0.69, 0.33], 12)
	const mx = x + size * 0.45
	const my = y - size * 0.3
	b.lathe(mx, my, g, [[r * 0.28, 0], [r * 0.28, h + r * 3.2], [r * 0.4, h + r * 3.25], [r * 0.4, h + r * 3.5], [r * 0.2, h + r * 3.5], [0.01, h + r * 4.4]], [0.97, 0.96, 0.94], 8)
}

/* ---- trees and people: sprites standing on the ground, in one atlas ---- */

const VT = /* glsl */ `
attribute vec4 iA; // x, y, ground z, height
attribute float iK;
uniform float uEz, uBz, uBoost, uAz; uniform vec2 uOrg; uniform float uPx;
varying vec2 vUv; varying float vA;
void main() {
	float h = iA.w * uBoost; float k = iK;
	vec2 cell = vec2(mod(k, 8.), floor(k / 8.));
	vUv = (vec2(cell.x + position.x + .5, 3. - cell.y + position.y)) / vec2(8., 4.);
	vec4 base = modelViewMatrix * vec4(iA.xy - uOrg, iA.z * uEz, 1.);
	base.xy += vec2(position.x * h * 1.2, position.y * h * uBz * .82);
	base.z += .5;
	gl_Position = projectionMatrix * base;
}`
const FT = /* glsl */ `
precision highp float; uniform sampler2D uAtlas; uniform float uThin; varying vec2 vUv;
${DITHER}
void main() { vec4 c = texture2D(uAtlas, vUv); if (c.a < .45 || dither() > uThin) discard; gl_FragColor = vec4(c.rgb / c.a, 1.); }`

/** 32 cells, 8 x 4: street trees, rain trees, palms, mangroves (6 of each), then 8 people. */
export function atlas() {
	const SH = 192
	const W = SH * 1.2
	const cv = document.createElement('canvas')
	cv.width = W * 8
	cv.height = SH * 4
	const G = cv.getContext('2d')
	const tints = ['#5f6b45', '#7d8867', '#98a288']
	for (let kind = 0; kind < 4; kind++)
		for (let v = 0; v < 6; v++) {
			const idx = kind * 6 + v
			const ox = (idx % 8) * W
			const oy = Math.floor(idx / 8) * SH
			const r = rnd(91 + kind * 977 + v * 131)
			const g = G
			g.save()
			g.translate(ox, oy)
			g.beginPath()
			g.rect(0, 0, W, SH)
			g.clip()
			const cx = W / 2
			g.fillStyle = g.strokeStyle = tints[v % 3]
			g.lineCap = 'round'
			const line = (a, b, x, y, w) => {
				g.lineWidth = w
				g.beginPath()
				g.moveTo(a, b)
				g.quadraticCurveTo(a + (x - a) * 0.25, b + (y - b) * 0.6, x, y)
				g.stroke()
			}
			const leaf = (x, y, s) => {
				g.beginPath()
				for (let i = 0; i < 7; i++) {
					const a = (i / 7) * 6.283 + r()
					const q = s * (0.55 + r() * 0.6)
					g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.8)
				}
				g.fill()
			}
			if (kind === 0) {
				line(cx, SH, cx, SH * 0.4, 5)
				for (let i = 0; i < 6; i++) line(cx, SH * (0.62 - i * 0.02), cx + (i - 2.5) * SH * 0.13, SH * 0.36, 2.6)
				for (let i = 0; i < 120; i++) {
					const a = r() * 3.1416
					const q = Math.sqrt(r())
					leaf(cx - Math.cos(a) * q * SH * 0.42, SH * 0.5 - Math.sin(a) * q * SH * 0.42 - SH * 0.02, SH * (0.02 + r() * 0.032))
				}
			}
			if (kind === 1) {
				line(cx, SH, cx + 4, SH * 0.5, 10)
				for (let i = 0; i < 5; i++) line(cx + 1, SH * 0.72, cx + (i - 2) * SH * 0.2, SH * 0.4, 5.5)
				for (let i = 0; i < 9; i++) {
					const bx = cx + (r() - 0.5) * SH * 0.8
					const by = SH * (0.2 + r() * 0.22)
					for (let j = 0; j < 16; j++) leaf(bx + (r() - 0.5) * SH * 0.28, by + (r() - 0.5) * SH * 0.2, SH * (0.03 + r() * 0.045))
				}
			}
			if (kind === 2) {
				const hx = cx + (r() - 0.5) * SH * 0.16
				const hy = SH * 0.3
				line(cx, SH, hx, hy, 4.5)
				for (let i = 0; i < 11; i++) {
					const a = -Math.PI * (i / 10) * 1.16 + 0.25
					const q = SH * (0.25 + r() * 0.07)
					const ex = hx + Math.cos(a) * q
					const ey = hy + Math.sin(a) * q * 0.7 + SH * 0.1
					const mx = hx + Math.cos(a) * q * 0.6
					const my = hy + Math.sin(a) * q - SH * 0.02
					g.beginPath()
					g.moveTo(hx, hy)
					g.quadraticCurveTo(mx, my - 5, ex, ey)
					g.quadraticCurveTo(mx, my + 9, hx, hy + 2)
					g.fill()
				}
			}
			if (kind === 3) {
				for (let i = 0; i < 7; i++) line(cx, SH * 0.72, cx + (i - 3) * SH * 0.07, SH, 2.6)
				for (let i = 0; i < 100; i++) {
					const a = r() * 6.283
					const q = Math.sqrt(r())
					leaf(cx + Math.cos(a) * q * SH * 0.36, SH * 0.55 + Math.sin(a) * q * SH * 0.24, SH * (0.03 + r() * 0.03))
				}
			}
			g.restore()
		}
	for (let k = 0; k < 8; k++) {
		const ox = (k % 8) * W
		const oy = 3 * SH
		const g = G
		const u = SH / 10.5
		const x = ox + W / 2
		const y = oy + SH
		g.fillStyle = '#e84c3d'
		g.beginPath()
		g.arc(x, y - 9 * u, 1.05 * u, 0, 7)
		g.fill()
		const q = k % 4
		g.beginPath()
		g.moveTo(x - 1.5 * u, y - 7.6 * u)
		g.lineTo(x + 1.5 * u, y - 7.6 * u)
		g.lineTo(x + (q === 1 ? 2.4 : 1.4) * u, y - 4.2 * u)
		g.lineTo(x + (q === 2 ? 1.9 : 1) * u, y)
		g.lineTo(x + 0.25 * u, y)
		g.lineTo(x, y - 3 * u)
		g.lineTo(x - 0.4 * u, y)
		g.lineTo(x - (q === 3 ? 2 : 1.2) * u, y)
		g.lineTo(x - 1.4 * u, y - 4.2 * u)
		g.closePath()
		g.fill()
	}
	const t = new THREE.CanvasTexture(cv)
	t.premultiplyAlpha = false
	t.generateMipmaps = true
	t.minFilter = THREE.LinearMipmapLinearFilter
	return t
}

export function spriteMaterial(shared, tex) {
	return new THREE.ShaderMaterial({ vertexShader: VT, fragmentShader: FT, uniforms: { ...shared, uAtlas: { value: tex }, uBoost: { value: 1 }, uOrg: { value: new THREE.Vector2() } } })
}

let QUAD = null
/** Trees from the land cover (one to a tree-covered cell, nudged off the grid), and people on open public ground. */
export function sprites(t, mat, free, people) {
	QUAD ??= (() => {
		const g = new THREE.InstancedBufferGeometry()
		g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3))
		return g
	})()
	const c = t.cover
	const n = 260
	const px = t.S / 256
	const A = []
	const K = []
	let seed = (t.x * 7 + t.y * 13) | 0
	const r = () => ((seed = (Math.imul(seed, 1103515245) + 12345) | 0) >>> 0) / 4294967296
	for (let y = 2; y < n - 2; y++)
		for (let x = 2; x < n - 2; x++) {
			const v = c[y * n + x]
			const cl = v & 15
			if (cl !== 1 && cl !== 8) continue
			const reps = cl === 8 ? 1 : 1 + (r() < 0.35 ? 1 : 0)
			for (let q = 0; q < reps; q++) {
				const lx = (x - 2 + r()) * px
				const ly = (y - 2 + r()) * px
				if (!free(lx, ly)) continue
				const tall = (v >> 4) * 2.5
				const h = tall > 0 ? tall : 7 + r() * 9
				A.push(t.x + lx, t.y + ly, t.elev(lx, ly), Math.max(5.5, h) * 1.25)
				K.push(cl === 8 ? 18 + ((r() * 6) | 0) : h > 12 && r() < 0.5 ? 6 + ((r() * 6) | 0) : r() < 0.3 ? 12 + ((r() * 6) | 0) : (r() * 6) | 0)
			}
		}
	for (const [x, y] of people) {
		A.push(t.x + x, t.y + y, t.elev(x, y), 1.75)
		K.push(24 + ((r() * 8) | 0))
	}
	if (!K.length) return null
	// shuffled, so drawing only the first part thins the forest evenly when zoomed out
	const m = K.length
	for (let i = m - 1; i > 0; i--) {
		const j = (r() * (i + 1)) | 0
		for (let q = 0; q < 4; q++) [A[4 * i + q], A[4 * j + q]] = [A[4 * j + q], A[4 * i + q]]
		;[K[i], K[j]] = [K[j], K[i]]
	}
	const g = new THREE.InstancedBufferGeometry()
	g.setAttribute('position', QUAD.getAttribute('position'))
	g.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(A), 4))
	g.setAttribute('iK', new THREE.InstancedBufferAttribute(new Float32Array(K), 1))
	g.instanceCount = m
	const mesh = new THREE.Mesh(g, mat)
	mesh.frustumCulled = false
	mesh.userData.n = m
	return mesh
}

/** Where people stand: scattered over parks, campuses and courts, off the paths of buildings. */
export function crowd(t, blocked) {
	const out = []
	let seed = (t.x * 3 + t.y * 5) | 0
	const r = () => ((seed = (Math.imul(seed, 1103515245) + 12345) | 0) >>> 0) / 4294967296
	for (const name of ['park', 'campus', 'court']) {
		for (const f of shapes(t, name)) {
			const [x0, y0, x1, y1] = f.box
			const area = (x1 - x0) * (y1 - y0)
			const want = Math.min(30, 2 + area / 900)
			for (let k = 0, got = 0; k < want * 6 && got < want; k++) {
				const x = x0 + r() * (x1 - x0)
				const y = y0 + r() * (y1 - y0)
				if (!inside(f, x, y) || blocked(x, y)) continue
				out.push([x, y])
				got++
			}
		}
	}
	return out
}

function inside(f, x, y) {
	let c = false
	for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) {
		const yi = f[i + 1]
		const yj = f[j + 1]
		if (yi > y !== yj > y && x < ((f[j] - f[i]) * (y - yi)) / (yj - yi) + f[i]) c = !c
	}
	return c
}
