import { ACTIVE_STATUSES, listGrievances } from '@betterbarmm/db'
import type { Metadata } from 'next'
import { Masthead } from '../_components/parts'
import { AREAS, OFFICES } from '../_lib/where'
import { GrievanceForm } from './grievance-form'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
	title: 'File a grievance',
	description: 'Tell the region what is wrong where you live and needs fixing, with photos if you have them. An editor reads it, puts it on the board, then sums it up and forwards it to the office responsible.',
}

/* Filing, kept very simple (user decision): the header, then the form as one message across the page, and a single line under it. */
export default async function NewPage() {
	// Still collecting: what the form checks a new line against.
	const existing = (await listGrievances())
		.filter((g) => ACTIVE_STATUSES.includes(g.status))
		.map((g) => ({ ref: g.ref, title: g.title, votes: g.votes, status: g.status }))

	return (
		<>
			<Masthead kicker='File a grievance' name='Tell us what happened' note='Finish the message below. It takes a minute, and an editor reads it before it goes up.' />
			{/* The form on the page itself, full width, no card (user decision). */}
			<section>
				<div className='bb-container py-[clamp(4.5rem,9vw,8rem)]'>
					<GrievanceForm areas={AREAS} offices={OFFICES} existing={existing} />
					<p className='mt-10 text-[0.8125rem] leading-6 text-[var(--ink-3)]'>
						In danger, or reporting a crime? Call 911 or the police first. This board is for things an office should act on, and we only forward them: we cannot fix them ourselves.
					</p>
				</div>
			</section>
		</>
	)
}
