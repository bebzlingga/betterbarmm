import fs from 'node:fs'
import path from 'node:path'
import { works, type Work } from './works'

/* ============================================================
   The Ministry of Public Works' own projects, from E-BARMM

   Read from datasets/public-works/mpw.json, which
   datasets/public-works/scripts/build_mpw.py builds from the
   ministry's tracker. Each project keeps what the tracker says (title,
   place, fund, year, cost, contractor, status) and gains three links:
   its town in the directory, the General Appropriations Act line that
   likely funded it (and through that line, its likely PhilGEPS
   notice, works.ts), and its contractor's page in the Procurement
   workspace when PhilGEPS has awarded it a contract under that name.
   ============================================================ */

export type MpwProject = {
	id: string
	uuid: string
	code: string | null
	title: string
	location: string | null
	office: string
	area: string | null
	areaName: string | null
	town: { slug: string; name: string } | null
	/** A Sulu town, which has left the region and the directory. */
	townName: string | null
	placed: 'location' | 'title' | 'point' | null
	year: number | null
	fund: string | null
	category: string | null
	type: string | null
	cost: number
	status: 'completed' | 'ongoing'
	contractor: string | null
	length: string | null
	photos: number
	features: string[]
	at: [number, number] | null
	kind: string
	act: Work | null
	/** Where the tracker's cost does not look like the money: entered in millions, or far off the Act's amount. */
	costNote: string | null
	/** The Procurement workspace's page for its contractor, when PhilGEPS knows the name. */
	supplier: string | null
	updated: string | null
}

const PROC = 'https://procurement.betterbarmm.com'

function root() {
	const roots = [process.cwd(), path.join(process.cwd(), '..'), path.join(process.cwd(), '../..')]
	const r = roots.find((r) => fs.existsSync(path.join(r, 'datasets/public-works')))
	if (!r) throw new Error('datasets/public-works not found')
	return r
}

/* The tracker's words for its funds and categories, in plain English. */
export const FUNDS: Record<string, string> = {
	RegularInfra: 'Regular infrastructure (the General Appropriations Act)',
	TDIF: 'Transitional Development Impact Fund',
	SDF: 'Special Development Fund',
	SF: 'Special Fund',
	'DepEd-ARMM': 'DepEd ARMM school buildings',
	'ARMM-HELPS': 'ARMM-HELPS',
	Contingency: 'Contingent fund',
	Contingent: 'Contingent fund',
	PAMANA: 'PAMANA',
	'PAMANA-DILG': 'PAMANA (DILG)',
	'PAMANA-DPWH': 'PAMANA (DPWH)',
	OPPAP: 'OPAPP',
	FMR: 'Farm-to-market roads',
	'Supplemental Fund': 'Supplemental fund',
	'Maintenance and Other Operating Expenses (MOOE)': 'Maintenance and other operating expenses',
}
export const fundLabel = (f: string | null) => (f ? (FUNDS[f] ?? f) : 'Not given')

export const CATEGORIES: Record<string, string> = {
	MajorRoadsAndBridges: 'Major roads and bridges',
	StrategicInfrastructure: 'Strategic infrastructure',
	OtherInfraForConflictAffectedAreas: 'Infrastructure for conflict-affected areas',
	WaterSupply: 'Water supply',
	EconomicDevelopment: 'Economic development',
	WaterSanitation: 'Water and sanitation',
	SchoolBuilding: 'School buildings',
	Tourism: 'Tourism',
	HealthStation: 'Health stations',
	Housing: 'Housing',
}

/* What kind of work: the tracker's mapped feature where it has one, else the words of the title (works.ts's kinds). */
export const KINDS = ['Road', 'Bridge', 'Footbridge', 'Water', 'Flood control', 'Building', 'Port', 'Lighting', 'Other'] as const
const FEATURE_KIND: Record<string, string> = { road: 'Road', bridge: 'Bridge', foot_bridge: 'Footbridge', drainage: 'Flood control', slope_shore_protection: 'Flood control', port: 'Port', water_system: 'Water' }
const TITLE_KINDS: [string, RegExp][] = [
	['Footbridge', /footbridge|foot bridge|hanging bridge/i],
	['Bridge', /\bbridge\b|box culvert/i],
	['Water', /water system|water supply|water tank|level ii|level iii|level 2|deep well|spring development|rainwater|potable/i],
	['Flood control', /flood|riverbank|river bank|riverwall|lakewall|slope protection|drainage|canal|seawall|sea wall|revetment|shore protection|dike/i],
	['Port', /\bport\b|wharf|jetty|causeway|boat landing|fishport/i],
	['Lighting', /solar|street ?light/i],
	['Road', /\broad|street|highway|concreting|pavement|asphalt|\bfmr\b|boulevard/i],
	['Building', /building|center|centre|\bhall\b|school|classroom|madrasah|masjid|mosque|market|gym|covered court|clinic|hospital|terminal|office|warehouse|facility|stage/i],
]
const kindOf = (title: string, features: string[]) => FEATURE_KIND[features.find((f) => FEATURE_KIND[f]) ?? ''] ?? TITLE_KINDS.find(([, re]) => re.test(title))?.[0] ?? 'Other'

