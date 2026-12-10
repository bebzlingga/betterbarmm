import fs from 'node:fs'
import path from 'node:path'
import type { CategorySlug } from './categories'
import { describeStatus, type StatusTone } from './labels'
import corrections from '../../../../datasets/bills/bangsamoro_registry/bills/index_corrections.json'

/* ============================================================
   Parliament's own indexes

   The registry holds a deep record of the measures it has captured — plain
   language, sectors, a stage ladder. Parliament's indexes hold a shallow
   record of every measure there is, and the one thing the registry never
   had: who filed it.

   This module reads those indexes and exposes them two ways — by number,
   so a captured record can be told its authors, and by author, so a
   profile can list what that person filed whether or not the registry has
   read the measure yet. Nothing here overwrites a captured record; it only
   fills in what was blank.
   ============================================================ */

export type OfficialRole = 'Principal Author' | 'Co-Author'

export type OfficialMeasure = {
	/** The registry category this belongs to, so records can be matched up. */
	category: CategorySlug
	number: number
	/** "Bill 474", "Resolution 578" — the form each index numbers them in. */
	numberLabel: string
	title: string
	url: string
	/** Status as Parliament states it — "First Reading", "Adopted". */
	status: string
	statusShort: string
	statusTone: StatusTone
	/** Sortable date, empty when the index omits or malforms it. */
	dateIso: string
	dateDisplay: string
	/** The sitting it was filed under, e.g. "fourth-regular-session-2025". */
	session: string
	principalAuthors: string[]
	coAuthors: string[]
	/** Stage lines exactly as published, e.g. "Filed – 7/15/2026". */
	history: string[]
	committeeReferrals: string
	becameAct: string
}

type RawMeasure = {
	number?: unknown
	title?: unknown
	url?: unknown
	status?: unknown
	as_of?: unknown
	/** The acts index dates by ratification, already ISO. */
	date_ratified?: unknown
	session?: unknown
	principal_authors?: unknown
	co_authors?: unknown
	history?: unknown
	committee_referrals?: unknown
	became_act?: unknown
}

const DATASET_ROOT = (() => {
	const candidates = [
		path.join(process.cwd(), '../../datasets/bills'),
		path.join(process.cwd(), 'datasets/bills'),
		path.join(process.cwd(), '../datasets/bills'),
	]

	return candidates.find((candidate) => fs.existsSync(candidate)) ?? candidates[0]
})()

function readJson<T>(filePath: string): T | null {
	try {
		return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T
	} catch {
		return null
	}
}

type Source = {
	file: string
	category: CategorySlug
	numberPrefix: string
}

/** One captured index per registry category that has one. */
const SOURCES: Source[] = [
	{
		file: 'bangsamoro_registry/bills/official_index.json',
		category: 'bills',
		numberPrefix: 'Parliament Bill',
	},
	{ file: 'bangsamoro_registry/baa/official_index.json', category: 'acts', numberPrefix: 'BAA' },
	{
		file: 'bangsamoro_registry/resolutions/proposed_official_index.json',
		category: 'proposed-resolutions',
		numberPrefix: 'Proposed Resolution',
	},
	{
		file: 'bangsamoro_registry/resolutions/adopted_official_index.json',
		category: 'adopted-resolutions',
		numberPrefix: 'Resolution',
	},
]

const toStringValue = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

const toStringArray = (value: unknown) =>
	Array.isArray(value) ? value.map(toStringValue).filter(Boolean) : []

/** "07/16/2026" -> "2026-07-16". The indexes publish US-ordered dates. */
function toIsoDate(value: string): string {
	const match = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
	if (!match) return ''

	const [, month, day, year] = match
	return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
}

function formatDate(isoValue: string): string {
	if (!isoValue) return 'Date not recorded'

	const parsed = new Date(`${isoValue}T00:00:00`)
	if (Number.isNaN(parsed.getTime())) return 'Date not recorded'

	return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(
		parsed,
	)
}

const files = SOURCES.map((source) => ({
	source,
	data: readJson<{
		generated?: string
		source?: string
		measures?: RawMeasure[]
		bills?: RawMeasure[]
		acts?: RawMeasure[]
	}>(path.join(DATASET_ROOT, source.file)),
}))

/**
 * Parliament's indexes list some measures twice. Bill 323 has a stale
 * "Filed" page beside its current one, and until October 2026 Bill 474's
 * number also carried a superseded page for the halal bill refiled as 475; in
 * both the first entry is the live one. Until November 2026 the acts index gave BAA 94 the title of BAA 93 (the
 * enacted text is the Pilgrimage Leave Act); in case it happens again, an act repeating an earlier act's
 * title and ratification date is dropped and the captured title stands in.
 * (The title alone repeats legitimately: BAA 63, 75 and 91 are all
 * supplemental appropriations acts.)
 */
