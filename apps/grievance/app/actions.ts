'use server'

import { randomUUID } from 'node:crypto'
import { GRIEVANCE_CATEGORIES, GRIEVANCE_KINDS, GRIEVANCE_PHOTO_BUCKET, GRIEVANCE_PHOTO_LIMIT, GRIEVANCE_POSTERS, createPublicClient } from '@betterbarmm/db'
import { revalidatePath } from 'next/cache'
import { AREAS, officeBySlug } from './_lib/where'
import { ensureVoter } from './_lib/voter'

export type FormState = { ok: boolean; error: string | null; note?: string }

const SORRY = 'It could not be saved just now. Try again in a minute, or email support@betterbarmm.com.'

/** The two bot checks every form here carries: a field people never see, and a form filled faster than anyone reads it. */
const isBot = (form: FormData) => Boolean(String(form.get('website') ?? '')) || Date.now() - Number(form.get('started') ?? 0) < 4000

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const PHOTO_MAX = 5 * 1024 * 1024

/** File a grievance, and its photos. The table takes new ones from anyone; an editor approves each before it shows. */
export async function fileGrievance(_prev: FormState, form: FormData): Promise<FormState> {
	if (isBot(form)) return { ok: true, error: null }
	const text = (k: string) => String(form.get(k) ?? '').trim()

	const kind = GRIEVANCE_KINDS.some((k) => k.value === text('kind')) ? text('kind') : 'concern'
	const category = text('category')
	if (!GRIEVANCE_CATEGORIES.some((c) => c.value === category)) return { ok: false, error: 'Choose what it is about.' }
	// Who is writing is optional in the short form: a resident unless they say otherwise.
	const poster = GRIEVANCE_POSTERS.some((p) => p.value === text('poster')) ? text('poster') : 'resident'
	const details = text('details')
	if (details.length < 30) return { ok: false, error: 'Say a little more about what happened: what is wrong, since when, and who it affects.' }
	if (details.length > 4000) return { ok: false, error: 'Please keep it under 4,000 characters.' }
	// Typed after "In short,", so it can start in lower case: the board shows it as a heading.
	const title = text('title').replace(/^\p{Ll}/u, (c) => c.toUpperCase())
	if (title.length < 8 || title.length > 140) return { ok: false, error: 'Say what is wrong in a short line, between 8 and 140 characters.' }

	const area = AREAS.find((a) => a.slug === text('area'))
	const town = area?.towns.find((t) => t.slug === text('town'))
	const office = officeBySlug.get(text('office'))
	const photos = form
		.getAll('photos')
		.filter((f): f is File => f instanceof File && f.size > 0)
		.slice(0, GRIEVANCE_PHOTO_LIMIT)
	if (photos.some((f) => !PHOTO_TYPES.includes(f.type))) return { ok: false, error: 'Photos must be JPEG, PNG or WebP pictures.' }
	if (photos.some((f) => f.size > PHOTO_MAX)) return { ok: false, error: 'Each photo must be under 5 MB.' }

	const db = createPublicClient()
	if (!db) return { ok: false, error: 'Filing is not switched on yet. Email support@betterbarmm.com with what is wrong and where.' }
	// The id is made here so the photos can be filed under it in the same request.
	const id = randomUUID()
	const { error } = await db.from('grievances').insert({
		id,
		kind,
		title,
		details,
		category,
		poster,
		office: office?.slug ?? null,
		office_name: office?.name ?? null,
		area: area?.slug ?? null,
		town: town?.slug ?? null,
		town_name: town?.name ?? null,
		public_name: text('public_name').slice(0, 60),
		contact: text('contact').slice(0, 200) || null,
	})
	if (error) return { ok: false, error: SORRY }

	let failed = 0
	for (const [i, photo] of photos.entries()) {
		const ext = photo.type === 'image/png' ? 'png' : photo.type === 'image/webp' ? 'webp' : 'jpg'
		const { error: upload } = await db.storage.from(GRIEVANCE_PHOTO_BUCKET).upload(`${id}/${i + 1}-${randomUUID().slice(0, 8)}.${ext}`, photo, { contentType: photo.type })
		if (upload) failed++
	}
	return { ok: true, error: null, note: failed ? `It was filed, but ${failed === 1 ? 'a photo' : `${failed} photos`} could not be sent. You can email ${failed === 1 ? 'it' : 'them'} to support@betterbarmm.com.` : undefined }
}

/** Say "me too" on a grievance (`on`), or take it back. One a browser. `place` is "province/municipality", if they give one. */
export async function vote(id: string, on: boolean, place?: string): Promise<{ votes: number; voted: boolean } | { error: string }> {
	const db = createPublicClient()
	if (!db) return { error: 'Voting is not switched on yet.' }
	const [area, town] = String(place ?? '').split('/')
	const known = AREAS.find((a) => a.slug === area)?.towns.some((t) => t.slug === town)
	const voter = await ensureVoter()
	const { data, error } = await db.rpc('grievance_vote', { p_id: id, p_voter: voter, p_on: on === true, ...(known ? { p_area: area, p_town: town } : {}) })
	if (error) return { error: /too many/.test(error.message) ? 'Too many votes on this one just now. Try again in a minute.' : /not open/.test(error.message) ? 'This grievance is no longer taking votes.' : 'Your vote could not be counted just now.' }
	const row = (data as { votes: number; voted: boolean }[])[0]!
	revalidatePath('/', 'layout')
	return row
}

/** Comment on a grievance. It waits for an editor, as grievances do. */
export async function postComment(_prev: FormState, form: FormData): Promise<FormState> {
	if (isBot(form)) return { ok: true, error: null }
	const body = String(form.get('body') ?? '').trim()
	if (body.length < 2) return { ok: false, error: 'Write a comment first.' }
	if (body.length > 2000) return { ok: false, error: 'Please keep it under 2,000 characters.' }
	const db = createPublicClient()
	if (!db) return { ok: false, error: 'Comments are not switched on yet.' }
	const { error } = await db.from('grievance_comments').insert({
		grievance_id: String(form.get('grievance') ?? ''),
		body,
		public_name: String(form.get('public_name') ?? '').trim().slice(0, 60),
	})
	if (error) return { ok: false, error: SORRY }
	return { ok: true, error: null }
}
