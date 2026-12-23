'use client'

import { GRIEVANCE_CATEGORIES, GRIEVANCE_KINDS, GRIEVANCE_PHOTO_LIMIT, GRIEVANCE_POSTERS } from '@betterbarmm/db/grievances'
import { ArrowFatUpIcon, CameraIcon, CaretDownIcon, CheckCircleIcon, PaperPlaneRightIcon, XIcon } from '@phosphor-icons/react'
import Link from 'next/link'
import { startTransition, useActionState, useEffect, useMemo, useState } from 'react'
import { fileGrievance, type FormState } from '../actions'
import { OfficePicker, type PickerOffice } from './office-picker'

/* ============================================================
   Filing, as a message you finish (user decision: "its like typing
   it… Hi, I have ____"): one sentence at a time, each blank a
   dropdown or a line set in the sentence itself, the way a person
   would say it. Only what is needed is asked; who you are and how to
   reach you are optional, and said last.

   Photos are redrawn in the browser before they are sent, at most
   1600px on a side: that drops the location and camera details a
   phone writes into the file, and makes them small enough to send on
   a slow connection.
   ============================================================ */

type Area = { slug: string; name: string; towns: { slug: string; name: string }[] }
type Office = PickerOffice
type Existing = { ref: number; title: string; votes: number; status: string }
type Photo = { file: File; url: string }

/** A blank in the sentence: underlined, in the accent, as wide as what it holds. */
const BLANK =
	'appearance-none bg-transparent leading-[1.25] py-0 border-0 border-b-2 border-dashed border-[color-mix(in_srgb,var(--ink)_28%,transparent)] px-1 pb-0.5 font-semibold text-[var(--accent)] outline-none transition [field-sizing:content] focus:border-solid focus:border-[var(--ink-2)] placeholder:font-normal placeholder:text-[color-mix(in_srgb,var(--accent)_85%,transparent)] disabled:opacity-50'

function Choice({ name, value, onChange, children, label, required = false, disabled = false }: { name: string; value: string; onChange: (v: string) => void; children: React.ReactNode; label: string; required?: boolean; disabled?: boolean }) {
	return (
		<span className='relative inline-flex items-baseline'>
			<select name={name} value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} required={required} disabled={disabled} className={`${BLANK} cursor-pointer pr-6`}>
				{children}
			</select>
			<CaretDownIcon size={14} weight='bold' className='pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 text-[var(--accent)]' aria-hidden='true' />
		</span>
	)
}

/** Words too common to say two titles are about the same thing. */
const STOP = new Set('the a an of in on at to for and or no not is are was has have our my road'.split(' '))
const words = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w))

/** A photo redrawn at most 1600px on a side, as a JPEG: no location or camera details survive the canvas. */
async function redraw(file: File): Promise<File> {
	const bitmap = await createImageBitmap(file)
	const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
	const canvas = document.createElement('canvas')
	canvas.width = Math.round(bitmap.width * scale)
	canvas.height = Math.round(bitmap.height * scale)
	canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
	const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('redraw'))), 'image/jpeg', 0.85))
	return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' })
}