const seen = new Set<string>()
const firstListing = (measure: OfficialMeasure) => {
	const keys = [`${measure.category}-${measure.number}`]
	if (measure.category === 'acts') keys.push(`acts-${measure.title}-${measure.dateIso}`)
	if (keys.some((key) => seen.has(key))) return false
	for (const key of keys) seen.add(key)
	return true
}

/** Index rows Parliament has crossed with another measure (Bill 97), corrected from the measure's own filed copy; see the file's note. */
const INDEX_CORRECTIONS = (corrections as { corrections: Record<string, Pick<OfficialMeasure, 'title' | 'principalAuthors' | 'coAuthors'>> })
	.corrections as Partial<Record<string, Pick<OfficialMeasure, 'title' | 'principalAuthors' | 'coAuthors'>>>

const measures: OfficialMeasure[] = files.flatMap(({ source, data }) =>
	// `bills` was the key the first capture wrote; `measures` is the shared one.
	(data?.measures ?? data?.bills ?? data?.acts ?? [])
		.map((raw): OfficialMeasure | null => {
			const number = typeof raw.number === 'number' ? raw.number : Number(toStringValue(raw.number))
			const title = toStringValue(raw.title)
			if (!Number.isFinite(number) || !title) return null

			const status = toStringValue(raw.status) || 'Status not recorded'
			const described = describeStatus(status)
			const dateIso = toIsoDate(toStringValue(raw.as_of)) || toStringValue(raw.date_ratified)

			return {
				category: source.category,
				number,
				numberLabel: `${source.numberPrefix} ${number}`,
				title,
				url: toStringValue(raw.url),
				status,
				statusShort: described.short,
				statusTone: described.tone,
				dateIso,
				dateDisplay: formatDate(dateIso),
				session: toStringValue(raw.session),
				principalAuthors: toStringArray(raw.principal_authors),
				coAuthors: toStringArray(raw.co_authors),
				history: toStringArray(raw.history),
				committeeReferrals: toStringValue(raw.committee_referrals),
				becameAct: toStringValue(raw.became_act),
				...INDEX_CORRECTIONS[`${source.category}-${number}`],
			}
		})
		.filter((measure): measure is OfficialMeasure => measure !== null)
		.filter(firstListing),
)

const byKey = new Map<string, OfficialMeasure>()
for (const measure of measures) byKey.set(`${measure.category}-${measure.number}`, measure)

/** Names carry accents on some pages and not others; match on the letters. */
const nameKey = (value: string) =>
	value
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/\s+/g, ' ')
		.trim()
		.toUpperCase()

const byAuthor = (() => {
	const index = new Map<string, Array<{ measure: OfficialMeasure; role: OfficialRole }>>()

	const add = (name: string, measure: OfficialMeasure, role: OfficialRole) => {
		const key = nameKey(name)
		if (!key) return

		const existing = index.get(key)
		if (existing) {
			// Named twice on one measure: principal authorship is the stronger
			// claim, and it is read first, so the later mention is dropped.
			if (
				!existing.some(
					(entry) =>
						entry.measure.category === measure.category && entry.measure.number === measure.number,
				)
			) {
				existing.push({ measure, role })
			}
		} else {
			index.set(key, [{ measure, role }])
		}
	}

	for (const measure of measures) {
		for (const name of measure.principalAuthors) add(name, measure, 'Principal Author')
		for (const name of measure.coAuthors) add(name, measure, 'Co-Author')
	}

	return index
})()

export function getOfficialMeasure(
	category: CategorySlug,
	number: number,
): OfficialMeasure | undefined {
	return byKey.get(`${category}-${number}`)
}

/** Bills only — what a captured bill record needs to learn its authors. */
export function getOfficialBill(number: number): OfficialMeasure | undefined {
	return byKey.get(`bills-${number}`)
}

/**
 * Bills indexed by the act they became — an act's route back to its own bill.
 *
 * The acts index publishes no history at all, and only a sixth of the captured
 * act files name their origin bill. But the bills index says which act each
 * bill turned into, and carries the dated stage lines the act never had, so an
 * act can be told its own passage by reading it off the bill behind it.
 *
 * Matched on the title, because `became_act` is a title and never a number.
 * It was read by pulling the first run of digits out of that string, which is
 * a different question — "does this act's title happen to contain a number" —
 * and the answer was wrong every time it was not empty. The bill that amends
 * Autonomy Act 35 was filed under the act it changes, so it was handed to act
 * 35 rather than to act 88, which is the one it became; a bill extending the
 * 2020 special development fund produced an act numbered 2020. Three links,
 * none of them right, while the thirteen bills that actually name their act
 * went unmatched.
 */
const actTitleKey = (title: string) =>
	title
		.normalize('NFKD')
		.toUpperCase()
		.replace(/[\u2018\u2019]/g, "'")
		.replace(/[\u201c\u201d]/g, '"')
		.replace(/[^A-Z0-9]+/g, ' ')
		.trim()

