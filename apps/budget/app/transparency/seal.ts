import fs from 'node:fs'
import path from 'node:path'
import officesFile from '../../../../datasets/transparency-seal/offices.json'
import mfbm from '../../../../datasets/transparency-seal/mfbm.json'
import logos from '../../../../datasets/directory/logos.json'

/* ============================================================
   The Transparency Seal, office by office

   DBM's National Budget Circular 542 (2012) asks every office to
   keep one page on its website with its mandate, its financial
   reports, its budget and targets, its programs, its procurement
   plan and a set of compliance items. `offices.json` is where each
   Bangsamoro office keeps that page, if it does. Every office's page
   has been read twice and the two readings merged into
   `offices/<acronym>.json` (scripts/merge_passes.py); MFBM's is read
   in full, the figures in its reports too, into `mfbm.json`
   (scripts/fetch_seal.py), and every other office's financial
   reports into `figures/<acronym>.json` (scripts/fetch_figures.py),
   the scanned ones by eye (`readings.txt`).
   ============================================================ */

export type Status = 'read' | 'empty' | 'posted' | 'broken' | 'none' | 'building' | 'no-site'

export type SealOffice = {
	acronym: string | null
	name: string
	slug: string
	site: string | null
	status: Status
	page: string | null
	note?: string
}

export type Doc = {
	label: string
	url: string
	alsoAs?: string[]
	dead?: boolean
	/** A Google Drive file that asks for a sign-in. */
	login?: boolean
	fy?: number
	asOf?: string
	kind?: string
	note?: string
	/** How many of the two readings found it. */
	seen?: number
	/** Found elsewhere on the office's site: the seal item it belongs to, and the page it is on. */
	item?: string
	page?: string
}
export type Section = { no: string; title: string; heading?: string[]; documents: Doc[]; pending: boolean }
export type Spending = {
	fy: number
	asOf: string
	kind: 'current' | 'continuing'
	appropriations: number
	allotments: number
	obligations: number
	disbursements: number
	unpaid: number
	unobligated: number
	source: string
	/** Read by eye from a scanned page, and proved by the statement's own sums. */
	scan?: boolean
}
/** Money reported apart from the yearly budget. */
export type Fund = Spending & { fund: 'supplemental' | 'sdf' | 'contingent' }
export type Expenses = { year: number; subsidy: number; groups: Record<string, number>; source: string }
export type Treasury = {
	collections: { period: string; rows: { source: string; amount: number }[]; total: number; source: string } | null
	transfers: { period: string; rows: { fund: string; ps: number; mooe: number; co: number; total: number }[]; total: number; source: string } | null
	lgsf: { period: string; total: number; source: string } | null
	missing: string[]
}
export type Seal = {
	/** `slug` is the office's key in the directory (datasets/directory/offices.json). */
	office: { acronym: string; slug: string; name: string; site: string | null; page?: string }
	page?: string | null
	checked: string
	reachable?: boolean
	notes?: string[]
	sections: Section[]
	spending: Spending[]
	funds: Fund[]
	expenses: Expenses[]
	treasury: Treasury | null
}

export const sealOffices = (officesFile as { checked: string; offices: SealOffice[] }).offices
export const officesChecked = (officesFile as { checked: string }).checked

/** An office's address under /transparency: its acronym, or "parliament" / "wali" for the two without one. */
export const sealSlug = (office: SealOffice) => (office.acronym ?? (/Wali/.test(office.name) ? 'wali' : 'parliament')).toLowerCase()

/* Every office's merged reading, by that address, and MFBM's full one in place of its merged file. */
const DIR = path.join(process.cwd(), '../../datasets/transparency-seal/offices')
const READ: Record<string, Seal> = {}
for (const file of fs.existsSync(DIR) ? fs.readdirSync(DIR) : []) {
	if (!file.endsWith('.json')) continue
	const data = JSON.parse(fs.readFileSync(path.join(DIR, file), 'utf8'))
	READ[file.slice(0, -5)] = { spending: [], funds: [], expenses: [], treasury: null, ...data }
}
/* The figures in every other office's reports (scripts/fetch_figures.py), on top of its merged reading. */
const FIGURES = path.join(process.cwd(), '../../datasets/transparency-seal/figures')
for (const file of fs.existsSync(FIGURES) ? fs.readdirSync(FIGURES) : []) {
	const slug = file.slice(0, -5)
	if (!READ[slug] || !file.endsWith('.json')) continue
	const { spending, funds, expenses } = JSON.parse(fs.readFileSync(path.join(FIGURES, file), 'utf8'))
	READ[slug] = { ...READ[slug]!, spending, funds, expenses }
}
// MFBM's full reading, with the reports it keeps elsewhere on its site from its merged file.
READ.mfbm = { funds: [], ...(mfbm as Omit<Seal, 'funds'>), sections: [...(mfbm.sections as Section[]), ...(READ.mfbm?.sections.filter((x) => x.no === 'E') ?? [])] }

const docsIn = (seal: Seal) => seal.sections.reduce((n, s) => n + s.documents.length, 0)

