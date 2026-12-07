/* The ground: terrain that really rises, coloured by land cover in the shader, with the roads, water, parks and
   borders of each piece painted onto a canvas at that piece's own sharpness and laid over it. */
import * as THREE from 'three'
import { shapes } from './data.js'

export const INK = '#15171a'
export const PAPER = [0.976, 0.976, 0.965]
const SEA = '#d3e6e7'
const PX = 512

/** A 4x4 ordered dither in [0,1): the screen-door pattern that dissolves one detail level into the next
 * (each pixel from exactly one of the two, so there is no see-through shimmer and no depth fight). */
export const DITHER = /* glsl */ `
float b2(vec2 a) { a = floor(a); return fract(dot(a, vec2(.5, a.y * .75))); }
float dither() { vec2 a = gl_FragCoord.xy; return b2(.5 * a) * .25 + b2(a) + 1. / 32.; }
`

const rnd = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647

/* ---- what every ground piece shares ---- */

const grain = () => {
	const r = rnd(77)
	const d = new Uint8Array(256 * 256 * 4)
	for (let i = 0; i < 65536; i++) {
		const a = r()
		d[4 * i] = a < 0.5 ? (0.5 - a) * 255 : 0
		d[4 * i + 1] = a >= 0.5 ? (a - 0.5) * 255 : 0
		d[4 * i + 3] = 255
	}
	const t = new THREE.DataTexture(d, 256, 256)
	t.wrapS = t.wrapT = THREE.RepeatWrapping
	t.magFilter = THREE.LinearFilter
	t.minFilter = THREE.LinearMipmapLinearFilter
	t.generateMipmaps = true
	t.needsUpdate = true
	return t
}

const VERT = /* glsl */ `
attribute vec3 data; // gradient x, gradient y, skirt
uniform float uEz, uSize, uTile; uniform vec2 uOff;
varying vec2 vUv, vCov, vLoc; varying float vH; varying vec2 vG;
void main() {
	vUv = position.xy / uSize; vLoc = position.xy; vCov = ((position.xy + uOff) / uTile * 256. + 2.) / 260.; vH = position.z; vG = data.xy;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy, position.z * uEz - data.z, 1.);
}`

