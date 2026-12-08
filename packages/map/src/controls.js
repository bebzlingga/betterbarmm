/* Hands on the map: drag to move, wheel or pinch to zoom, right-drag, Shift-drag or two fingers to turn, double-click to
   zoom in (unless `dblZoom` is false), arrows to move and Q/E to turn. `get` returns the scene (or null while it is not up). A press that does not
   move is a tap, handed to `onTap` with its screen point; the pointer over the map is handed to `onHover`.
   Returns the cleanup. */
export function controls(cv, get, { onTap, onHover, dblZoom = true } = {}) {
	const pts = new Map()
	let grab = null
	let spin = null
	let two = null
	let press = null
	const at = (e) => {
		const r = cv.getBoundingClientRect()
		return { x: e.clientX - r.left, y: e.clientY - r.top }
	}
	const down = (e) => {
		const m = get()
		if (!m) return
		cv.setPointerCapture(e.pointerId)
		const p = at(e)
		pts.set(e.pointerId, p)
		press = pts.size === 1 && e.button === 0 && !e.shiftKey ? p : null
		m.anim = null // a hand on the map stops a flight where it is (flying to view.x/y would lift the camera onto the ground's height and jump on hills)
		if (e.button === 2 || e.shiftKey) spin = { a: m.view.az, x: p.x }
		else if (pts.size === 1) grab = m.pick(p.x, p.y)
		if (pts.size === 2) {
			const [a, b] = [...pts.values()]
			grab = null
			two = { d: Math.hypot(b.x - a.x, b.y - a.y), a: Math.atan2(b.y - a.y, b.x - a.x), s: m.view.s, az: m.view.az, c: m.pick((a.x + b.x) / 2, (a.y + b.y) / 2) }
		}
	}
	const move = (e) => {
		const m = get()
		const p = at(e)
		if (!pts.has(e.pointerId)) {
			if (m && e.pointerType === 'mouse') onHover?.(p.x, p.y)
			return
		}
		if (!m) return
		// a mouse moving with no button held has let go somewhere the release never reached: end the drag, don't follow it
		if (e.pointerType === 'mouse' && !e.buttons) return up(e)
		pts.set(e.pointerId, p)
		if (press && Math.hypot(p.x - press.x, p.y - press.y) > 5) press = null
		if (spin) m.rotate(-(p.x - spin.x) * 0.006 - (m.view.az - spin.a))
		else if (two && pts.size === 2) {
			const [a, b] = [...pts.values()]
			const d = Math.hypot(b.x - a.x, b.y - a.y)
			const ang = Math.atan2(b.y - a.y, b.x - a.x)
			m.place(two.c[0], two.c[1], two.c[2], (a.x + b.x) / 2, (a.y + b.y) / 2, Math.min(4.5, Math.max(0.0011, (two.s * d) / two.d)), two.az - (ang - two.a))
		} else if (grab) m.place(grab[0], grab[1], grab[2], p.x, p.y, m.view.s)
	}
	const up = (e) => {
		pts.delete(e.pointerId)
		if (press && !pts.size && e.type === 'pointerup') onTap?.(press.x, press.y)
		press = null
		if (pts.size < 2) two = null
		if (!pts.size) {
			grab = null
			spin = null
		} else if (pts.size === 1 && get()) {
			const p = [...pts.values()][0]
			grab = get().pick(p.x, p.y)
		}
	}
	const wheel = (e) => {
		e.preventDefault()
		const m = get()
		if (!m) return
		const p = at(e)
		const k = e.deltaMode === 1 ? 0.05 : 0.0022
		m.zoomAt(p.x, p.y, Math.exp(-e.deltaY * k * (e.ctrlKey ? 3 : 1)))
	}
	const dbl = (e) => {
		const m = get()
		if (!m || !dblZoom) return
		const p = at(e)
		const [x, y] = m.pick(p.x, p.y)
		m.fly(x, y, Math.min(4.5, m.view.s * (e.shiftKey ? 0.4 : 2.5)), m.view.az, 500)
	}
	const key = (e) => {
		const m = get()
		if (!m || e.target.closest('input')) return
		const step = 140
		const mv = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
		if (mv[e.key]) {
			e.preventDefault()
			const [x, y, h] = m.pick(m.w / 2 + mv[e.key][0], m.h / 2 + mv[e.key][1])
			m.place(x, y, h, m.w / 2, m.h / 2, m.view.s)
		} else if (e.key === '+' || e.key === '=') m.zoomAt(m.w / 2, m.h / 2, 1.6)
		else if (e.key === '-') m.zoomAt(m.w / 2, m.h / 2, 1 / 1.6)
		else if (e.key === 'q') m.rotate(0.15)
		else if (e.key === 'e') m.rotate(-0.15)
	}
	const menu = (e) => e.preventDefault()
	const on = [
		['pointerdown', down],
		['pointermove', move],
		['pointerup', up],
		['pointercancel', up],
		['wheel', wheel, { passive: false }],
		['dblclick', dbl],
		['contextmenu', menu],
		['keydown', key],
	]
	for (const [t, f, o] of on) cv.addEventListener(t, f, o)
	return () => {
		for (const [t, f] of on) cv.removeEventListener(t, f)
	}
}