/** Offices with a page of their own here: every one whose reading found at least one document. */
export const readSlugs = Object.keys(READ).filter((slug) => docsIn(READ[slug]!) > 0)
export const sealFor = (slug: string): Seal | undefined => (readSlugs.includes(slug) ? READ[slug] : undefined)

/** Where an office stands now: its reading says, when there is one; otherwise what was found on its site. */
export function statusOf(office: SealOffice): Status {
	const seal = READ[sealSlug(office)]
	if (seal && docsIn(seal) > 0) return 'read'
	if (seal && seal.sections.length > 0) return 'empty'
	return office.status === 'posted' || office.status === 'read' ? 'empty' : office.status
}
/** The office's seal page as last found. */
export const pageOf = (office: SealOffice) => READ[sealSlug(office)]?.page ?? office.page

/** An office's logo as the directory keeps it, served from the landing site (as the travel workspace's seals are). */
const LOGOS = (logos as { offices: Record<string, { src: string }> }).offices
export const logoFor = (slug: string): string | undefined => (LOGOS[slug] ? `https://betterbarmm.com${LOGOS[slug]!.src}` : undefined)

/** Whether its website has a Transparency Seal page at all. An office can be read here without one, from documents found elsewhere on its site. */
export const hasPage = (office: SealOffice) => office.status === 'read' || office.status === 'posted'

/** What each status means, said the same way on the grid and in its legend. */
export const STATUS: Record<Status, { label: string; note: string }> = {
	read: { label: 'Read', note: 'Every document listed' },
	empty: { label: 'Nothing posted', note: 'Its Transparency Seal page is there but lists no documents' },
	posted: { label: 'Has a page', note: 'Its own Transparency Seal page. Not read here yet.' },
	broken: { label: 'Broken link', note: 'Its website links a Transparency Seal page that is not there' },
	none: { label: 'No page found', note: 'No Transparency Seal page on its website' },
	building: { label: 'Site down', note: 'Its website is under construction or down' },
	'no-site': { label: 'No website', note: 'It has no website of its own' },
}

/** The twelve items of the circular, as the office numbers them; T is the Treasury's reports, which MFBM adds. */
export const CHECKLIST = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']

/** The twelve items' names, for an office whose page leaves some out. */
export const ITEM_TITLES: Record<string, string> = {
	I: 'Mandate, vision, mission and officials', II: 'Annual financial reports', III: 'Approved budgets and targets',
	IV: 'Major programs and projects', V: 'Annual procurement plan', VI: 'Programs, projects, beneficiaries and their status',
	VII: 'System of ranking delivery units', VIII: 'Review of statements of assets and financial disclosures',
	IX: 'Freedom of Information', X: 'Management accountability report card', XI: 'Anti-Red Tape Act compliance',
	XII: 'Agency action plan and status of implementation',
}

/** A section's state: documents posted, a heading with nothing under it, marked "To be updated", or not on the page at all. */
export const sectionState = (s: Section | undefined): 'posted' | 'pending' | 'empty' | 'absent' =>
	!s ? 'absent' : s.documents.some((d) => !d.dead) ? 'posted' : s.pending ? 'pending' : 'empty'

/** Which of the twelve items have a document that opens on the office's own seal page. */
export const itemsPosted = (seal: Seal | undefined) => CHECKLIST.filter((no) => sectionState(seal?.sections.find((s) => s.no === no)) === 'posted')

/** "2026-09-30" as "30 September 2026". */
export const asOfDate = (iso: string) =>
	new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** The quarter a report closes, as "Q3". */
export const quarterOf = (iso: string) => `Q${Math.ceil(Number(iso.slice(5, 7)) / 3)}`

/** Each fiscal year's own reports (its current appropriations), oldest year first. */
export function paceByYear(seal: Seal) {
	const years = new Map<number, Spending[]>()
	for (const r of seal.spending.filter((r) => r.kind === 'current')) years.set(r.fy, [...(years.get(r.fy) ?? []), r])
	return [...years].map(([fy, reports]) => ({ fy, reports }))
}

/** The latest report on the newest yearly budget it has reported on. */
export const latestYear = (seal: Seal | undefined) => (seal ? paceByYear(seal).at(-1)?.reports.at(-1) : undefined)

/** The date its latest financial report of any kind closes. */
export const reportedTo = (seal: Seal) => [...seal.spending, ...seal.funds].map((r) => r.asOf).sort().at(-1)

/** The money a year left unspent and carried into the next, at the latest report on it. */
export function carried(seal: Seal) {
	const latest = new Map<number, Spending>()
	for (const r of seal.spending.filter((r) => r.kind === 'continuing')) latest.set(r.fy, r)
	return [...latest.values()]
}

export const FUND: Record<Fund['fund'], string> = { supplemental: 'Supplemental budget', sdf: 'Special Development Fund', contingent: 'Contingent fund' }

/** Each other fund, a year of it to a row, at the latest report on it. */
export function otherFunds(seal: Seal) {
	const latest = new Map<string, Fund>()
	for (const r of seal.funds) latest.set(r.fund + r.fy, r)
	return [...latest.values()].sort((a, b) => b.fy - a.fy || a.fund.localeCompare(b.fund))
}
