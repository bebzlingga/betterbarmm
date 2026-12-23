/* No imports: the forms that post a grievance run in the browser and take these from `@betterbarmm/db/grievances`. */

/* ---- Public grievances ---------------------------------------------------
   The board in the Grievances workspace, the review queue in the admin. The
   table and its rules are packages/db/migrations/0009_grievances.sql. */

/** What the poster says they have: the form reads "Hi, I have a …" (user decision). */
export const GRIEVANCE_KINDS = [
	{ value: 'complaint', label: 'complaint', article: 'a' },
	{ value: 'concern', label: 'concern', article: 'a' },
	{ value: 'request', label: 'request', article: 'a' },
	{ value: 'report', label: 'report', article: 'a' },
	// Somewhere to let it out (user decision: "include like ranting"); an editor still reads it first.
	{ value: 'rant', label: 'rant', article: 'a' },
] as const

export type GrievanceKind = (typeof GRIEVANCE_KINDS)[number]['value']

/** What a grievance is about, in the order the form offers them. */
export const GRIEVANCE_CATEGORIES = [
	{ value: 'roads', label: 'Roads and bridges', note: 'Damaged, flooded or unfinished roads, bridges and drainage' },
	{ value: 'water', label: 'Water', note: 'No water, dirty water, broken systems' },
	{ value: 'power', label: 'Electricity', note: 'Outages, no connection, unsafe lines' },
	{ value: 'health', label: 'Health', note: 'Clinics, hospitals, doctors, medicine' },
	{ value: 'education', label: 'Schools', note: 'Classrooms, teachers, supplies' },
	{ value: 'social', label: 'Social welfare', note: 'Aid, pensions, displaced families' },
	{ value: 'peace', label: 'Peace and safety', note: 'Conflict, crime, policing' },
	{ value: 'environment', label: 'Environment', note: 'Waste, flooding, logging, pollution' },
	{ value: 'transport', label: 'Transport', note: 'Ports, fares, terminals, routes' },
	{ value: 'services', label: 'Government services', note: 'Permits, documents, offices that do not answer' },
	// Inside the offices themselves (user decision: "delayed in salary, etc. concern on offices").
	{ value: 'pay', label: 'Salaries and pay', note: 'Delayed salaries, unpaid allowances, honoraria and benefits, contract workers not paid' },
	{ value: 'workplace', label: 'Work in government', note: 'Job orders and contracts, hiring, working conditions in an office' },
	{ value: 'conduct', label: 'Office conduct', note: 'Staff absent, rude or asking for money; fixers; red tape' },
	{ value: 'corruption', label: 'Misuse of funds', note: 'Ghost projects, overpricing, missing money' },
	{ value: 'other', label: 'Something else', note: '' },
] as const

export type GrievanceCategory = (typeof GRIEVANCE_CATEGORIES)[number]['value']

/** Who is posting. */
export const GRIEVANCE_POSTERS = [
	{ value: 'resident', label: 'A resident' },
	{ value: 'employee', label: 'A government employee' },
	{ value: 'contract', label: 'A job order or contract worker' },
	{ value: 'worker', label: 'A worker' },
	{ value: 'student', label: 'A student' },
	{ value: 'business', label: 'A business owner' },
	{ value: 'official', label: 'A local official' },
	{ value: 'other', label: 'Someone else' },
] as const

export type GrievancePoster = (typeof GRIEVANCE_POSTERS)[number]['value']

/** Where a grievance is, in order. BetterBARMM resolves nothing (user decision): it collects what people say, sums it up and
    forwards it to the office responsible. `new` and `declined` never reach the board. */
export const GRIEVANCE_STATUSES = [
	{ value: 'new', label: 'Awaiting review', note: 'Filed; an editor has not read it yet', public: false },
	{ value: 'declined', label: 'Declined', note: 'Not put on the board', public: false },
	{ value: 'open', label: 'Collecting', note: 'On the board, gathering “me too”s and comments', public: true },
	{ value: 'summarized', label: 'Summarized', note: 'What people said, put together for the office', public: true },
	{ value: 'forwarded', label: 'Forwarded', note: 'Sent to the office responsible', public: true },
	{ value: 'closed', label: 'Closed', note: 'No longer collecting: a repeat, or taken back by the person who filed it', public: true },
] as const

export type GrievanceStatus = (typeof GRIEVANCE_STATUSES)[number]['value']

/** On the board and still taking votes: everything but closed. */
export const ACTIVE_STATUSES: GrievanceStatus[] = ['open', 'summarized', 'forwarded']
export const PUBLIC_STATUSES: GrievanceStatus[] = [...ACTIVE_STATUSES, 'closed']

export const grievanceCategoryLabel = (value: string) => GRIEVANCE_CATEGORIES.find((c) => c.value === value)?.label ?? value
export const grievancePosterLabel = (value: string) => GRIEVANCE_POSTERS.find((p) => p.value === value)?.label ?? value
export const grievanceStatusLabel = (value: string) => GRIEVANCE_STATUSES.find((s) => s.value === value)?.label ?? value

/** A grievance as the public may see it: no contact detail. */
export type Grievance = {
	id: string
	ref: number
	kind: GrievanceKind
	title: string
	details: string
	category: GrievanceCategory
	office: string | null
	office_name: string | null
	area: string | null
	town: string | null
	town_name: string | null
	poster: GrievancePoster
	public_name: string
	status: GrievanceStatus
	duplicate_of: string | null
	votes: number
	/** How many different municipalities and cities its "me too"s name. */
	places: number
	comments: number
	reviewed_at: string | null
	forwarded_at: string | null
	updated_at: string
	created_at: string
}

/** A grievance as an editor sees it. */
export type GrievanceReview = Grievance & { contact: string | null; reviewed_by_email: string }

export type GrievanceEvent = {
	id: string
	grievance_id: string
	kind: 'status' | 'reply'
	status: GrievanceStatus | null
	body: string
	author_name: string
	official: boolean
	created_at: string
}

export type GrievanceComment = {
	id: string
	grievance_id: string
	body: string
	public_name: string
	status: 'new' | 'approved' | 'hidden'
	created_at: string
}

/** The columns the anon key may read. `*` would ask for the contact detail, which it may not. */
export const PUBLIC_GRIEVANCE_COLUMNS =
	'id,ref,kind,title,details,category,office,office_name,area,town,town_name,poster,public_name,status,duplicate_of,votes,places,comments,reviewed_at,forwarded_at,updated_at,created_at'
export const PUBLIC_COMMENT_COLUMNS = 'id,grievance_id,body,public_name,status,created_at'

/** The photos a grievance carries, at most this many: the storage rules hold the same limit. */
export const GRIEVANCE_PHOTO_LIMIT = 3
export const GRIEVANCE_PHOTO_BUCKET = 'grievance-photos'