/**
 * The act each bill became, by the bills index: its own history line ("BAA No. 82 – 11/12/2025", "Approved as BAA
 * No. 33") first, then the title in `became_act`. The history line also names the second bill of a consolidated
 * pair (Bills 347 and 351 both end "BAA No. 77"), which the act's own record lists only once.
 *
 * The bills index holds the Transition Authority's second series only, numbered from 1 in September 2022, so it can
 * name acts from BAA 32 on. A BTA1 act's bill is a different measure from the index entry of the same number.
 */
const actForBill = (() => {
	const actNumberByTitle = new Map<string, number>()
	for (const measure of measures) {
		if (measure.category === 'acts') actNumberByTitle.set(actTitleKey(measure.title), measure.number)
	}
	const index = new Map<number, number>()
	for (const measure of measures) {
		if (measure.category !== 'bills') continue
		const fromHistory = measure.history.map((line) => line.match(/^(?:Approved as )?BAA No\.?\s*(\d+)/i)?.[1]).find(Boolean)
		const act = fromHistory ? Number(fromHistory) : measure.becameAct ? actNumberByTitle.get(actTitleKey(measure.becameAct)) : undefined
		if (act !== undefined) index.set(measure.number, act)
	}
	return index
})()

const billByAct = (() => {
	const index = new Map<number, OfficialMeasure>()

	for (const measure of measures) {
		if (measure.category !== 'bills') continue

		const act = actForBill.get(measure.number)
		if (act === undefined) continue

		const existing = index.get(act)
		// Where two entries claim the same act, the fuller history wins.
		if (!existing || measure.history.length > existing.history.length) index.set(act, measure)
	}

	return index
})()

export function getOfficialBillForAct(actNumber: number): OfficialMeasure | undefined {
	return billByAct.get(actNumber)
}

/** The act a bill of the Transition Authority's 2022–2026 series became, where the bills index says. */
export function getActForBill(billNumber: number): number | undefined {
	return actForBill.get(billNumber)
}

/**
 * A whole index, newest number first. Where a category has no captured
 * records of its own, this is all there is to build a dataset from.
 */
export function getOfficialMeasuresByCategory(category: CategorySlug): OfficialMeasure[] {
	return measures
		.filter((measure) => measure.category === category)
		.sort((left, right) => right.number - left.number)
}

/** Every measure one author is named on, newest number first per category. */
export function getOfficialMeasuresForAuthor(
	name: string,
): Array<{ measure: OfficialMeasure; role: OfficialRole }> {
	return [...(byAuthor.get(nameKey(name)) ?? [])].sort(
		(left, right) =>
			left.measure.category.localeCompare(right.measure.category) ||
			right.measure.number - left.measure.number,
	)
}

export function getOfficialMeasuresMeta(): {
	generatedAt: string
	total: number
	byCategory: Record<string, number>
	credited: number
} {
	const byCategory: Record<string, number> = {}
	for (const measure of measures) {
		byCategory[measure.category] = (byCategory[measure.category] ?? 0) + 1
	}

	return {
		// The latest of the indexes' capture dates: when the counts were last checked against Parliament.
		generatedAt: files.map(({ data }) => toStringValue(data?.generated)).filter(Boolean).sort().at(-1) || 'not recorded',
		total: measures.length,
		byCategory,
		credited: measures.filter(
			(measure) => measure.principalAuthors.length + measure.coAuthors.length > 0,
		).length,
	}
}

/* ---- The First Parliament's own measures ----
   Since 30 October 2026 Parliament's bills and proposed-resolutions listings hold the First Parliament's measures
   only, numbered from 1 again. They are captured into files of their own (datasets/bills/scripts/
   fetch_measure_authors.py, `bills-first` and `proposed-resolutions-first`) so they never collide with the
   Transition Authority's of the same number. The registry has no record pages for them yet; each links to
   Parliament's own page. */
export type FirstParliamentMeasure = {
	kind: 'Bill' | 'Resolution'
	number: number
	title: string
	url: string
	status: string
	history: string[]
	principalAuthors: string[]
	coAuthors: string[]
	session: string
}

export function getFirstParliamentMeasures(): FirstParliamentMeasure[] {
	const read = (file: string, key: 'bills' | 'measures', kind: FirstParliamentMeasure['kind']) =>
		(readJson<Record<string, RawMeasure[]>>(path.join(DATASET_ROOT, file))?.[key] ?? []).map((raw) => ({
			kind,
			number: Number(raw.number),
			title: toStringValue(raw.title),
			url: toStringValue(raw.url),
			status: toStringValue(raw.status),
			history: toStringArray(raw.history),
			principalAuthors: toStringArray(raw.principal_authors),
			coAuthors: toStringArray(raw.co_authors),
			session: toStringValue(raw.session),
		}))
	return [
		...read('bangsamoro_registry/bills/first_parliament_index.json', 'bills', 'Bill'),
		...read('bangsamoro_registry/resolutions/proposed_first_parliament_index.json', 'measures', 'Resolution'),
	].filter((m) => Number.isFinite(m.number) && m.title)
}
