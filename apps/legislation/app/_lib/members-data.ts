import fs from 'node:fs'
import path from 'node:path'
import { getCategory, recordHref, type CategorySlug } from './categories'
import { getAllRecords, registryGeneratedAt, type LegislationRecord } from './legislation-data'
import { getJournals } from './journal-data'
import { capitaliseNameToken, parliamentLabel, type StatusTone } from './labels'
import {
	getOfficialMeasuresForAuthor,
	getOfficialMeasuresMeta,
	type OfficialMeasure,
} from './official-measures'

/* ============================================================
   The people behind the record

   The registry keeps a roster of everyone who has served in the
   Bangsamoro Transition Authority, and each measure lists the members
   credited on it. This module joins the two so a member can be read as
   what they actually put their name to.

   The join is deliberately thin: authorship is derived from the measures
   themselves, so the day more measures are scraped, every profile fills
   in without touching this file.
   ============================================================ */

export type MemberRole = 'Principal Author' | 'Co-Author' | 'Author'

export type MemberMeasure = {
	id: string
	category: CategorySlug
	categoryLabel: string
	numberLabel: string
	title: string
	status: string
	statusTone: StatusTone
	dateDisplay: string
	/** Sortable form of the same date; empty when the source records none. */
	dateIso: string
	/** Deep link that opens the measure in its category browser. */
	href: string
	role: MemberRole
}

export type Member = {
	slug: string
	/** Roster form, "SURNAME, GIVEN M." — matches how measures credit people. */
	rosterName: string
	/** Readable form, "Given M. Surname". */
	displayName: string
	/** Two letters for the photo placeholder — given name, then surname. */
	initials: string
	termOfOffice: string
	isIncumbent: boolean
	/** Every sitting served in, in registry order. */
	phases: string[]
	/**
	 * The same sittings given as the years they covered — "February 2019 –
	 * August 2022". Dated rather than numbered: "First, Second, Third" asks a
	 * reader to already know when those were.
	 */
	parliamentsServed: string[]
	/**
	 * The most recent sitting served in — the one this member is listed under.
	 * Someone who sat in all three appears under the third only, so the roster
	 * shows each person once, where they were last seen.
	 */
	parliamentKey: string
	/** Full position string, e.g. "BTA Member / Deputy Speaker". */
	position?: string
	/** Just the distinguishing part, e.g. "Deputy Speaker". */
	roleTitle?: string
	representation?: string
	gender?: string
	notes?: string
	measures: MemberMeasure[]
	principalCount: number
	coAuthorCount: number
	/**
	 * Parliament's own biosketch, as paragraphs. Most member pages carry an
	 * empty Profile tab, so this is empty for about half the roster.
	 */
	bio: string[]
	/** Portrait published on the member's official page. */
	photoUrl?: string
	officeAddress?: string
	socialMediaUrl?: string
	/** Their page on parliament.bangsamoro.gov.ph. */
	profileUrl?: string
	/**
	 * True for an author that is not a person — "Government of the Day". The
	 * profile drops the parts of a member record that make no sense for one:
	 * a term, a province, a biography.
	 */
	isInstitution?: boolean
	/** The seat won on 14 September 2026, for a Member of the first elected Parliament. */
	elected?: ElectedSeat
	searchText: string
}

export type ElectedSeat = {
	/** "District representative", "Party representative", … */
	seat: string
	/** The district, sector or indigenous group, where the seat has one. */
	where?: string
	party?: string
	votes?: number
	term: string
	notes?: string
	/** What could be found and cited about them, as short sentences. */
	background: string[]
	born?: string
	birthplace?: string
	education: string[]
	/** Their history as short dated lines, newest first: "2019–2023 · Minister of …". */
	career: string[]
	accomplishments: string[]
	/** Parties, movements and coalitions over time, as dated lines. */
	affiliations: string[]
	/** Past races and how they went, as dated lines. */
	elections: string[]
	/** Relatives in public life, each from a source that states the relationship. */
	family: ElectedRelative[]
	/** Where the portrait was published, when it came from outside Parliament's roster. */
	photoSource?: { label: string; url: string }
	sources: { label: string; url: string }[]
	/** Offices held now, in the chamber or the cabinet: "Deputy Speaker", "Minister of Health". */
	roles: string[]
}

export type ElectedRelative = {
	/** Left out for a private relative, such as children, given only as a count. */
	name?: string
	/** From the Member's side: "son of", "wife of". */
	relation: string
	role?: string
	/** The source that states the relationship. */
	source?: { label: string; url: string }
}

export type MemberFilterOption = { value: string; label: string; count: number }

/**
 * A sitting of the Bangsamoro Transition Authority.
 *
 * The registry tags members with "BTA1"/"BTA2"/"BTA3", which means nothing to
 * a reader, so each is presented by the years it actually covered. The ranges
 * below are the span of the terms recorded in the roster, not a guess.
 */
export type Parliament = {
	key: string
	/** What the reader sees — "September 2022 – February 2025". */
	label: string
	description: string
	count: number
}

// The terms themselves live with the other label helpers, so a sitting reads
// the same on a member's profile as it does on the record of an act.
const PARLIAMENTS: Array<Omit<Parliament, 'count'>> = [
	{ key: 'BTA1', label: parliamentLabel('BTA1'), description: 'First transition parliament' },
	{ key: 'BTA2', label: parliamentLabel('BTA2'), description: 'Second transition parliament' },
	{ key: 'BTA3', label: parliamentLabel('BTA3'), description: 'Third transition parliament' },
	{ key: 'PARL1', label: parliamentLabel('PARL1'), description: 'First elected Parliament' },
]

const PARLIAMENT_ORDER = new Map(PARLIAMENTS.map((entry, index) => [entry.key, index]))

