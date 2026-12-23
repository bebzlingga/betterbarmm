'use client'

import { CheckCircleIcon } from '@phosphor-icons/react'
import { useActionState, useState } from 'react'
import { postComment, type FormState } from '../../actions'

const field = 'w-full rounded-2xl border border-[var(--rule)] bg-[var(--paper)] px-4 py-3 text-[0.9375rem] outline-none focus:border-[var(--accent)]'

/** A comment, which an editor reads before it shows, as grievances are. */
export function CommentForm({ grievance }: { grievance: string }) {
	const [state, action, pending] = useActionState<FormState, FormData>(postComment, { ok: false, error: null })
	const [started] = useState(() => Date.now())

	if (state.ok)
		return (
			<p className='flex items-start gap-3 rounded-2xl bg-[var(--paper-2)] p-5 text-[0.9375rem] leading-7 text-[var(--ink-2)]'>
				<CheckCircleIcon size={20} weight='fill' className='mt-1 shrink-0 text-[var(--accent)]' aria-hidden='true' />
				Thank you. Your comment shows here once an editor has read it.
			</p>
		)

	return (
		<form action={action} className='grid gap-3'>
			<input type='hidden' name='started' value={started} />
			<input type='hidden' name='grievance' value={grievance} />
			<input type='text' name='website' tabIndex={-1} autoComplete='off' className='absolute -left-[9999px]' aria-hidden='true' />
			<label className='block'>
				<span className='sr-only'>Your comment</span>
				<textarea name='body' required minLength={2} maxLength={2000} rows={4} placeholder='Is it the same where you are? Do you know more?' className={field} />
			</label>
			<div className='flex flex-wrap items-center gap-3'>
				<label className='min-w-[12rem] flex-1'>
					<span className='sr-only'>Your name (optional)</span>
					<input name='public_name' maxLength={60} placeholder='Your name (optional; leave blank to stay anonymous)' className={field} />
				</label>
				<button type='submit' disabled={pending} className='dv-btn bg-[var(--accent-fill)] text-white disabled:opacity-60'>
					{pending ? 'Sending…' : 'Comment'}
				</button>
			</div>
			<p className='text-[0.75rem] leading-5 text-[var(--ink-3)]'>Comments are read by an editor before they show. Leave out phone numbers and the names of private people.</p>
			{state.error ? (
				<p role='alert' className='text-[0.8125rem] font-semibold text-[var(--accent)]'>
					{state.error}
				</p>
			) : null}
		</form>
	)
}
