import { createClient } from '@supabase/supabase-js'

export * from './collections'
export * from './updates'

/** The workspaces an explainer can belong to — the same ones the site is split into. */
export const EXPLAINER_CATEGORIES = [
	{ value: 'legislation', label: 'Legislation' },
	{ value: 'budget', label: 'Budget' },
	{ value: 'election', label: 'Election' },
	{ value: 'lgu', label: 'Local government' },
	{ value: 'travel', label: 'Travel' },
	{ value: 'transparency', label: 'Transparency' },
	{ value: 'general', label: 'General' },
] as const

export type ExplainerCategory = (typeof EXPLAINER_CATEGORIES)[number]['value']

export const categoryLabel = (value: string) =>
	EXPLAINER_CATEGORIES.find((category) => category.value === value)?.label ?? value

export type Explainer = {
	id: string
	slug: string
	title: string
	summary: string
	/** Markdown. */
	body: string
	category: ExplainerCategory
	tags: string[]
	status: 'draft' | 'published'
	published_at: string | null
	created_at: string
	updated_at: string
}

export type RecordRow = {
	workspace: string
	collection: string
	key: string
	data: Record<string, unknown>
	position: number
	updated_at: string
}

export type Revision = {
	id: number
	entity: 'record' | 'explainer'
	workspace: string | null
	collection: string | null
	key: string | null
	explainer_id: string | null
	title: string
	action: 'insert' | 'update' | 'delete'
	/** The whole row before the change; null for an insert. */
	before: Record<string, unknown> | null
	/** The whole row after the change; null for a delete. */
	after: Record<string, unknown> | null
	changed_by_email: string
	changed_at: string
}

export type Profile = {
	id: string
	email: string
	name: string
	role: 'admin' | 'editor' | 'viewer'
	/** May approve social posts (admins always may). */
	can_approve_posts?: boolean
	created_at: string
}

export type Report = {
	id: string
	page_url: string
	message: string
	contact: string | null
	status: 'new' | 'fixed' | 'dismissed'
	resolution: string
	resolved_by_email: string
	resolved_at: string | null
	created_at: string
}

export * from './needs'
import { PUBLIC_NEED_COLUMNS, type SchoolNeed } from './needs'

export type SocialStatus = 'draft' | 'in_review' | 'scheduled' | 'posted' | 'failed'

export type SocialPost = {
	id: string
	body: string
	link: string | null
	image_path: string | null
	platforms: string[]
	status: SocialStatus
	scheduled_at: string | null
	author_id: string | null
	author_email: string
	reviewer_id: string | null
	reviewer_email: string
	review_note: string
	results: Record<string, { id?: string; url?: string; error?: string }>
	submitted_at: string | null
	decided_at: string | null
	posted_at: string | null
	created_at: string
	updated_at: string
}

/** Lowercase, hyphenated, ASCII — what the explainers table accepts as a slug. */
export const slugify = (value: string) =>
	value
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')

export const hasSupabaseEnv = () =>
	Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)

/**
 * A read-only client for public pages. It carries no session, so row-level
 * security limits it to what anyone may see — published explainers and records.
 * Returns null when the project's keys are not configured, so a page can show
 * an empty state instead of failing the build.
 */
export function createPublicClient() {
	if (!hasSupabaseEnv()) return null
	return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
		auth: { persistSession: false },
	})
}

/** Published explainers, newest first. */
export async function listPublishedExplainers(): Promise<Explainer[]> {
	const db = createPublicClient()
	if (!db) return []
	const { data, error } = await db
		.from('explainers')
		.select('*')
		.eq('status', 'published')
		.order('published_at', { ascending: false })
	if (error) throw new Error(`Could not load explainers: ${error.message}`)
	return (data ?? []) as Explainer[]
}

export async function getPublishedExplainer(slug: string): Promise<Explainer | null> {
	const db = createPublicClient()
	if (!db) return null
	const { data, error } = await db
		.from('explainers')
		.select('*')
		.eq('status', 'published')
		.eq('slug', slug)
		.maybeSingle()
	if (error) throw new Error(`Could not load explainer: ${error.message}`)
	return (data as Explainer | null) ?? null
}