/** "BTA2" -> "September 2022 – February 2025". The registry's tag means
    nothing to a reader; the years it covered mean something to everyone. */
const PARLIAMENT_TERM = new Map(PARLIAMENTS.map((entry) => [entry.key, entry.label]))

/**
 * A member as the roster needs them.
 *
 * The roster is a client component, so whatever it is handed is serialised
 * into the page. A member now carries every measure Parliament credits them
 * on — hundreds each — and the grid only ever reads how many there are, so
 * the lists are dropped before they cross that boundary. Left in, they made
 * the roster a 23 MB page.
 */
export type RosterMember = Omit<Member, 'measures' | 'bio'> & { measureCount: number }

export type RosterDataset = Omit<MembersDataset, 'members'> & { members: RosterMember[] }

export type MembersDataset = {
	members: Member[]
	generatedAt: string
	/** Sittings with a member count, most recent first. */
	parliaments: Parliament[]
	roles: MemberFilterOption[]
	representations: MemberFilterOption[]
	stats: {
		total: number
		incumbent: number
		withMeasures: number
		/** Measures naming at least one member of the roster. */
		measuresCredited: number
		/** Every measure in the registry, credited or not. */
		measuresTotal: number
		creditedActs: number
		creditedBills: number
	}
	/** Stated plainly on the page — the linkage is only as good as the capture. */
	coverageNote: string
	knownGaps: string[]
}

/* ============================================================
   Roster file
   ============================================================ */

const DATASET_ROOT = (() => {
	const candidates = [
		path.join(process.cwd(), '../../datasets/bills'),
		path.join(process.cwd(), 'datasets/bills'),
		path.join(process.cwd(), '../datasets/bills'),
	]

	return candidates.find((candidate) => fs.existsSync(candidate)) ?? candidates[0]
})()

type RawMember = {
	name?: unknown
	term_of_office?: unknown
	phases_served?: unknown
	current_position?: unknown
	representation?: unknown
	gender?: unknown
	notes?: unknown
	authored_bills?: unknown
	co_authored_bills?: unknown
	resolutions?: unknown
}

function readJson<T>(filePath: string): T | null {
	try {
		return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T
	} catch {
		return null
	}
}

const rosterFile = readJson<{ members?: RawMember[] }>(
	path.join(DATASET_ROOT, 'bangsamoro_registry/members/_index.json'),
)

type RawProfile = {
	name?: unknown
	url?: unknown
	photo?: unknown
	positions?: unknown
	office_address?: unknown
	social_media?: unknown
	biosketch?: unknown
}

/**
 * Who each member is, captured from their own page on the Parliament site.
 * Kept in a second file rather than merged into the roster: the roster is
 * the registry's own record, and this is a later reading of a different
 * source — if the capture is stale or missing, every profile still works,
 * just without the biography.
 */
const profileFile = readJson<{ generated?: string; profiles?: RawProfile[] }>(
	path.join(DATASET_ROOT, 'bangsamoro_registry/members/profiles.json'),
)

/**
 * Names match the roster exactly except for accents: the profile pages carry
 * "MUÑOZ, HUSSEIN P." where the roster has "MUNOZ, HUSSEIN P.".
 */
const profileKey = (value: string) =>
	value
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/\s+/g, ' ')
		.trim()
		.toUpperCase()

/* ============================================================
   Portraits

   Parliament publishes a photograph on each member's page, and the ones
   collected so far sit in this app's own `public/images/members`. The join
   is on the file name in the profile's photo URL rather than on the
   member's name: names drift between sources, and one file here is named
   for a member it doesn't show — `mp_abbas.jpeg` is Zul Qarneyn Abas, not
   Basit Abbas. The published URL is the only thing that says which face
   belongs to whom.

   Members whose page carries the BTA seal instead of a portrait get no
   photograph at all: a logo in a roster of faces reads as a face.
   ============================================================ */

const PORTRAIT_DIR = path.join(process.cwd(), 'public/images/members')

const portraits = (() => {
	try {
		return new Set(fs.readdirSync(PORTRAIT_DIR))
	} catch {
		return new Set<string>()
	}
})()