export const STATUS = { completed: 'Completed', ongoing: 'Ongoing' } as const

const slugify = (name: string) =>
	name
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '')
		.slice(0, 80)

/* PhilGEPS's awardees, by the Procurement workspace's slug for its supplier pages. */
const supplierSlugs = (() => {
	const file = path.join(root(), 'datasets/procurement/philgeps.json')
	if (!fs.existsSync(file)) return new Map<string, string>()
	const raw = JSON.parse(fs.readFileSync(file, 'utf8')) as { awardees: string[] }
	return new Map(raw.awardees.map((a) => [slugify(a), slugify(a) || 'supplier']))
})()
/* A contractor's name as the tracker writes it, tried as written and with its abbreviations spelled out. */
const supplierFor = (name: string | null) => {
	if (!name) return null
	const tries = [name, name.replace(/\bconst\.?(?=\s|$)/gi, 'Construction').replace(/\bcorp\.?(?=\s|$)/gi, 'Corporation').replace(/\bent\.?(?=\s|$)/gi, 'Enterprises')]
	for (const t of tries) {
		const s = supplierSlugs.get(slugify(t))
		if (s) return `${PROC}/suppliers/${s}`
	}
	return null
}

const peso = (n: number) => (n >= 1e9 ? `₱${(n / 1e9).toFixed(2)} billion` : n >= 1e6 ? `₱${(n / 1e6).toFixed(1)} million` : `₱${Math.round(n).toLocaleString('en-PH')}`)

type Raw = { generatedAt: string; source: { label: string; href: string; api: string }; columns: string[]; rows: unknown[][] }

export const mpwData: Raw = JSON.parse(fs.readFileSync(path.join(root(), 'datasets/public-works/mpw.json'), 'utf8'))

export const mpw: MpwProject[] = (() => {
	const c = Object.fromEntries(mpwData.columns.map((k, i) => [k, i])) as Record<string, number>
	const byAct = new Map(works.map((w) => [w.id, w]))
	return mpwData.rows.map((r) => {
		const v = <T,>(k: string) => r[c[k]!] as T
		const title = v<string | null>('title') ?? '(no title)'
		const features = v<string[]>('features')
		const act = byAct.get(v<string>('act') ?? '') ?? null
		const cost = v<number>('cost') ?? 0
		const town = v<string | null>('town')
		let costNote: string | null = null
		if (act && (cost > act.amount * 3 || cost < act.amount / 3))
			costNote = `The tracker gives ${peso(cost)}; the Act appropriated ${peso(act.amount)} for it, so the tracker's figure is likely mis-entered.`
		else if (cost > 0 && cost < 10000) costNote = `The tracker gives ${peso(cost)}, likely ${peso(cost * 1e6)} entered in millions.`
		return {
			id: v('id'),
			uuid: v('uuid'),
			code: v('code'),
			title,
			location: v('location'),
			office: v('office'),
			area: v('area'),
			areaName: v('areaName'),
			town: town ? { slug: town, name: v<string>('townName') } : null,
			townName: v('townName'),
			placed: v('placed'),
			year: v('year'),
			fund: v('fund'),
			category: v('category'),
			type: v('type'),
			cost,
			status: v('status'),
			contractor: v('contractor'),
			length: v('length'),
			photos: v('photos'),
			features,
			at: v('at'),
			kind: kindOf(title, features),
			act,
			costNote,
			supplier: supplierFor(v('contractor')),
			updated: v('updated'),
		}
	})
})()

export const mpwById = new Map(mpw.map((p) => [p.id, p]))
export const mpwYears = [...new Set(mpw.map((p) => p.year).filter((y): y is number => y != null))].sort()
export const mpwAreas = [...new Set(mpw.map((p) => p.areaName).filter((a): a is string => Boolean(a)))].sort()
export const mpwFunds = [...new Set(mpw.map((p) => p.fund).filter((f): f is string => Boolean(f)))].sort((a, b) => mpw.filter((p) => p.fund === b).length - mpw.filter((p) => p.fund === a).length)
/** The Act line's projects that the tracker has, by Act line id. */
export const mpwByAct = new Map(mpw.filter((p) => p.act).map((p) => [p.act!.id, p]))

/** The tracker's own page for a project. */
export const ebarmmHref = (p: MpwProject) => `https://e-barmm.com/portal/projects/${p.uuid}`

const fold = (s: string) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()

export type MpwQuery = { q?: string; year?: number; area?: string; kind?: string; status?: string; fund?: string; mapped?: boolean; sort?: 'cost' | 'year' }