/**
 * Approved and met needs, newest first, for one school or all. Returns an
 * empty list while the project's keys are not configured or the table has
 * not been made yet, so a page can show its empty state instead of failing.
 */
export async function listSchoolNeeds(opts: { school?: string; limit?: number } = {}): Promise<SchoolNeed[]> {
	const db = createPublicClient()
	if (!db) return []
	let query = db.from('school_needs').select(PUBLIC_NEED_COLUMNS).in('status', ['approved', 'met'])
	if (opts.school) query = query.eq('school_id', opts.school)
	const { data, error } = await query.order('created_at', { ascending: false }).limit(opts.limit ?? 500)
	if (error) return []
	return (data ?? []) as unknown as SchoolNeed[]
}
export { getAnalytics, type AnalyticsReport, type Tally } from './analytics'

export * from './grievances'
import { GRIEVANCE_PHOTO_BUCKET, PUBLIC_COMMENT_COLUMNS, PUBLIC_GRIEVANCE_COLUMNS, PUBLIC_STATUSES, type Grievance, type GrievanceComment, type GrievanceEvent } from './grievances'

/**
 * Every grievance on the board, newest first. Empty while the project's keys are not configured or
 * 0009_grievances.sql has not been run, so a page shows its empty state instead of failing.
 */
export async function listGrievances(limit = 2000): Promise<Grievance[]> {
	const db = createPublicClient()
	if (!db) return []
	const { data, error } = await db.from('grievances').select(PUBLIC_GRIEVANCE_COLUMNS).in('status', PUBLIC_STATUSES).order('created_at', { ascending: false }).limit(limit)
	if (error) return []
	return (data ?? []) as unknown as Grievance[]
}

/** One grievance by its number, with its timeline, approved comments and photos (links good for an hour). */
export async function getGrievance(ref: number): Promise<{ grievance: Grievance; events: GrievanceEvent[]; comments: GrievanceComment[]; photos: string[] } | null> {
	const db = createPublicClient()
	if (!db || !Number.isInteger(ref)) return null
	const { data, error } = await db.from('grievances').select(PUBLIC_GRIEVANCE_COLUMNS).eq('ref', ref).in('status', PUBLIC_STATUSES).maybeSingle()
	if (error || !data) return null
	const grievance = data as unknown as Grievance
	const [events, comments, photos] = await Promise.all([
		db.from('grievance_events').select('*').eq('grievance_id', grievance.id).order('created_at'),
		db.from('grievance_comments').select(PUBLIC_COMMENT_COLUMNS).eq('grievance_id', grievance.id).eq('status', 'approved').order('created_at'),
		grievancePhotos(db, grievance.id),
	])
	return { grievance, events: (events.data ?? []) as GrievanceEvent[], comments: (comments.data ?? []) as unknown as GrievanceComment[], photos }
}

/** A grievance's photos as links good for an hour: none where storage is not set up or the rules hide them. */
export async function grievancePhotos(db: NonNullable<ReturnType<typeof createPublicClient>>, id: string): Promise<string[]> {
	try {
		const { data: files } = await db.storage.from(GRIEVANCE_PHOTO_BUCKET).list(id)
		const paths = (files ?? []).filter((f) => f.name && !f.name.startsWith('.')).map((f) => `${id}/${f.name}`)
		if (!paths.length) return []
		const { data } = await db.storage.from(GRIEVANCE_PHOTO_BUCKET).createSignedUrls(paths, 3600)
		return (data ?? []).map((d) => d.signedUrl).filter(Boolean) as string[]
	} catch {
		return []
	}
}

/** Every timeline entry on the board, for response times. */
export async function listGrievanceEvents(): Promise<GrievanceEvent[]> {
	const db = createPublicClient()
	if (!db) return []
	const { data, error } = await db.from('grievance_events').select('*').order('created_at').limit(10000)
	return error ? [] : ((data ?? []) as GrievanceEvent[])
}
