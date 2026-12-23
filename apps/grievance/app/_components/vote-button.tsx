'use client'

import { ArrowFatUpIcon } from '@phosphor-icons/react'
import { useOptimistic, useRef, useState, useTransition } from 'react'
import { vote } from '../actions'
import { ME_TOO, type MeToo } from './town-prompt'

/** The upvote: counted at once on screen, then as the server counts it (so two buttons for one grievance agree), or put back if it says no; once counted, it asks for a town (town-prompt.tsx). A closed grievance shows its count but takes no votes. */
export function VoteButton({ id, votes, voted, open, large = false }: { id: string; votes: number; voted: boolean; open: boolean; large?: boolean }) {
	const [state, setState] = useOptimistic({ votes, voted })
	const [error, setError] = useState<string | null>(null)
	const [pending, start] = useTransition()
	const button = useRef<HTMLButtonElement>(null)

	const click = () => {
		// Not `disabled` while it saves: that would drop the keyboard's place on the page.
		if (pending) return
		start(async () => {
			setError(null)
			setState({ votes: state.votes + (state.voted ? -1 : 1), voted: !state.voted })
			const result = await vote(id, !state.voted)
			if ('error' in result) setError(result.error)
			else if (result.voted) window.dispatchEvent(new CustomEvent<MeToo>(ME_TOO, { detail: { id, button: button.current! } }))
		})
	}

	return (
		<div className='flex shrink-0 flex-col items-center'>
			<button
				ref={button}
				type='button'
				onClick={click}
				disabled={!open}
				aria-busy={pending}
				aria-pressed={state.voted}
				aria-label={open ? (state.voted ? `Take back your me too (${state.votes} people)` : `Me too (${state.votes} people)`) : `${state.votes} people; no longer taking votes`}
				title={open ? (state.voted ? 'You said me too. Click to take it back.' : 'Me too: this affects me too') : 'No longer taking votes'}
				className={`flex flex-col items-center justify-center rounded-2xl border transition ${large ? 'h-28 w-24 gap-0.5' : 'h-[5.25rem] w-16 gap-0.5'} ${
					/* The large one sits on the header's crimson: white, and gold once voted. */
					large
						? state.voted
							? 'border-[#f1c453] bg-[#f1c453] text-[#191713]'
							: 'border-white bg-white text-[#191713] enabled:hover:bg-[#fff6dc]'
						: state.voted
							? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--paper)]'
							: 'border-[var(--rule)] bg-[var(--paper)] text-[var(--ink)] enabled:hover:border-[var(--accent)] enabled:hover:text-[var(--accent)]'
				} disabled:cursor-default ${!open ? 'opacity-60' : ''}`}
			>
				<ArrowFatUpIcon size={large ? 24 : 18} weight={state.voted ? 'fill' : 'bold'} aria-hidden='true' />
				<span className={`num font-[family-name:var(--font-display)] font-extrabold tabular-nums ${large ? 'text-[1.375rem]' : 'text-[1rem]'}`}>{state.votes}</span>
				<span className={`whitespace-nowrap font-semibold uppercase ${large ? 'text-[0.625rem] tracking-[0.12em]' : 'text-[0.5625rem] tracking-[0.08em]'}`}>Me too</span>
			</button>
			{error ? (
				<p role='alert' className='mt-2 max-w-[8rem] text-center text-[0.6875rem] leading-4 text-[var(--accent)]'>
					{error}
				</p>
			) : null}
		</div>
	)
}