const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uPaint, uW0, uW1, uGrain; uniform float uScale, uRelief, uIv, uIvMix, uGrainF, uGrainM, uPaper, uPr; uniform vec4 uFade; uniform vec2 uWorld; uniform float uMix, uSide; uniform vec4 uQuad;
varying vec2 vUv, vCov, vLoc; varying float vH; varying vec2 vG;
${DITHER}
float line(float iv) { float q = vH / iv, f = fwidth(q); float d = abs(fract(q - .5) - .5) / max(f, 1e-5); return (1. - smoothstep(.35 * uPr, .35 * uPr + 1., d)) * (1. - smoothstep(.12, .4, f)) * step(iv * .4, vH); }
void main() {
	vec2 hq = step(.5, vUv); // which quarter: finer pieces may be filling the others
	if (dot(uQuad, vec4((1. - hq.x) * (1. - hq.y), hq.x * (1. - hq.y), (1. - hq.x) * hq.y, hq.x * hq.y)) < .5) discard;
	if (uSide > .5 ? dither() > uMix : dither() <= uMix) discard; // coming in: show a growing share; going out: the rest
	vec4 a = texture2D(uW0, vCov), b = texture2D(uW1, vCov); // tree grass crop built | bare water wetland mangrove
	float m = max(max(max(a.x, a.y), max(a.z, a.w)), max(max(b.x, b.y), max(b.z, b.w)));
	float e = clamp(fwidth(a.x) * 2. + fwidth(a.z) * 2., .04, .35);
	a = max(a - m + e, 0.); b = max(b - m + e, 0.); float s = a.x + a.y + a.z + a.w + b.x + b.y + b.z + b.w + 1e-5; a /= s; b /= s;
	vec3 c = a.x * vec3(.812, .847, .675) + a.y * vec3(.902, .922, .812) + a.z * vec3(.937, .941, .878) + a.w * vec3(.953, .953, .937) + b.x * vec3(.945, .937, .905) + b.y * vec3(.827, .902, .906) + b.z * vec3(.851, .886, .796) + b.w * vec3(.753, .804, .635);
	float green = a.x + a.y * .55 + a.z * .35 + b.z * .5 + b.w;
	// stepped bands, a touch deeper with every hundred metres, like the layers of a site model
	float band = floor(vH / 100.) + smoothstep(.0, .08, fract(vH / 100.)); c = mix(c, vec3(.68, .73, .53), clamp(band * .018, 0., .3) * (1. - b.y));
	vec2 g1 = mix(texture2D(uGrain, vLoc * uGrainF / 256.).xy, texture2D(uGrain, vLoc * uGrainF / 128.).xy, uGrainM);
	c = mix(c, vec3(.33, .39, .16), g1.x * .42 * green); c = mix(c, vec3(1., 1., .9), g1.y * .42 * green);
	// light from the upper left
	vec3 n = normalize(vec3(-vG * uRelief, 1.)); float l = dot(n, normalize(vec3(-.55, .5, .95))) / .78; // .78 = flat ground
	float hill = clamp(l, .2, 1.4); vec3 tint = hill < 1. ? mix(vec3(.66, .70, .62), vec3(1.), smoothstep(.15, 1., hill)) : vec3(1. + (hill - 1.) * .16);
	c *= tint;
	vec4 p = texture2D(uPaint, vUv); c = c * (1. - p.a) + p.rgb * mix(vec3(1.), tint, .45);
	// contours over the paint, so a park or a capitol's grounds on a hill still show the hill; half as strong on what is painted
	float cl = mix(line(uIv), line(uIv * .5), uIvMix); cl = max(cl, line(uIv * 5.) * .9);
	c = mix(c, vec3(.39, .44, .28), cl * .5 * (1. - b.y) * (1. - p.a * .5));
	vec2 w = uWorld + vLoc; float f = min(min(w.x - uFade.x, uFade.z - w.x), min(w.y - uFade.y, uFade.w - w.y)); c = mix(vec3(.976, .976, .965), c, smoothstep(0., 60000., f));
	gl_FragColor = vec4(c, 1.);
}`

/** Land cover as eight soft weights, so edges between covers come out as smooth shapes rather than pixels. */
function weights(t) {
	if (t.weights) return t.weights
	const n = 260
	const w0 = new Uint8Array(n * n * 4)
	const w1 = new Uint8Array(n * n * 4)
	const K = [1, 2, 1, 2, 4, 2, 1, 2, 1]
	const at = [1, 0, 1, 2, 3, 4, 5, 6, 7] // a cell with no reading (open sea) is water
	const c = t.cover
	for (let y = 0; y < n; y++)
		for (let x = 0; x < n; x++) {
			const p = (y * n + x) * 4
			for (let k = 0, dy = -1; dy <= 1; dy++)
				for (let dx = -1; dx <= 1; dx++, k++) {
					const v = c[Math.min(n - 1, Math.max(0, y + dy)) * n + Math.min(n - 1, Math.max(0, x + dx))] & 15
					const s = v === 0 ? 5 : at[v]
					if (s < 4) w0[p + s] += K[k] * 15
					else w1[p + s - 4] += K[k] * 15
				}
		}
	t.weights = [w0, w1].map((d) => {
		const x = new THREE.DataTexture(d, n, n)
		x.magFilter = THREE.LinearFilter
		x.minFilter = THREE.LinearMipmapLinearFilter
		x.generateMipmaps = true
		x.needsUpdate = true
		return x
	})
	return t.weights
}

/* ---- painting ---- */

const blobs = new Map()

/** Paints roads, water, parks, borders and names for the square at (ox, oy), `size` metres wide, of tile `t`. */
export function paint(g, t, ox, oy, size, px = PX) {
	const s = px / size // pixels per metre
	const L = Math.log2(size / 4096)
	const box = [ox - 40 / s, oy - 40 / s, ox + size + 40 / s, oy + size + 40 / s]
	const sees = (f) => f.box[0] <= box[2] && f.box[2] >= box[0] && f.box[1] <= box[3] && f.box[3] >= box[1]
	const X = (x) => (x - ox) * s
	const Y = (y) => px - (y - oy) * s
	const trace = (name, close) => {
		g.beginPath()
		let any = false
		for (const f of shapes(t, name)) {
			if (!sees(f)) continue
			any = true
			g.moveTo(X(f[0]), Y(f[1]))
			for (let i = 2; i < f.length; i += 2) g.lineTo(X(f[i]), Y(f[i + 1]))
			if (close) g.closePath()
		}
		return any
	}
	const fill = (name, c) => {
		if (!trace(name, 1)) return false
		g.fillStyle = c
		g.fill('evenodd')
		return true
	}
	const line = (name, c, m, min) => {
		if (!trace(name)) return
		g.strokeStyle = c
		g.lineWidth = Math.max(m * s, min)
		g.stroke()
	}
	g.clearRect(0, 0, px, px)
	g.lineJoin = g.lineCap = 'round'
	const near = size <= 1024

	if (t.k === 0) {
		fill('campus', '#eceae2')
		if (fill('park', '#bfce91') && s > 0.4) {
			g.strokeStyle = INK
			g.lineWidth = 1.3
			g.setLineDash([7, 5])
			g.stroke()
			g.setLineDash([])
		}
		fill('fair', '#cbd8a3')
		if (fill('court', '#eba35c') && s > 0.5) {
			g.strokeStyle = '#fff'
			g.lineWidth = 0.5 * s
			g.stroke()
		}
		if (fill('runway', '#dcdcdc')) {
			g.strokeStyle = '#a9adb5'
			g.lineWidth = 1
			g.stroke()
		}
	}
	line('stream', SEA, 5, L > 0.5 ? 0.6 : 1)
	line('river', SEA, 14, L > 3 ? 1.1 : 1.8)
	for (const k of ['sea', 'lake']) {
		if (!trace(k, 1)) continue
		g.fillStyle = SEA
		g.fill('evenodd')
		// a pale rim inside the shore
		g.save()
		g.clip('evenodd')
		for (const [w, o] of near ? [[26 * s, 0.22], [11 * s, 0.25]] : [[11, 0.22], [5, 0.28]]) {
			g.strokeStyle = `rgba(255,255,255,${o})`
			g.lineWidth = w
			g.stroke()
		}
		g.restore()
		trace(k, 1)
		g.strokeStyle = '#a9c8ca'
		g.lineWidth = 1.1
		g.stroke()
	}
	if (t.k === 0) fill('pier', '#f1f1ee')

	// streets
	if (t.k === 0) {
		if (L <= -1) line('lane', '#e9e9e7', 4, 0.6)
		line('minor', L <= -1 ? '#e6e6e4' : '#dededb', 6.5, 0.8)
		if (near) {
			g.setLineDash([4, 4])
			line('path', '#b9b9b2', 1.2, 0.9)
			g.setLineDash([])
		}
	}
	const main = [
		['third', 9, 1.2],
		['second', 12, L > 1 ? 0.9 : 1.8],
		['main', 15, L > 3 ? 1.1 : 2.3],
	]
	const w = L > 3 ? 0.7 : 1
	for (const [k, m, min] of main) line(k, L > 1.5 ? '#b5b8be' : '#c6c8cc', m + 1.8, min + 1.3 * w)
	for (const [k, m, min] of main) line(k, '#ffffff', m, min)
	if (near) {
		g.setLineDash([6 * s, 9 * s])
		line('main', '#c9cacc', 0.5, 0.6)
		line('second', '#c9cacc', 0.4, 0.5)
		g.setLineDash([])
	}

	// houses as small marks, until the solid ones take over
	if (t.k === 0 && L >= -0.5 && t.a.bx) {
		let d = blobs.get(t.key)
		if (!d) {
			d = new Path2D()
			const { bx, by, bl, bw, ba } = t.a
			for (let i = 0; i < bx.length; i++) {
				const a = (ba[i] / 256) * Math.PI
				const c = Math.cos(a)
				const q = Math.sin(a)
				const l = Math.max(bl[i] / 20, 3.4)
				const b = Math.max(bw[i] / 20, 3)
				const x = bx[i] / 16
				const y = by[i] / 16
				d.moveTo(x + l * c - b * q, y + l * q + b * c)
				d.lineTo(x - l * c - b * q, y - l * q + b * c)
				d.lineTo(x - l * c + b * q, y - l * q - b * c)
				d.lineTo(x + l * c + b * q, y + l * q - b * c)
				d.closePath()
			}
			if (blobs.size > 60) blobs.delete(blobs.keys().next().value)
			blobs.set(t.key, d)
		}
		g.save()
		g.setTransform(s, 0, 0, -s, -ox * s, px + oy * s)
		g.fillStyle = '#b3b6bc'
		g.fill(d)
		g.restore()
	}

	// the neighbours step back
	fill('out', 'rgba(249,249,246,.66)')

	// borders
	if (t.k === 0 && L <= 0) {
		g.setLineDash([2, 5])
		line('brgy', 'rgba(21,23,26,.42)', 0, 1)
	}
	if (t.k < 5) {
		g.setLineDash(L > 2 ? [3, 3] : [8, 5])
		line('muni', L > 2 ? 'rgba(21,23,26,.42)' : 'rgba(21,23,26,.75)', 0, L > 2 ? 0.8 : 1.4)
	}
	g.setLineDash([])
	line('prov', 'rgba(255,255,255,.75)', 0, L > 3 ? 2.8 : 4.4)
	g.setLineDash(L > 3 ? [5, 3] : [11, 6])
	line('prov', INK, 0, L > 3 ? 1.1 : 2)
	g.setLineDash([])

	// names along the streets and rivers, lying on the ground
	if (t.k === 0 && L <= -1)
		for (const [n, x, y, a, rank] of t.names) {
			if (rank === 3 && L > -2.5) continue
			if (rank === 2 && L > -1.5) continue
			const cx = X(x)
			const cy = Y(y)
			if (cx < -220 || cy < -220 || cx > px + 220 || cy > px + 220) continue
			g.save()
			g.translate(cx, cy)
			g.rotate(-a)
			g.font = `${rank === 0 ? 'italic 500 17px' : rank === 1 ? '600 14px' : '500 12.5px'} "DM Sans", system-ui, sans-serif`
			g.textAlign = 'center'
			g.textBaseline = 'middle'
			g.lineWidth = 3.5
			g.strokeStyle = rank === 0 ? 'rgba(211,230,231,.9)' : 'rgba(255,255,255,.95)'
			g.strokeText(n, 0, 0)
			g.fillStyle = rank === 0 ? '#4c7f85' : '#4d525a'
			g.fillText(n, 0, 0)
			g.restore()
		}
}

/* ---- one piece of ground ---- */

export class Ground {
	constructor(gl, fade) {
		this.gl = gl
		this.shared = {
			uGrain: { value: grain() },
			uEz: { value: 1 },
			uScale: { value: 1 },
			uRelief: { value: 1 },
			uIv: { value: 100 },
			uIvMix: { value: 0 },
			uGrainF: { value: 1 },
			uGrainM: { value: 0 },
			uPr: { value: 1 },
			uFade: { value: new THREE.Vector4(...fade) },
		}
		this.index = new Map()
		/** Something of the page's own painted over every piece: overlay(g, x, y, size, px), the piece's south-west corner in world metres. */
		this.overlay = null
		this.aniso = Math.min(4, gl.capabilities.getMaxAnisotropy())
	}

	indices(n) {
		if (this.index.has(n)) return this.index.get(n)
		const ix = []
		const N = n + 3 // one ring of skirt all round
		for (let r = 0; r < N - 1; r++) for (let c = 0; c < N - 1; c++) ix.push(r * N + c, r * N + c + 1, (r + 1) * N + c, r * N + c + 1, (r + 1) * N + c + 1, (r + 1) * N + c)
		const b = new THREE.BufferAttribute(new Uint16Array(ix), 1)
		this.index.set(n, b)
		return b
	}

	make(t, L, i, j) {
		const size = 4096 * 2 ** L
		const ox = i * size - t.x
		const oy = j * size - t.y
		const n = Math.max(2, Math.min(128, Math.round(size / t.g)))
		const N = n + 3
		const pos = new Float32Array(N * N * 3)
		const dat = new Float32Array(N * N * 3)
		const st = size / n
		const e = Math.max(t.g, st)
		let zmax = 0
		for (let r = 0, p = 0; r < N; r++)
			for (let c = 0; c < N; c++, p += 3) {
				const cc = Math.min(Math.max(c - 1, 0), n)
				const rr = Math.min(Math.max(r - 1, 0), n)
				const x = cc * st
				const y = rr * st
				const z = t.elev(ox + x, oy + y)
				if (z > zmax) zmax = z
				pos[p] = x
				pos[p + 1] = y
				pos[p + 2] = z
				const x0 = Math.max(0, ox + x - e)
				const x1 = Math.min(t.S, ox + x + e)
				const y0 = Math.max(0, oy + y - e)
				const y1 = Math.min(t.S, oy + y + e)
				dat[p] = (t.elev(x1, oy + y) - t.elev(x0, oy + y)) / (x1 - x0)
				dat[p + 1] = (t.elev(ox + x, y1) - t.elev(ox + x, y0)) / (y1 - y0)
				dat[p + 2] = c === 0 || r === 0 || c === N - 1 || r === N - 1 ? size * 0.03 : 0
			}
		const geo = new THREE.BufferGeometry()
		geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
		geo.setAttribute('data', new THREE.BufferAttribute(dat, 3))
		geo.setIndex(this.indices(n))

		const cv = document.createElement('canvas')
		cv.width = cv.height = PX
		const g = cv.getContext('2d')
		paint(g, t, ox, oy, size)
		this.overlay?.(g, i * size, j * size, size, PX)
		const tex = new THREE.CanvasTexture(cv)
		tex.premultiplyAlpha = true
		tex.anisotropy = this.aniso
		const [w0, w1] = weights(t)
		const mat = new THREE.ShaderMaterial({
			vertexShader: VERT,
			fragmentShader: FRAG,
			uniforms: {
				...this.shared,
				uPaint: { value: tex },
				uW0: { value: w0 },
				uW1: { value: w1 },
				uSize: { value: size },
				uTile: { value: t.S },
				uOff: { value: new THREE.Vector2(ox, oy) },
				uWorld: { value: new THREE.Vector2(i * size, j * size) },
				uMix: { value: 1 },
				uQuad: { value: new THREE.Vector4(1, 1, 1, 1) },
				uSide: { value: 1 },
			},
		})
		const mesh = new THREE.Mesh(geo, mat)
		mesh.frustumCulled = false
		tex.onUpdate = () => {
			cv.width = cv.height = 1 // the picture is on the card now; let the canvas go
			tex.onUpdate = null
		}
		return {
			mesh,
			zmax,
			x: i * size,
			y: j * size,
			size,
			dispose() {
				geo.dispose()
				mat.dispose()
				tex.dispose()
			},
		}
	}
}