export function matchMpw({ q, year, area, kind, status, fund, mapped, sort = 'year' }: MpwQuery) {
	const terms = fold(q ?? '').split(/\s+/).filter(Boolean)
	return mpw
		.filter((p) => {
			if (year && p.year !== year) return false
			if (area && p.areaName !== area) return false
			if (kind && p.kind !== kind) return false
			if (status && p.status !== status) return false
			if (fund && p.fund !== fund) return false
			if (mapped && !p.at) return false
			if (terms.length) {
				const hay = fold(`${p.title} ${p.code ?? ''} ${p.location ?? ''} ${p.townName ?? ''} ${p.areaName ?? ''} ${p.contractor ?? ''}`)
				if (!terms.every((t) => hay.includes(t))) return false
			}
			return true
		})
		.sort((a, b) => (sort === 'cost' ? b.cost - a.cost : (b.year ?? 0) - (a.year ?? 0) || b.cost - a.cost))
}

export const PAGE = 40

/** A project as a row of the list: what it needs, not the whole Act line. */
const row = (p: MpwProject) => ({
	id: p.id,
	title: p.title,
	kind: p.kind,
	year: p.year,
	cost: p.cost,
	status: p.status,
	area: p.area,
	areaName: p.areaName,
	town: p.town,
	townName: p.townName,
	contractor: p.contractor,
	contractorSlug: contractorSlug(p.contractor),
	supplier: p.supplier,
	fund: p.fund,
	mapped: Boolean(p.at),
	act: p.act ? { year: p.act.year, page: p.act.sourcePage, amount: p.act.amount } : null,
})
export type MpwRow = ReturnType<typeof row>

export function searchMpw(query: MpwQuery & { page?: number }) {
	const matched = matchMpw(query)
	const page = query.page ?? 1
	return {
		count: matched.length,
		total: matched.reduce((s, p) => s + p.cost, 0),
		completed: matched.filter((p) => p.status === 'completed').length,
		page,
		pages: Math.max(1, Math.ceil(matched.length / PAGE)),
		rows: matched.slice((page - 1) * PAGE, page * PAGE).map(row),
	}
}

export const mpwQuery = (p: URLSearchParams): MpwQuery => ({
	q: p.get('q')?.slice(0, 200) ?? undefined,
	year: Number(p.get('year')) || undefined,
	area: p.get('area') ?? undefined,
	kind: p.get('kind') ?? undefined,
	status: p.get('status') ?? undefined,
	fund: p.get('fund') ?? undefined,
	mapped: p.get('mapped') === '1',
	sort: p.get('sort') === 'cost' ? 'cost' : 'year',
})

/* ---- Contractors ----
   The tracker types a contractor's name freely, so one firm comes in several spellings ("PATE-KHAY CONSTRUCTION",
   "Pate Khay Construction"): they are one contractor when their letters and digits agree, less a trailing Inc. or
   Corp. A district office's name, or N/A, means the work was done by administration, not by a contractor. */
export const contractorSlug = (name: string | null) => {
	if (!name || /^(n\/?a|none|-+|tba|by admin\w*)$/i.test(name.trim()) || /\bDEO\b|district engineering office/i.test(name)) return null
	return (
		name
			.toLowerCase()
			.replace(/\b(inc|incorporated|corp|corporation|co|ltd)\b\.?/g, '')
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-|-$/g, '') || null
	)
}

export type Contractor = {
	slug: string
	name: string
	spellings: string[]
	projects: MpwProject[]
	cost: number
	completed: number
	ongoing: number
	first: number | null
	last: number | null
	areas: string[]
	kinds: [string, number][]
	supplier: string | null
}

export const contractors: Contractor[] = (() => {
	const by = new Map<string, MpwProject[]>()
	for (const p of mpw) {
		const s = contractorSlug(p.contractor)
		if (s) by.set(s, [...(by.get(s) ?? []), p])
	}
	return [...by]
		.map(([slug, ps]) => {
			const count = (xs: string[]) => [...xs.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1])
			const spellings = count(ps.map((p) => p.contractor!))
			const years = ps.map((p) => p.year).filter((y): y is number => y != null)
			return {
				slug,
				// the spelling it is filed under most, preferring one not in capitals throughout
				name: (spellings.find(([s]) => s !== s.toUpperCase()) ?? spellings[0]!)[0],
				spellings: spellings.map(([s]) => s),
				projects: [...ps].sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || b.cost - a.cost),
				// less the costs that look mis-entered: one road typed at a hundred times its price put a firm third of 800
				cost: ps.reduce((s, p) => s + (p.costNote ? 0 : p.cost), 0),
				completed: ps.filter((p) => p.status === 'completed').length,
				ongoing: ps.filter((p) => p.status === 'ongoing').length,
				first: years.length ? Math.min(...years) : null,
				last: years.length ? Math.max(...years) : null,
				areas: count(ps.map((p) => p.areaName).filter((a): a is string => Boolean(a))).map(([a]) => a),
				kinds: count(ps.map((p) => p.kind)),
				supplier: ps.find((p) => p.supplier)?.supplier ?? null,
			}
		})
		.sort((a, b) => b.projects.length - a.projects.length || b.cost - a.cost)
})()
export const contractorBySlug = new Map(contractors.map((c) => [c.slug, c]))
/** Projects done by a district office itself, not let to a contractor. */
export const byAdministration = mpw.filter((p) => p.contractor && !contractorSlug(p.contractor)).length
