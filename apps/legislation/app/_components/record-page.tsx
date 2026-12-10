import { RssIcon } from '@phosphor-icons/react/ssr'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import type { CategorySlug } from '../_lib/categories'
import { getFirstParliamentBill, getRecord } from '../_lib/legislation-data'
import { getMembersDataset } from '../_lib/members-data'
import { RecordArticle } from './record-article'

/**
 * The number in `/acts/65`, or `NaN` for anything that is not one.
 *
 * Strict on purpose: `07` and `65.0` name the same measure as `7` and `65`,
 * and letting both through would put one record at two addresses. Only the
 * canonical form resolves, and `dynamicParams = false` 404s the rest before
 * this is ever reached.
 */
export function parseRecordNumber(raw: string): number {
	return /^\d+$/.test(raw) ? Number(raw) : Number.NaN
}

/**
 * Title and description for one measure's page.
 *
 * The description leads with the registry's own reading where there is one,
 * since that is the sentence worth showing in a search result or a link
 * preview, and falls back to the official title where there is not.
 */
/** A roll with record pages: one of the registry's, or the First Parliament's bills (`/bills/first-parliament/7`). */
type Roll = CategorySlug | 'first-bills'

const lookup = (roll: Roll, raw: string) =>
	roll === 'first-bills' ? getFirstParliamentBill(parseRecordNumber(raw)) : getRecord(roll, parseRecordNumber(raw))

export function recordMetadata(category: Roll, raw: string): Metadata {
	const record = lookup(category, raw)

	if (!record) return { title: 'Measure not found' }

	const summary = record.citizenMeaning ?? record.gist ?? record.titleOfficial

	return {
		title: `${record.display} — ${record.shortTitle ?? record.title}`,
		description: `${record.display}. ${record.statusShort}, ${record.dateDisplay}. ${summary}`.slice(
			0,
			300,
		),
	}
}

/**
 * One measure's page.
 *
 * Shared by the four rolls that have records — acts, bills, and the two
 * resolution indexes — because the page is the same page each time: look the
 * measure up, 404 if the number names nothing, and hand it to the article.
 */
/** A feed link, for a reader who wants to hear when this moves. */
export function FollowFeed({ href, what }: { href: string; what: string }) {
	return (
		<div className='bb-container pb-20'>
			<p className='flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[var(--dv-r)] bg-[var(--paper-2)] px-5 py-4 text-[0.875rem] text-[var(--ink-3)] sm:px-6'>
				<a href={href} className='dv-pill !bg-[var(--paper)] !text-[0.8125rem] font-semibold'>
					<RssIcon size={15} weight='bold' aria-hidden='true' className='text-[var(--accent)]' />
					Follow {what} by RSS
				</a>
				<span>Each time Parliament records a new stage. Paste the link into a feed reader, or an RSS-to-email service for alerts by email.</span>
			</p>
		</div>
	)
}

export function RecordPage({ category, number }: { category: Roll; number: string }) {
	const record = lookup(category, number)

	if (!record) notFound()

	// Authors are written in roster form on every measure, so a lookup keyed
	// that way lets the article link each name to its profile.
	const members = getMembersDataset().members
	const memberSlugs = Object.fromEntries(members.map((member) => [member.rosterName.toUpperCase(), member.slug]))
	// And their portraits, where one has been collected, so each author shows their face.
	const memberPhotos = Object.fromEntries(
		members.filter((member) => member.photoUrl).map((member) => [member.rosterName.toUpperCase(), member.photoUrl!]),
	)

	return (
		<>
			<RecordArticle record={record} memberSlugs={memberSlugs} memberPhotos={memberPhotos} />
			{category === 'bills' ? <FollowFeed href={`/bills/${record.number}/feed.xml`} what='this bill' /> : null}
		</>
	)
}