export function GrievanceForm({ areas, offices, existing }: { areas: Area[]; offices: Office[]; existing: Existing[] }) {
	const [state, action, pending] = useActionState<FormState, FormData>(fileGrievance, { ok: false, error: null })
	const [started] = useState(() => Date.now())
	const [kind, setKind] = useState('complaint')
	const [category, setCategory] = useState('')
	const [area, setArea] = useState('')
	const [town, setTown] = useState('')
	const [office, setOffice] = useState('')
	const [poster, setPoster] = useState('resident')
	const [title, setTitle] = useState('')
	const [photos, setPhotos] = useState<Photo[]>([])
	const [photoError, setPhotoError] = useState<string | null>(null)
	const towns = areas.find((a) => a.slug === area)?.towns ?? []
	const kindWord = GRIEVANCE_KINDS.find((k) => k.value === kind)?.label ?? 'concern'

	// Let go of the previews' memory when they leave.
	useEffect(() => () => photos.forEach((p) => URL.revokeObjectURL(p.url)), [photos])

	// Grievances already on the board that share two or more words with the line: "me too" one instead of filing it twice.
	const similar = useMemo(() => {
		const mine = new Set(words(title))
		if (mine.size < 2) return []
		return existing
			.map((e) => ({ e, shared: words(e.title).filter((w) => mine.has(w)).length }))
			.filter((x) => x.shared >= 2)
			.sort((a, b) => b.shared - a.shared || b.e.votes - a.e.votes)
			.slice(0, 3)
			.map((x) => x.e)
	}, [title, existing])

	const addPhotos = async (files: FileList | null) => {
		setPhotoError(null)
		const room = GRIEVANCE_PHOTO_LIMIT - photos.length
		const picked = [...(files ?? [])].filter((f) => f.type.startsWith('image/')).slice(0, room)
		if ((files?.length ?? 0) > room) setPhotoError(`Up to ${GRIEVANCE_PHOTO_LIMIT} photos.`)
		const ready: Photo[] = []
		for (const f of picked) {
			try {
				const file = await redraw(f)
				ready.push({ file, url: URL.createObjectURL(file) })
			} catch {
				setPhotoError('One photo could not be read. Try a JPEG or PNG.')
			}
		}
		setPhotos((p) => [...p, ...ready])
	}

	const submit = (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault()
		const data = new FormData(e.currentTarget)
		for (const p of photos) data.append('photos', p.file)
		startTransition(() => action(data))
	}

	if (state.ok)
		return (
			<div className='text-center'>
				<CheckCircleIcon size={56} weight='fill' className='mx-auto text-[#2f855a]' aria-hidden='true' />
				<p className='mt-5 font-[family-name:var(--font-display)] text-[clamp(1.5rem,3vw,2rem)] font-extrabold leading-tight text-[var(--ink)]'>Thank you. Your {kindWord} is with our editors.</p>
				<p className='mx-auto mt-3 max-w-lg text-[0.9375rem] leading-7 text-[var(--ink-2)]'>
					Once an editor has read it, it goes on the board, where others with the same problem can find it and say “me too”. We then sum up what people say and forward it to the office responsible.
				</p>
				{state.note ? <p className='mx-auto mt-3 max-w-lg text-[0.875rem] font-semibold text-[var(--accent)]'>{state.note}</p> : null}
				<Link href='/' className='dv-btn mt-7 bg-[var(--accent-fill)] text-white'>
					Back to the board
				</Link>
			</div>
		)

	return (
		<form onSubmit={submit} className='text-[clamp(1rem,1.35vw,1.125rem)] leading-[2] text-[var(--ink)]'>
			<input type='hidden' name='started' value={started} />
			<input type='text' name='website' tabIndex={-1} autoComplete='off' className='absolute -left-[9999px]' aria-hidden='true' />

			{/* The message on the left, the photos on the right (user decision). */}
			<div className='grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14'>
				<div className='min-w-0'>
					{/* ---- Hi, I have a … about … in … ---- */}
					<p>
						Hi, I have a{' '}
						<Choice name='kind' value={kind} onChange={setKind} label='What you have'>
							{GRIEVANCE_KINDS.map((k) => (
								<option key={k.value} value={k.value}>
									{k.label}
								</option>
							))}
						</Choice>{' '}
						about{' '}
						<Choice name='category' value={category} onChange={setCategory} label='What it is about' required>
							<option value='' disabled>
								something
							</option>
							{GRIEVANCE_CATEGORIES.map((c) => (
								<option key={c.value} value={c.value}>
									{c.label.toLowerCase()}
								</option>
							))}
						</Choice>{' '}
						in{' '}
						{/* Where, and optional (user decision): a province or city, then its town; or not a place at all,
						    a government office (then which one) or the whole region. The last blank keeps its full stop. */}
						<span className='whitespace-nowrap'>
							<Choice
								name='area'
								value={area}
								onChange={(v) => {
									setArea(v)
									setTown('')
								}}
								label='Where (optional)'
							>
								<option value=''>my area</option>
								<optgroup label='A province or city'>
									{areas.map((a) => (
										<option key={a.slug} value={a.slug}>
											{a.name}
										</option>
									))}
								</optgroup>
								<optgroup label='Not a place'>
									<option value='office'>a government office</option>
									<option value='region'>the whole region</option>
								</optgroup>
							</Choice>
							{towns.length || area === 'office' ? ',' : '.'}
						</span>
						{towns.length ? (
							<>
								{' '}
								<span className='whitespace-nowrap'>
									<Choice name='town' value={town} onChange={setTown} label='Municipality (optional)'>
										<option value=''>my town</option>
										{towns.map((t) => (
											<option key={t.slug} value={t.slug}>
												{t.name}
											</option>
										))}
									</Choice>
									.
								</span>
							</>
						) : null}
						{area === 'office' ? (
							<>
								{' '}
								<span className='whitespace-nowrap'>
									<OfficePicker name='office' offices={offices} value={office} onChange={setOffice} placeholder='which one?' label='Which office' />
									.
								</span>
							</>
						) : null}
					</p>

					{/* ---- In short ---- */}
					<p className='mt-2'>
						In short,{' '}
						<input
							name='title'
							required
							minLength={8}
							maxLength={140}
							value={title}
							onChange={(e) => setTitle(e.target.value)}
							placeholder='the bridge to our barangay has been washed out since June'
							aria-label='In short, what is wrong'
							className={`${BLANK} w-full min-w-[12ch] sm:w-auto sm:max-w-full`}
						/>
						.
					</p>

					{similar.length ? (
						<div className='my-4 rounded-2xl bg-[var(--paper-2)] p-4'>
							<p className='font-semibold text-[var(--ink)]'>Is it one of these? Say “me too” on it instead, so the people it affects stand together.</p>
							<ul className='mt-2 grid gap-1.5'>
								{similar.map((s) => (
									<li key={s.ref}>
										<Link href={`/g/${s.ref}`} target='_blank' className='flex items-center gap-3 text-[var(--ink-2)] hover:text-[var(--accent)]'>
											<span className='num inline-flex w-10 shrink-0 items-center gap-1 font-bold'>
												<ArrowFatUpIcon size={13} weight='bold' aria-hidden='true' />
												{s.votes}
											</span>
											<span className='min-w-0 flex-1 truncate'>
												#{s.ref} {s.title}
											</span>
										</Link>
									</li>
								))}
							</ul>
						</div>
					) : null}

					{/* ---- What happened ---- */}
					<p className='mt-2'>
						Here is what happened:{' '}
						{/* A blank like the others (user decision: "make it dynamic"): no box, it grows with what is written. */}
						<textarea
							name='details'
							required
							minLength={30}
							maxLength={4000}
							rows={1}
							placeholder='since when, who it affects, what you have tried, and what you want done'
							aria-label='What happened'
							onInput={(e) => {
								// For a browser without field-sizing: grow to fit.
								const t = e.currentTarget
								t.style.height = 'auto'
								t.style.height = `${t.scrollHeight}px`
							}}
							className={`${BLANK} mt-1 block min-h-[1.25em] w-full resize-none overflow-hidden font-medium leading-[1.7]`}
						/>
					</p>

					{area === 'office' ? null : (
						<>
							{/* ---- Who should fix it ---- */}
							<p className='mt-6'>
								I think{' '}
								<OfficePicker name='office' offices={offices} value={office} onChange={setOffice} placeholder='I’m not sure who' label='The office that should fix it' />{' '}
								should fix it.
							</p>
						</>
					)}

					{/* ---- Who you are, all optional ---- */}
					<p className='mt-2'>
						I’m{' '}
						<Choice name='poster' value={poster} onChange={setPoster} label='Who you are'>
							{GRIEVANCE_POSTERS.map((p) => (
								<option key={p.value} value={p.value}>
									{p.label.toLowerCase()}
								</option>
							))}
						</Choice>
						. You can call me{' '}
						<input name='public_name' maxLength={60} placeholder='Anonymous' aria-label='Your name, shown with it (optional)' className={`${BLANK} min-w-[9ch]`} />
						, and reach me privately at{' '}
						<input name='contact' maxLength={200} placeholder='a phone or email' aria-label='How to reach you, only editors see it (optional)' className={`${BLANK} min-w-[14ch]`} />
						.
					</p>

				</div>
				{/* ---- Photos, as a section of their own beside the message (user decision) ---- */}
				<aside className='lg:sticky lg:top-6 lg:self-start'>
					<p className='font-[family-name:var(--font-display)] text-[1rem] font-bold leading-snug text-[var(--ink)]'>Attach photos</p>
					<p className='mt-1 text-[0.8125rem] leading-6 text-[var(--ink-3)]'>Optional, up to {GRIEVANCE_PHOTO_LIMIT}. Show the problem itself: no faces of private people, children or plate numbers. Location details are removed before they are sent.</p>
					{photos.length < GRIEVANCE_PHOTO_LIMIT ? (
						<label
							onDragOver={(e) => e.preventDefault()}
							onDrop={(e) => {
								e.preventDefault()
								addPhotos(e.dataTransfer.files)
							}}
							className='mt-4 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[var(--dv-r)] border-2 border-dashed border-[var(--rule)] px-6 py-8 text-center text-[var(--ink-3)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]'
						>
							<CameraIcon size={30} weight='duotone' aria-hidden='true' />
							<span className='text-[0.875rem] font-semibold leading-snug'>{photos.length ? 'Add another photo' : 'Add photos'}</span>
							<span className='text-[0.75rem] leading-snug'>Tap to choose, or drop them here</span>
							<input type='file' accept='image/jpeg,image/png,image/webp' multiple className='sr-only' onChange={(e) => (addPhotos(e.target.files), (e.target.value = ''))} />
						</label>
					) : null}
					{photos.length ? (
						<ul className='mt-3 grid grid-cols-3 gap-2'>
							{photos.map((p, i) => (
								<li key={p.url} className='relative aspect-square overflow-hidden rounded-2xl ring-1 ring-[var(--rule)]'>
									{/* eslint-disable-next-line @next/next/no-img-element */}
									<img src={p.url} alt={`Photo ${i + 1}`} className='size-full object-cover' />
									<button
										type='button'
										onClick={() => setPhotos((all) => all.filter((x) => x !== p))}
										aria-label={`Remove photo ${i + 1}`}
										className='absolute right-1.5 top-1.5 grid size-6 cursor-pointer place-items-center rounded-full bg-black/60 text-white hover:bg-black/80'
									>
										<XIcon size={12} weight='bold' />
									</button>
								</li>
							))}
						</ul>
					) : null}
					<p className='mt-2 text-right text-[0.75rem] text-[var(--ink-3)]'>
						{photos.length} of {GRIEVANCE_PHOTO_LIMIT} attached
					</p>
					{photoError ? <p className='mt-1 text-[0.8125rem] font-semibold text-[var(--accent)]'>{photoError}</p> : null}
				</aside>
			</div>

			{/* ---- Send: the promise on the left, the button on the right (user decision) ---- */}
			<div className='mt-8 flex flex-col gap-5 border-t border-[var(--rule)] pt-6 sm:flex-row sm:items-center sm:justify-between sm:gap-10'>
				<label className='flex max-w-3xl items-start gap-3 leading-[1.6] text-[var(--ink-2)]'>
					<input type='checkbox' required className='mt-[0.35em] size-4 shrink-0 accent-[var(--accent)]' />
					It is true as far as I know. An editor may shorten it or take out names before it goes up. My name and contact are optional; the contact is only for editors.
				</label>
				<button type='submit' disabled={pending || !category} className='dv-btn shrink-0 justify-center self-end bg-[var(--accent-fill)] !px-6 !py-3.5 !text-[1rem] text-white disabled:opacity-60 sm:self-auto'>
					<PaperPlaneRightIcon size={18} weight='fill' aria-hidden='true' />
					{pending ? 'Sending…' : category ? `Send my ${kindWord}` : 'Say what it is about first'}
				</button>
			</div>
			{state.error ? (
				<p role='alert' className='mt-4 text-right font-semibold text-[var(--accent)]'>
					{state.error}
				</p>
			) : null}
		</form>
	)
}