/** The local portrait for a published photo URL, where one has been collected. */
function portraitFor(photoUrl: string): string | undefined {
	const file = photoUrl.trim().split(/[?#]/)[0].split('/').pop()
	return file && portraits.has(file) ? `/images/members/${file}` : undefined
}

const profilesByName = new Map<string, RawProfile>()
for (const profile of profileFile?.profiles ?? []) {
	const name = typeof profile.name === 'string' ? profile.name : ''
	if (name) profilesByName.set(profileKey(name), profile)
}

/* ============================================================
   Names

   The roster and every measure write names the same way — "PIANG, RAMON
   A., SR." — which is precise but hard to read in bulk. Matching is done
   on that raw form; display flips it into reading order.
   ============================================================ */

const NAME_SUFFIXES = new Set(['JR', 'SR', 'II', 'III', 'IV'])

/** The same token casing the authors list uses, so one name reads alike everywhere. */
const capitaliseToken = capitaliseNameToken

/** "PIANG, RAMON A., SR." -> "Ramon A. Piang Sr." */
function toDisplayName(rosterName: string): string {
	const segments = rosterName
		.split(',')
		.map((segment) => segment.trim())
		.filter(Boolean)

	if (segments.length === 0) return rosterName
	const [surname, ...rest] = segments

	const given: string[] = []
	const suffixes: string[] = []

	for (const token of rest.join(' ').split(/\s+/).filter(Boolean)) {
		const bare = token.replace(/\./g, '').toUpperCase()
		if (NAME_SUFFIXES.has(bare)) suffixes.push(capitaliseToken(token))
		else given.push(capitaliseToken(token))
	}

	return [given.join(' '), capitaliseToken(surname), suffixes.join(' ')].filter(Boolean).join(' ')
}

/**
 * Initials for the photo placeholder, taken from the roster form rather than
 * the display name: "PIANG, RAMON A., SR." gives RP, where reading the last
 * word of "Ramon A. Piang Sr." would give the suffix instead of the surname.
 */
function toInitials(rosterName: string): string {
	const [surname = '', ...rest] = rosterName.split(',').map((part) => part.trim())
	const given = rest.join(' ').trim()

	const first = (given || surname).charAt(0).toUpperCase()
	const last = given ? surname.charAt(0).toUpperCase() : ''

	return `${first}${last}` || '·'
}

const toSlug = (rosterName: string) =>
	rosterName
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')

/**
 * Names are matched on a normalised key, not verbatim: the roster and the
 * older act catalog disagree on diacritics for the same person ("MUÑOZ,
 * HUSSEIN P." against "MUNOZ, HUSSEIN P."), which would otherwise silently
 * drop that member's credits. Accents are folded and spacing collapsed so
 * both spellings land on one entry.
 */
/** Names Parliament writes two ways: the acts index shortened the Chief Minister's middle name in November 2026. */
// Parliament's indexes sometimes respell a name the roster keeps in its old form (11 Dec 2026: Balindong's nickname,
// Gandamra's suffix moved).
const NAME_ALIASES: Record<string, string> = {
	'EBRAHIM, AHOD B.': 'EBRAHIM, AHOD BALAWAG',
	'BALINDONG, AHMAD AMIR "ARRIE" A.': 'BALINDONG, AHMAD AMIR A.',
	'GANDAMRA, CAMID U., JR.': 'GANDAMRA JR., CAMID U.',
}

const matchKey = (name: string) => {
	const key = name
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/\s+/g, ' ')
		.trim()
		.toUpperCase()
	return NAME_ALIASES[key] ?? key
}

const toStringValue = (value: unknown) =>
	typeof value === 'string' && value.trim().length > 0 ? value.trim() : ''

const toStringArray = (value: unknown) =>
	Array.isArray(value) ? value.map(toStringValue).filter(Boolean) : []

const toNumberArray = (value: unknown) =>
	Array.isArray(value) ? value.map(Number).filter(Number.isFinite) : []

/* ============================================================
   Measure index

   Built from the measures themselves rather than from the roster's own
   bill lists, so it stays correct as capture improves. The roster lists
   are folded in afterwards to catch anything the measure files miss.
   ============================================================ */

type Credit = { record: LegislationRecord; role: MemberRole }

const creditsByMember = (() => {
	const index = new Map<string, Credit[]>()

	const add = (name: string, record: LegislationRecord, role: MemberRole) => {
		const key = matchKey(name)
		if (!key) return

		const existing = index.get(key)
		if (existing) {
			// A name credited twice on one measure is listed once, principal wins.
			if (!existing.some((credit) => credit.record.id === record.id)) existing.push({ record, role })
		} else {
			index.set(key, [{ record, role }])
		}
	}

	for (const record of getAllRecords()) {
		// Resolutions credit a flat author list with no principal/co distinction.
		const principalRole: MemberRole =
			record.category === 'adopted-resolutions' ? 'Author' : 'Principal Author'

		for (const name of record.principalAuthors) add(name, record, principalRole)
		for (const name of record.coAuthors) add(name, record, 'Co-Author')
	}

	return index
})()

const recordsByKey = (() => {
	const index = new Map<string, LegislationRecord>()
	for (const record of getAllRecords()) index.set(`${record.category}-${record.number}`, record)
	return index
})()

function toMemberMeasure(record: LegislationRecord, role: MemberRole): MemberMeasure {
	const category = getCategory(record.category)

	return {
		id: record.id,
		category: record.category,
		categoryLabel: category.label,
		numberLabel: record.numberLabel,
		title: record.title,
		status: record.status,
		statusTone: record.statusTone,
		dateDisplay: record.dateDisplay,
		dateIso: record.dateIso ?? '',
		href: recordHref(record) ?? category.href,
		role,
	}
}

/** Acts and bills only — the counts a roster card carries. */
function countAuthorship(measures: MemberMeasure[], role: 'principal' | 'co'): number {
	return measures.filter(
		(measure) =>
			(measure.category === 'acts' || measure.category === 'bills') &&
			(role === 'co' ? measure.role === 'Co-Author' : measure.role !== 'Co-Author'),
	).length
}

/**
 * Newest first, by the date the source records — a profile reads as what
 * someone has been working on lately. An undated measure sorts to the end
 * rather than to the top, and measures sharing a date fall back to their
 * number, so the order is stable between builds.
 */
const byDate = (left: MemberMeasure, right: MemberMeasure) => {
	if (left.dateIso !== right.dateIso) {
		if (!left.dateIso) return 1
		if (!right.dateIso) return -1
		return right.dateIso.localeCompare(left.dateIso)
	}

	return right.id.localeCompare(left.id, undefined, { numeric: true })
}

/**
 * A measure Parliament credits to this member that the registry has not
 * captured. It carries the number, title, status, and date the official
 * index publishes, and links out to the page that says so — everything a
 * captured record has except the reading of the measure itself.
 */
function toOfficialMeasure(measure: OfficialMeasure, role: MemberRole): MemberMeasure {
	return {
		id: `official-${measure.category}-${measure.number}`,
		category: measure.category,
		categoryLabel: getCategory(measure.category).label,
		numberLabel: measure.numberLabel,
		title: measure.title,
		status: measure.status,
		statusTone: measure.statusTone,
		dateDisplay: measure.dateDisplay,
		dateIso: measure.dateIso,
		href: measure.url,
		role,
	}
}

function measuresFor(member: RawMember, rosterName: string): MemberMeasure[] {
	const collected = new Map<string, MemberMeasure>()

	for (const credit of creditsByMember.get(matchKey(rosterName)) ?? []) {
		collected.set(credit.record.id, toMemberMeasure(credit.record, credit.role))
	}

	// Roster-side lists are a fallback for measures whose own file omits authors.
	const fromRoster: Array<[number[], CategorySlug, MemberRole]> = [
		[toNumberArray(member.authored_bills), 'bills', 'Principal Author'],
		[toNumberArray(member.co_authored_bills), 'bills', 'Co-Author'],
		[toNumberArray(member.resolutions), 'adopted-resolutions', 'Author'],
	]

	for (const [numbers, category, role] of fromRoster) {
		for (const number of numbers) {
			const record = recordsByKey.get(`${category}-${number}`)
			if (record && !collected.has(record.id)) {
				collected.set(record.id, toMemberMeasure(record, role))
			}
		}
	}

	// Parliament's own indexes name an author on every bill and resolution,
	// including the ones this registry has not read. A captured record always
	// wins — it says more — but where there is none, the official entry stands
	// in, so a profile shows what someone filed rather than what happens to
	// have been indexed here.
	for (const { measure, role } of getOfficialMeasuresForAuthor(rosterName)) {
		const captured = recordsByKey.get(`${measure.category}-${measure.number}`)
		if (captured) {
			if (!collected.has(captured.id)) collected.set(captured.id, toMemberMeasure(captured, role))
			continue
		}

		const official = toOfficialMeasure(measure, role)
		if (!collected.has(official.id)) collected.set(official.id, official)
	}

	return Array.from(collected.values()).sort(byDate)
}

/* ============================================================
   Roster assembly — parsed once per process, reused by every route.
   ============================================================ */

const allMembers: Member[] = (rosterFile?.members ?? [])
	.map((raw) => {
		const rosterName = toStringValue(raw.name)
		if (!rosterName) return null

		const position = toStringValue(raw.current_position) || undefined
		// "BTA Member / Deputy Speaker" -> "Deputy Speaker"; a plain member has none.
		const roleTitle =
			position
				?.split('/')
				.map((part) => part.trim())
				.filter((part) => part && part.toLowerCase() !== 'bta member')
				.join(' / ') || undefined

		// Parliament's roster was captured while the Transition Authority sat, so its terms run to "Present". The
		// Authority ended when the First Parliament convened on 30 October 2026: that is where every BTA term ends now.
		// A Member elected to the First Parliament is marked as serving below, where the two records are joined.
		const termOfOffice = (toStringValue(raw.term_of_office) || 'Term not recorded').replace(/\bPresent\b/i, 'October 2026')
		const phases = toStringArray(raw.phases_served)

		// The latest sitting served in decides where this member is listed.
		const parliamentKey = phases.reduce((latest, phase) => {
			const rank = PARLIAMENT_ORDER.get(phase)
			if (rank === undefined) return latest
			const currentRank = PARLIAMENT_ORDER.get(latest)
			return currentRank === undefined || rank > currentRank ? phase : latest
		}, phases[0] ?? '')
		const representation = toStringValue(raw.representation) || undefined
		const displayName = toDisplayName(rosterName)
		const measures = measuresFor(raw, rosterName)
		const profile = profilesByName.get(profileKey(rosterName))

		const member: Member = {
			slug: toSlug(rosterName),
			rosterName,
			displayName,
			initials: toInitials(rosterName),
			termOfOffice,
			isIncumbent: /present/i.test(termOfOffice),
			phases,
			// Most recent sitting first — where someone sits now matters more
			// than where they started.
			parliamentsServed: [...phases]
				.filter((phase) => PARLIAMENT_ORDER.has(phase))
				.sort(
					(left, right) => (PARLIAMENT_ORDER.get(right) ?? 0) - (PARLIAMENT_ORDER.get(left) ?? 0),
				)
				.map((phase) => PARLIAMENT_TERM.get(phase))
				.filter((term): term is string => Boolean(term)),
			parliamentKey,
			position,
			roleTitle,
			representation,
			gender: toStringValue(raw.gender) || undefined,
			notes: toStringValue(raw.notes) || undefined,
			measures,
			// Legislation only. Resolutions are signed by nearly everyone —
			// hundreds each — so counting them here would drown the number that
			// says something: what this member put their name to as law.
			principalCount: countAuthorship(measures, 'principal'),
			coAuthorCount: countAuthorship(measures, 'co'),
			bio: toStringArray(profile?.biosketch),
			photoUrl: portraitFor(toStringValue(profile?.photo)),
			officeAddress: toStringValue(profile?.office_address) || undefined,
			socialMediaUrl: toStringValue(profile?.social_media) || undefined,
			profileUrl: toStringValue(profile?.url) || undefined,
			// The biography is searchable too: it is often the only place a
			// member's province, party, or former office is written down.
			searchText: [
				displayName,
				rosterName,
				roleTitle,
				representation,
				termOfOffice,
				...phases,
				...toStringArray(profile?.biosketch),
			]
				.filter(Boolean)
				.join(' ')
				.toLowerCase(),
		}

		return member
	})
	.filter((member): member is Member => member !== null)
	.sort((left, right) => left.rosterName.localeCompare(right.rosterName))

/* ============================================================
   The first elected Parliament

   The 80 Members elected on 14 September 2026, from the registry's own
   compilation of the result (members/parliament-2026.json). A Member who
   sat in the Transition Authority keeps their record — every measure, the
   biosketch — and gains the new Parliament as their latest; everyone else
   joins the roster with what could be found and cited about them.
   ============================================================ */

type RawElected = {
	ballotName: string
	fullName: string
	rosterName: string
	btaMember: string | null
	seatLabel: string
	district?: string | null
	sector?: string | null
	group?: string | null
	partyLabel?: string | null
	votes?: number | null
	sex?: string | null
	background?: string[]
	notes?: string | null
	born?: string | null
	birthplace?: string | null
	education?: string[]
	career?: string[]
	accomplishments?: string[]
	affiliations?: string[]
	elections?: string[]
	family?: { name?: string | null; relation: string; role?: string | null; source?: number | null }[]
	/** A portrait from an official government page, saved under public/images/members/elected. */
	photo?: { file: string; source: { label: string; url: string } } | null
	sources?: { label: string; url: string }[]
}

const electedFile = readJson<{ meta?: { term?: { text?: string } }; members?: RawElected[] }>(
	path.join(DATASET_ROOT, 'bangsamoro_registry/members/parliament-2026.json'),
)

const ELECTED_TERM = parliamentLabel('PARL1')

const electedPortraits = (() => {
	try {
		return new Set(fs.readdirSync(path.join(PORTRAIT_DIR, 'elected')))
	} catch {
		return new Set<string>()
	}
})()

for (const raw of electedFile?.members ?? []) {
	const elected: ElectedSeat = {
		seat: raw.seatLabel,
		where: raw.district ?? raw.sector ?? raw.group ?? undefined,
		party: raw.partyLabel ?? undefined,
		votes: raw.votes ?? undefined,
		term: ELECTED_TERM,
		notes: raw.notes ?? undefined,
		background: raw.background ?? [],
		born: raw.born ?? undefined,
		birthplace: raw.birthplace ?? undefined,
		education: raw.education ?? [],
		career: raw.career ?? [],
		accomplishments: raw.accomplishments ?? [],
		affiliations: raw.affiliations ?? [],
		elections: raw.elections ?? [],
		family: (raw.family ?? []).map((relative) => ({
			name: relative.name ?? undefined,
			relation: relative.relation,
			role: relative.role ?? undefined,
			source: relative.source != null ? raw.sources?.[relative.source] : undefined,
		})),
		photoSource: raw.photo ? raw.photo.source : undefined,
		sources: raw.sources ?? [],
		roles: [],
	}
	const photo = raw.photo && electedPortraits.has(raw.photo.file) ? `/images/members/elected/${raw.photo.file}` : undefined
	if (!photo) elected.photoSource = undefined
	const existing = raw.btaMember ? allMembers.find((member) => member.rosterName === raw.btaMember) : undefined

	if (existing) {
		existing.phases = [...existing.phases, 'PARL1']
		existing.parliamentKey = 'PARL1'
		existing.parliamentsServed = [ELECTED_TERM, ...existing.parliamentsServed]
		existing.isIncumbent = true
		existing.elected = elected
		if (!existing.photoUrl && photo) existing.photoUrl = photo
		else if (existing.photoUrl) elected.photoSource = undefined
		// Listed under the new Parliament, a Member is what they were elected as.
		// Positions held in the Transition Authority — Deputy Minister, Floor
		// Leader — are not offices in this Parliament, so they stay on the record
		// of the Parliaments they belong to and off the card; offices in the new
		// one come from its own site, below. The seat won replaces the old representation the same way.
		existing.position = `Member of Parliament · ${elected.seat}`
		existing.roleTitle = undefined
		existing.representation = elected.where ?? existing.representation
		existing.searchText += ` ${[raw.ballotName, elected.seat, elected.where, elected.party].filter(Boolean).join(' ').toLowerCase()}`
		continue
	}

	const displayName = raw.fullName || raw.ballotName
	const background = raw.background ?? []
	allMembers.push({
		slug: toSlug(raw.rosterName),
		rosterName: raw.rosterName,
		displayName,
		initials: toInitials(raw.rosterName),
		termOfOffice: ELECTED_TERM,
		isIncumbent: true,
		phases: ['PARL1'],
		parliamentsServed: [ELECTED_TERM],
		parliamentKey: 'PARL1',
		position: `Member of Parliament · ${elected.seat}`,
		roleTitle: undefined,
		representation: elected.where,
		gender: raw.sex ?? undefined,
		notes: undefined,
		measures: [],
		principalCount: 0,
		coAuthorCount: 0,
		bio: background,
		photoUrl: photo,
		elected,
		searchText: [displayName, raw.ballotName, raw.rosterName, elected.seat, elected.where, elected.party, ...background]
			.filter(Boolean)
			.join(' ')
			.toLowerCase(),
	})
}
allMembers.sort((left, right) => left.rosterName.localeCompare(right.rosterName))

/* ============================================================
   The First Parliament as its own site lists it

   members/first-parliament.json (datasets/bills/scripts/fetch_first_parliament.py):
   the official portrait, each Member's page, and the office each holds in the
   chamber, its officers and Secretariat, and the chairs of its committees. The
   cabinet posts Members took on 5 November 2026 come from the Directory, which
   names each office's head.
   ============================================================ */

type RawFirstMember = { rosterName: string; roles?: string[]; photo?: string | null; url?: string | null }
type RawFirstCommittee = { slug: string; name: string; url: string; chairperson?: string | null; vice_chairpersons?: string[]; members?: string[]; jurisdiction?: string }
type RawFirst = {
	captured?: string
	officers?: { speaker?: string | null; deputy_speakers?: string[]; floor_leader?: string | null; deputy_floor_leaders?: string[]; secretary_general?: string | null; sergeant_at_arms?: string | null; source?: string }
	members?: RawFirstMember[]
	committees?: RawFirstCommittee[]
}

const firstFile = readJson<RawFirst>(path.join(DATASET_ROOT, 'bangsamoro_registry/members/first-parliament.json'))

/** A roster name for matching: no nickname in quotes, "JR." wherever it was put. */
const rosterKey = (name: string) =>
	name.toUpperCase().replace(/["“][^"”]*["”]/g, '').replace(/,?\s*JR\.?/g, ' JR').replace(/\s+/g, ' ').trim().replace(/[ ,]+$/, '')

const electedByKey = new Map(allMembers.filter((member) => member.elected).map((member) => [rosterKey(member.rosterName), member]))

/*
 * The election result names Members as the ballot did ("ABU, JOHARI", "MATOLO, TINA"); Parliament's site in
 * full ("ABU, JOHARI "BUTCH" C.", "MATOLO-DE ASIS, RHOSATINA S."). An exact match is taken first; otherwise the
 * surname has to agree (ignoring spaces, hyphens and one letter) and a given name has to be shared, or the
 * surname has to be the only one of its kind. Two Members who still tie are left unmatched rather than guessed.
 */
function nameParts(name: string): [string, string[]] {
	const n = name.toUpperCase().replace(/["“][^"”]*["”]/g, '').replace(/,?\s*\bJR\b\.?/g, '').replace(/\b(III|II|IV)\b/g, '')
	const [surname, given = ''] = n.split(/,(.*)/s)
	return [surname!.replace(/[^A-Z]/g, ''), (given.match(/[A-Z]+/g) ?? []).filter((w) => w.length > 1)]
}
function oneEdit(a: string, b: string) {
	if (Math.abs(a.length - b.length) > 1) return false
	let i = 0
	while (i < a.length && a[i] === b[i]) i++
	return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i)
}
function nameScore(a: string, b: string) {
	const [sa, ga] = nameParts(a)
	const [sb, gb] = nameParts(b)
	const surname = sa === sb ? 3 : sa.startsWith(sb) || sb.startsWith(sa) || oneEdit(sa, sb) ? 2 : 0
	if (!surname) return 0
	const shared = ga.some((x) => gb.some((y) => x === y || (x.length >= 3 && y.length >= 3 && (x.includes(y) || y.includes(x)))))
	return surname + (shared ? 2 : 0)
}
function matchAmong(name: string, pool: Member[]): Member | undefined {
	const exact = pool.find((m) => rosterKey(m.rosterName) === rosterKey(name))
	if (exact) return exact
	const scored = pool.map((m) => [nameScore(name, m.rosterName), m] as const).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0])
	if (!scored.length) return undefined
	const [best, second] = scored
	if (scored.length === 1 || best![0] > second![0]) return best![0] >= 3 || scored.length === 1 ? best![1] : undefined
	return undefined
}
const findElected = (name?: string | null) => (name ? matchAmong(name, [...electedByKey.values()]) : undefined)

/** Cabinet posts held by Members, from the Directory's heads of office ("MP Atty. Naguib G. Sinarimbo"). */
const cabinetRoles = (() => {
	const directory = readJson<{ offices?: { name: string; head?: { name?: string; title?: string } | null }[] }>(
		path.join(DATASET_ROOT, '../directory/offices.json'),
	)
	const roles = new Map<Member, string>()
	// "MP Atty. Jimael Salam D. Salliman" → "SALLIMAN, JIMAEL SALAM D.", then the same matcher as the roster.
	for (const office of directory?.offices ?? []) {
		const head = office.head?.name
		if (!head || !/^MP\b/.test(head)) continue
		const words = head.replace(/^MP\s+/, '').replace(/\b(Atty|Engr|Dr|Hon)\.?\s+/g, '').trim().split(/\s+/)
		const jr = /^jr\.?$/i.test(words.at(-1)!) ? words.pop() : undefined
		const member = findElected(`${words.pop()}${jr ? ' JR' : ''}, ${words.join(' ')}`)
		if (!member) continue
		const title = office.head?.title ?? ''
		roles.set(member, /^minister$/i.test(title) ? office.name.replace(/^Ministry/, 'Minister') : `${title}, ${office.name}`)
	}
	return roles
})()

// Exact names first, so a fuzzy match can't take a Member whose own name is on the list.
const unclaimed = new Set(electedByKey.values())
const firstRows = [...(firstFile?.members ?? [])]
const claim = (raw: RawFirstMember) => {
	const member = matchAmong(raw.rosterName, [...unclaimed])
	if (member) unclaimed.delete(member)
	return member
}
const firstMatches = new Map<RawFirstMember, Member | undefined>()
for (const raw of firstRows) if ([...unclaimed].some((m) => rosterKey(m.rosterName) === rosterKey(raw.rosterName))) firstMatches.set(raw, claim(raw))
for (const raw of firstRows) if (!firstMatches.has(raw)) firstMatches.set(raw, claim(raw))

for (const raw of firstRows) {
	const member = firstMatches.get(raw)
	if (!member?.elected) continue
	if (raw.photo) {
		member.photoUrl = raw.photo
		member.elected.photoSource = raw.url ? { label: 'Bangsamoro Parliament', url: raw.url } : undefined
	}
	member.profileUrl = raw.url ?? member.profileUrl
	member.elected.roles = [...(raw.roles ?? [])]
}
for (const [member, role] of cabinetRoles) {
	if (member.elected && !member.elected.roles.some((r) => r.toLowerCase() === role.toLowerCase())) member.elected.roles.push(role)
}
for (const member of electedByKey.values()) {
	if (member.elected?.roles.length) member.searchText += ` ${member.elected.roles.join(' ').toLowerCase()}`
}

export type FirstParliamentPerson = { name: string; member?: Member }
export type FirstParliamentCommittee = { slug: string; name: string; url: string; chair?: FirstParliamentPerson; viceChairs: FirstParliamentPerson[]; members: FirstParliamentPerson[]; jurisdiction?: string }

const person = (name?: string | null): FirstParliamentPerson | undefined => (name ? { name, member: findElected(name) } : undefined)

/** The First Parliament's officers, Secretariat heads and committees, each Member linked to their record. */
export function getFirstParliament() {
	const o = firstFile?.officers ?? {}
	return {
		captured: firstFile?.captured,
		source: o.source,
		speaker: person(o.speaker),
		deputySpeakers: (o.deputy_speakers ?? []).map((n) => person(n)!),
		floorLeader: person(o.floor_leader),
		deputyFloorLeaders: (o.deputy_floor_leaders ?? []).map((n) => person(n)!),
		secretaryGeneral: o.secretary_general ?? undefined,
		sergeantAtArms: o.sergeant_at_arms ?? undefined,
		cabinet: [...electedByKey.values()]
			.filter((m) => m.elected?.roles.some((r) => /chief minister|minister|director general|attorney general/i.test(r)))
			.map((m) => ({ member: m, roles: m.elected!.roles.filter((r) => /chief minister|minister|director general|attorney general/i.test(r)) }))
			.sort((a, b) => (/^BARMM Chief Minister/i.test(b.roles[0]!) ? 1 : 0) - (/^BARMM Chief Minister/i.test(a.roles[0]!) ? 1 : 0) || a.roles[0]!.localeCompare(b.roles[0]!)),
		committees: (firstFile?.committees ?? []).map((c): FirstParliamentCommittee => ({
			slug: c.slug,
			name: c.name,
			url: c.url,
			chair: person(c.chairperson),
			viceChairs: (c.vice_chairpersons ?? []).map((n) => person(n)!),
			members: (c.members ?? []).map((n) => person(n)!),
			jurisdiction: c.jurisdiction || undefined,
		})),
	}
}

/* ============================================================
   Authors who are not people

   Parliament credits some measures to "Government of the Day" rather than
   to any member — the government's own legislative agenda, filed as a
   body. Those measures had nowhere to go: they name an author the roster
   has never heard of, so they counted as uncredited and disappeared.

   Listing the phrase as an author of its own puts them somewhere true. It
   is kept out of the member counts and given its own group in the roster,
   because it is a standing arrangement, not a person who served a term.
   ============================================================ */

/** Exactly the labels Parliament uses. A new one is a deliberate addition. */
const INSTITUTIONAL_AUTHORS = ['Government of the Day']

export const INSTITUTION_KEY = 'institution'

function toInstitutionalMember(name: string): Member {
	// Credited as the author outright, not as a principal or a co-signatory:
	// the government files a measure as a body, so the distinction that means
	// something between two members means nothing here.
	const measures = getOfficialMeasuresForAuthor(name)
		.map(({ measure }) => {
			const captured = recordsByKey.get(`${measure.category}-${measure.number}`)
			return captured ? toMemberMeasure(captured, 'Author') : toOfficialMeasure(measure, 'Author')
		})
		.sort(byDate)

	// Registry records credit the same phrase, mostly on older acts.
	for (const credit of creditsByMember.get(matchKey(name)) ?? []) {
		if (!measures.some((measure) => measure.id === credit.record.id)) {
			measures.push(toMemberMeasure(credit.record, 'Author'))
		}
	}

	return {
		slug: toSlug(name),
		rosterName: name,
		displayName: name,
		initials: 'GD',
		termOfOffice: `${measures.length} measures credited`,
		isIncumbent: false,
		phases: [],
		parliamentsServed: [],
		parliamentKey: INSTITUTION_KEY,
		position: undefined,
		roleTitle: undefined,
		representation: undefined,
		gender: undefined,
		notes:
			'Parliament credits these measures to the Government of the Day rather than to a named member. They are counted here so they can be read, but they belong to no one on the roster.',
		measures: measures.sort(byDate),
		principalCount: 0,
		coAuthorCount: 0,
		bio: [],
		isInstitution: true,
		searchText: [name, ...measures.map((measure) => measure.title)].join(' ').toLowerCase(),
	}
}

const institutionalMembers = INSTITUTIONAL_AUTHORS.map(toInstitutionalMember).filter(
	(member) => member.measures.length > 0,
)

/** Everyone the roster lists, then the authors that are not people. */
const rosterAndInstitutions = [...allMembers, ...institutionalMembers]

const membersBySlug = new Map(rosterAndInstitutions.map((member) => [member.slug, member]))

function buildOptions(
	pick: (member: Member) => string[],
	sort?: (left: MemberFilterOption, right: MemberFilterOption) => number,
): MemberFilterOption[] {
	const tally = new Map<string, MemberFilterOption>()

	for (const member of allMembers) {
		for (const value of pick(member)) {
			if (!value) continue

			const existing = tally.get(value)
			if (existing) existing.count += 1
			else tally.set(value, { value, label: value, count: 1 })
		}
	}

	return Array.from(tally.values()).sort(
		sort ?? ((left, right) => right.count - left.count || left.label.localeCompare(right.label)),
	)
}

/** Groups the many one-off position strings into filterable roles. */
function roleBucket(member: Member): string[] {
	if (!member.roleTitle) return ['Member']

	const value = member.roleTitle.toLowerCase()
	const buckets: string[] = []

	if (value.includes('chief minister')) buckets.push('Chief Minister')
	if (value.includes('speaker')) buckets.push(value.includes('deputy') ? 'Deputy Speaker' : 'Speaker')
	if (value.includes('floor leader'))
		buckets.push(value.includes('deputy') ? 'Deputy Floor Leader' : 'Floor Leader')
	if (value.includes('minister') && !value.includes('chief minister')) buckets.push('Cabinet Minister')

	return buckets.length > 0 ? buckets : ['Member']
}

/**
 * The roster, without the measure lists — see `RosterMember`. Everything else
 * the grid filters on stays.
 */
export function getRosterDataset(): RosterDataset {
	const dataset = getMembersDataset()

	// The Transition Authority's roster only. The elected Parliament has its own
	// page, /members/elected, and listed here as well it was the same eighty
	// seats twice: so a newcomer stays off this roster, and a Member re-elected
	// from the Authority is listed under the last sitting they held in it.
	const members = dataset.members
		.filter((member) => member.phases.some((phase) => phase !== 'PARL1') || member.parliamentKey === INSTITUTION_KEY)
		.map(({ measures, bio: _bio, ...member }) => ({
			...member,
			parliamentKey:
				member.parliamentKey === 'PARL1'
					? member.phases
							.filter((phase) => phase !== 'PARL1')
							.sort((a, b) => (PARLIAMENT_ORDER.get(a) ?? -1) - (PARLIAMENT_ORDER.get(b) ?? -1))
							.at(-1)!
					: member.parliamentKey,
			measureCount: measures.length,
		}))

	return {
		...dataset,
		members,
		parliaments: dataset.parliaments
			.filter((parliament) => parliament.key !== 'PARL1')
			.map((parliament) => ({
				...parliament,
				count: members.filter((member) => member.parliamentKey === parliament.key).length,
			})),
		stats: {
			...dataset.stats,
			total: members.filter((member) => member.parliamentKey !== INSTITUTION_KEY).length,
		},
	}
}

export function getMembersDataset(): MembersDataset {
	const creditedIds = new Set(
		allMembers.flatMap((member) => member.measures.map((measure) => measure.id)),
	)
	const credited = allMembers.flatMap((member) => member.measures)
	const creditedActs = new Set(
		credited.filter((measure) => measure.category === 'acts').map((measure) => measure.id),
	).size
	const creditedBills = new Set(
		credited.filter((measure) => measure.category === 'bills').map((measure) => measure.id),
	).size
	const measuresTotal = getAllRecords().length

	const official = getOfficialMeasuresMeta()

	return {
		members: rosterAndInstitutions,
		generatedAt: registryGeneratedAt,
		// Most recent sitting first — the current parliament is what people
		// come looking for. The institutional authors close the list, under a
		// heading of their own so they are never read as members.
		parliaments: [
			...[...PARLIAMENTS].reverse().map((entry) => ({
				...entry,
				count: allMembers.filter((member) => member.parliamentKey === entry.key).length,
			})),
			{
				key: INSTITUTION_KEY,
				label: 'Government of the Day',
				description: 'Measures Parliament credits to the government rather than to a member',
				count: institutionalMembers.length,
			},
		].filter((entry) => entry.count > 0),
		roles: buildOptions(roleBucket),
		representations: buildOptions((member) =>
			member.representation ? [member.representation] : [],
		),
		stats: {
			total: allMembers.length,
			incumbent: allMembers.filter((member) => member.isIncumbent).length,
			withMeasures: allMembers.filter((member) => member.measures.length > 0).length,
			measuresCredited: creditedIds.size,
			measuresTotal,
			creditedActs,
			creditedBills,
		},
		coverageNote: `The roster is complete. Parliament's indexes name an author on every act, bill and resolution they list, and this reads them: ${creditedIds.size} of the ${measuresTotal} measures here name at least one person on the roster. The rest are credited to the Government of the Day alone, or to names the roster does not hold.`,
		knownGaps: [
			`Bill authorship comes from Parliament's bills index, which names an author on all ${official.byCategory.bills ?? 0} bills it lists, and every one of them has a record here. ${creditedBills} name a member of the roster; the other ${(official.byCategory.bills ?? 0) - creditedBills} name no one on the roster — almost all of them are credited to the Government of the Day alone.`,
			`Act authorship comes from Parliament's acts index, which names authors for every act: ${creditedActs} of the ${getAllRecords().filter((record) => record.category === 'acts').length} acts name a member of the roster, and the rest name no one on the roster — almost all of them are credited to the Government of the Day alone.`,
			'Measures Parliament credits to the “Government of the Day” are listed under that name rather than dropped, since they belong to no member. A measure credited to a committee still appears on no profile.',
			`Parliament publishes a biography for ${allMembers.filter((member) => member.phases.some((phase) => phase !== 'PARL1') && member.bio.length > 0).length} of the ${allMembers.filter((member) => member.phases.some((phase) => phase !== 'PARL1')).length} members of the Transition Authority; the rest have an empty profile tab on their own official page, and nothing is written here about them that they did not publish. The ${allMembers.filter((member) => member.phases.length === 1 && member.phases[0] === 'PARL1').length} Members first elected in 2026 are described from cited news and official sources instead.`,
			`Attendance and named votes come from the ${getJournals().length} plenary journals Parliament has published, which stop at March 2023. Committee seats shown for the Transition Authority are its last rosters, as the committee pages listed them before the First Parliament.`,
		],
	}
}

/** The 80 Members of the first elected Parliament. */
export function getElectedMembers(): Array<Member & { elected: ElectedSeat }> {
	return allMembers.filter((member): member is Member & { elected: ElectedSeat } => Boolean(member.elected))
}

export function getMember(slug: string): Member | undefined {
	return membersBySlug.get(slug)
}

export function getMemberSlugs(): string[] {
	// Institutional authors get a page too — measures credited to them have
	// to lead somewhere.
	return rosterAndInstitutions.map((member) => member.slug)
}

/** Members credited on a measure — lets a record link back to people. */
export function getMembersForRecord(recordId: string): Array<{ member: Member; role: MemberRole }> {
	return allMembers
		.flatMap((member) => {
			const measure = member.measures.find((entry) => entry.id === recordId)
			return measure ? [{ member, role: measure.role }] : []
		})
		.sort((left, right) => left.member.rosterName.localeCompare(right.member.rosterName))
}
