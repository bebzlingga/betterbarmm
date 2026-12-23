import fs from 'node:fs'
import path from 'node:path'
import { lguProvinces } from '@betterbarmm/lgu-data'

/* ============================================================
   Infrastructure built by the region's other offices

   Read from datasets/public-works/offices.json, which
   datasets/public-works/scripts/build_offices.py builds from MHSD's own
   project map, PhilGEPS civil-works notices of BARMM offices other than
   the Ministry of Public Works, the budget Acts' named facilities, and
   Bangsamoro Information Office stories of turnovers. One row a project
   as one source gives it: a notice and a story can be the same project,
   so their costs are never added across sources.
   ============================================================ */

export type OfficeProject = {
	id: string
	office: string
	program: string | null
	title: string
	kind: string
	area: string | null
	town: string | null
	year: number | null
	cost: number | null
	units: number | null
	status: 'completed' | 'ongoing' | 'planned' | null
	source: string
	sourceRef: string
	href: string | null
	fund?: string
	contractor?: string
	lat?: number
	lng?: number
	sameAs?: string
}
type Raw = {
	generatedAt: string
	note: string
	sources: { id: string; title: string; href: string }[]
	offices: { slug: string; name: string; short: string }[]
	projects: OfficeProject[]
	programs: ProgramLine[]
}
type ProgramLine = { office: string; program: string | null; year: number | null; description: string; cost: number | null; units: number | null; source: string; sourceRef: string; href: string | null }

function root() {
	const roots = [process.cwd(), path.join(process.cwd(), '..'), path.join(process.cwd(), '../..')]
	const r = roots.find((r) => fs.existsSync(path.join(r, 'datasets/public-works/offices.json')))
	if (!r) throw new Error('datasets/public-works/offices.json not found')
	return r
}

export const officesData: Raw = JSON.parse(fs.readFileSync(path.join(root(), 'datasets/public-works/offices.json'), 'utf8'))
export const officeBySlug = new Map(officesData.offices.map((o) => [o.slug, o]))
export const sourceById = new Map(officesData.sources.map((s) => [s.id, s]))

export const AREA_NAMES: Record<string, string> = {
	'cotabato-city': 'Cotabato City',
	'lanao-del-sur': 'Lanao del Sur',
	'maguindanao-del-norte': 'Maguindanao del Norte',
	'maguindanao-del-sur': 'Maguindanao del Sur',
	'special-geographic-area': 'Special Geographic Area',
	basilan: 'Basilan',
	'tawi-tawi': 'Tawi-Tawi',
	sulu: 'Sulu',
}

const fold = (s: string) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
/** The directory's page for a town, when it is in the region's directory. */
export function townSlug(area: string | null, town: string | null) {
	if (!area || !town) return null
	return lguProvinces.find((p) => p.slug === area)?.municipalities.find((m) => fold(m.name) === fold(town))?.slug ?? null
}

/** Shorter words for the sources, for a row's foot. */
export const SOURCE_SHORT: Record<string, string> = { 'mhsd-map': 'MHSD’s project map', philgeps: 'PhilGEPS notice', baa: 'Budget Act', bio: 'Bangsamoro Information Office story', 'milg-ar': 'MILG report' }

/* The Acts name a program in a line of law, worded anew each year. One
   short name and kind for each, read off the office, its code and the
   line; the first that fits. */
const PROGRAMS: [RegExp, string, string][] = [
	[/^ocm KAPYANAN/, 'Kapayapaan sa Pamayanan', 'Housing'],
	[/^ocm SLMG/, 'Support to Local Moral Governance', 'Other'],
	[/^mbhte .*madrasah/i, 'Public madrasah', 'Building'],
	[/^mbhte .*school build/i, 'School buildings', 'Building'],
	[/^menre .*provincial offices/i, 'Provincial offices', 'Building'],
	[/^mhsd .*as of/i, 'Homes, as MHSD counts them', 'Housing'],
	[/^mhsd .*MILF camps/i, 'Homes in six MILF camps', 'Housing'],
	[/^mhsd .*human settlement/i, 'Housing and Human Settlement Development', 'Housing'],
	[/^mhsd .*permanent shelter/i, 'Permanent shelter housing', 'Housing'],
	[/^mhsd .*housing phase II/i, 'BARMM Housing Phase II', 'Housing'],
	[/^milg TUGON/, 'TuGoN housing', 'Housing'],
	[/^milg .*barangay halls/i, 'Barangay halls', 'Building'],
	[/^milg .*municipal hall/i, 'Municipal halls', 'Building'],
	[/^milg .*desalination/i, 'Seawater desalination', 'Water'],
	[/^milg .*public market/i, 'Public market', 'Building'],
	[/^milg .*emergency operation/i, 'Provincial emergency operation centers', 'Building'],
	[/^milg .*water system/i, 'Water systems, Level II', 'Water'],
	[/^moh .*solar/i, 'Solar panels and water for barangay health stations', 'Lighting'],
	[/^moh .*barangay health station/i, 'Barangay health stations', 'Building'],
	[/^moh .*rural health unit/i, 'Rural health units', 'Building'],
	[/^mssd .*bangsamoro shelter assistance/i, 'Bangsamoro Shelter Assistance', 'Housing'],
	[/^mssd .*core shelter assistance/i, 'Core Shelter Assistance', 'Housing'],
	[/^mssd BAHAY/, 'Shelter units', 'Housing'],
]

/** The programs given in totals, one each: its yearly amounts, oldest first, and what the stories say of it, newest first. An office's together, the most money first. */
export const programGroups = (() => {
	const groups = new Map<string, { office: string; name: string; kind: string; code: string | null; years: ProgramLine[]; notes: ProgramLine[] }>()
	for (const raw of officesData.programs) {
		if (!raw.cost && !raw.units) continue
		// the data links an Act's line to Budget's front page: link it to that office in that year's Act, whose address is its full name
		const slug = (officeBySlug.get(raw.office)?.name ?? '').toLowerCase().replace(/[^a-z]+/g, '-')
		const x = raw.source === 'baa' && slug && raw.year ? { ...raw, href: `https://budget.betterbarmm.com/offices/${slug}?fy=${raw.year}` } : raw
		const line = `${x.office} ${x.program ?? ''} ${x.description}`
		// a line no rule knows keeps its own words, so none is dropped
		const [, name, kind] = PROGRAMS.find(([re]) => re.test(line)) ?? [null, x.description, 'Other']
		const key = `${x.office} ${name}`
		const g = groups.get(key) ?? { office: x.office, name, kind, code: null, years: [], notes: [] }
		if (x.cost) g.years.push(x)
		if (x.units) g.notes.push(x)
		groups.set(key, g)
	}
	const total = (ys: ProgramLine[]) => ys.reduce((s, y) => s + (y.cost ?? 0), 0)
	const all = [...groups.values()]
	const ofOffice = (o: string) => all.reduce((s, g) => s + (g.office === o ? total(g.years) : 0), 0)
	for (const g of all) {
		g.years.sort((a, b) => (a.year ?? 0) - (b.year ?? 0))
		g.notes.sort((a, b) => (b.year ?? 0) - (a.year ?? 0))
		// its short code, where the line has one (MBHTE's is the program's whole name)
		g.code = (g.years[0] ?? g.notes[0])?.program?.match(/^[A-Z]+$/)?.[0] ?? null
	}
	return all.sort((a, b) => ofOffice(b.office) - ofOffice(a.office) || total(b.years) - total(a.years))
})()
