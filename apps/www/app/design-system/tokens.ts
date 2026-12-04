import fs from 'node:fs'
import path from 'node:path'

/* ============================================================
   The design system's values, read from the stylesheets every
   site imports, so the page shows what the sites run on and not a
   copy of it. Read once, when the page is built. A token or class
   named on the page and gone from the stylesheets stops the build.
   ============================================================ */

type Declarations = Record<string, string>

/** Every rule outside an at-rule, its selectors split, in source order: later files win, as they do in the browser. */
function rules(css: string) {
	const text = css.replace(/\/\*[\s\S]*?\*\//g, '')
	const out: { selectors: string[]; body: Declarations }[] = []
	for (let at = 0, open = text.indexOf('{'); open >= 0; open = text.indexOf('{', at)) {
		let depth = 1
		let end = open + 1
		for (; depth && end < text.length; end++) depth += text[end] === '{' ? 1 : text[end] === '}' ? -1 : 0
		// An @import has no block of its own, so it sits in front of the next rule's selector.
		const selector = text.slice(at, open).split(';').at(-1)!.trim()
		if (!selector.startsWith('@')) {
			const body: Declarations = {}
			for (const line of text.slice(open + 1, end - 1).split(';')) {
				const colon = line.indexOf(':')
				if (colon > 0) body[line.slice(0, colon).trim()] = line.slice(colon + 1).replace(/\s+/g, ' ').trim()
			}
			out.push({ selectors: selector.split(',').map((s) => s.trim()), body })
		}
		at = end
	}
	return out
}

const PACKAGES = path.join(process.cwd(), '../../packages')
const ALL = ['ui/src/styles.css', 'editorial/src/styles.css'].flatMap((file) => rules(fs.readFileSync(path.join(PACKAGES, file), 'utf8')))

/** What the selectors set together on one element: the later rule in the stylesheet wins, whatever order they are named in. */
const declared = (...selectors: string[]): Declarations => Object.assign({}, ...ALL.filter((r) => r.selectors.some((s) => selectors.includes(s))).map((r) => r.body))

const LIGHT = declared(':root')
const DARK = { ...LIGHT, ...declared(':root[data-theme="dark"]') }

/** A token's value in each theme. */
export function token(name: string) {
	const light = LIGHT[`--${name}`]
	if (!light) throw new Error(`Design system: --${name} is not in the shared stylesheets`)
	return { name, light, dark: DARK[`--${name}`]! }
}

/** What one class, or several on one element, set outside any breakpoint. */
export function rule(classNames: string) {
	const selectors = classNames.split(' ').map((c) => `.${c}`)
	for (const s of selectors) if (!ALL.some((r) => r.selectors.includes(s))) throw new Error(`Design system: ${s} is not in the shared stylesheets`)
	return declared(...selectors)
}

const luminance = (hex: string) => {
	const [r, g, b] = [1, 3, 5].map((i) => {
		const c = parseInt(hex.slice(i, i + 2), 16) / 255
		return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
	}) as [number, number, number]
	return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast of two six-digit colors, or null where one is see-through. */
export function contrast(a: string, b: string) {
	if (![a, b].every((c) => /^#[0-9a-f]{6}$/i.test(c))) return null
	const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
	return (hi + 0.05) / (lo + 0.05)
}
