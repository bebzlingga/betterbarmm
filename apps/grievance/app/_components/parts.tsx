import { ACTIVE_STATUSES, GRIEVANCE_CATEGORIES, grievanceCategoryLabel, grievanceStatusLabel, type Grievance, type GrievanceStatus } from '@betterbarmm/db'
import type { Icon } from '@phosphor-icons/react'
import {
	BriefcaseIcon,
	BridgeIcon,
	BuildingsIcon,
	BusIcon,
	ChatCircleIcon,
	DropIcon,
	FirstAidKitIcon,
	GraduationCapIcon,
	HandCoinsIcon,
	HandHeartIcon,
	LightningIcon,
	MapPinIcon,
	MoneyIcon,
	QuestionIcon,
	ShieldCheckIcon,
	TreeIcon,
	UserCircleMinusIcon,
} from '@phosphor-icons/react/ssr'
import Link from 'next/link'
import { areaName, officeShort } from '../_lib/where'
import { VoteButton } from './vote-button'

/* ============================================================
   The header every page here opens with, in the travel workspace's
   layout (user decision): up under both bars, which run clear over it,
   the page's words at its foot, or centred as the board's search is.
   Its ground is the brand crimson with the estate's lattice and woven
   edge, not a photograph (user decision: this is not travel).
   ============================================================ */

export function Masthead({
	kicker,
	name,
	note,
	small = false,
	center = false,
	tall = false,
	aside,
	children,
}: {
	kicker: React.ReactNode
	name: string
	note?: React.ReactNode
	/** A long name (a grievance's title): a step smaller. */
	small?: boolean
	/** The words centred, as the board's search is. */
	center?: boolean
	/** Most of the first screen, as the board's is. */
	tall?: boolean
	/** Beside the kicker. */
	aside?: React.ReactNode
	children?: React.ReactNode
}) {
	return (
		<header className={`dv-hero brand-bg bb-lattice ${tall ? 'dv-hero-tall' : 'dv-hero-short'}`}>
			<div
				className={`bb-container relative flex min-h-[inherit] flex-col ${center ? 'items-center justify-center pb-20 pt-[calc(var(--tv-nav-h)+4.5rem)] text-center' : 'justify-end pb-[clamp(3.5rem,6.5vw,6rem)] pt-[calc(var(--tv-nav-h)+3rem)]'}`}
			>
				<div className={`flex flex-wrap items-center gap-x-6 gap-y-3 ${center ? 'justify-center' : 'justify-between'}`}>
					<p className='font-[family-name:var(--font-display)] text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-[#f1c453]'>{kicker}</p>
					{aside}
				</div>
				<h1 className={`pg-hero-title mt-4 ${small ? 'pg-hero-title-sm' : ''} ${center ? 'mx-auto' : ''}`}>{name}</h1>
				{note ? <p className={`mt-5 max-w-2xl text-[0.9375rem] leading-relaxed text-white/85 md:text-[1rem] ${center ? 'mx-auto' : ''}`}>{note}</p> : null}
				{children}
			</div>
			<div className='bb-weave absolute inset-x-0 bottom-0' aria-hidden='true' />
		</header>
	)
}

/** A heading with its note under it, and anything for its right (a link to the rest), as travel's sections open. */
export function SectionHead({ title, note, children }: { title: string; note?: string; children?: React.ReactNode }) {
	if (note)
		return (
			<div>
				<h2 className='dv-title'>{title}</h2>
				<div className='mt-2 flex flex-wrap items-start justify-between gap-x-6 gap-y-3'>
					<p className='dv-lede mt-0!'>{note}</p>
					{children}
				</div>
			</div>
		)
	return (
		<div className='flex flex-wrap items-end justify-between gap-x-6 gap-y-3'>
			<h2 className='dv-title'>{title}</h2>
			{children}
		</div>
	)
}

/** Each status's colour: collecting is the accent, summed up is amber, forwarded is blue, closed is grey. */
export const STATUS_TONE: Record<GrievanceStatus, string> = {
	new: '#8a8f98',
	declined: '#8a8f98',
	open: 'var(--accent)',
	summarized: '#96610f',
	forwarded: '#2f6fb2',
	closed: '#718096',
}

/** A status as a pill: tinted on the paper, a dark glass chip over a header's photograph. */
export function StatusChip({ status, dark = false }: { status: GrievanceStatus; dark?: boolean }) {
	const tone = STATUS_TONE[status]
	if (dark)
		return (
			<span className='dv-chip !px-3 !py-1.5 uppercase tracking-[0.08em]'>
				<span aria-hidden='true' className='size-2 rounded-full ring-2 ring-white/30' style={{ background: tone }} />
				{grievanceStatusLabel(status)}
			</span>
		)
	return (
		<span
			className='inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.08em]'
			style={{ color: tone, background: `color-mix(in srgb, ${tone} 12%, var(--paper))` }}
		>
			<span aria-hidden='true' className='size-1.5 rounded-full' style={{ background: tone }} />
			{grievanceStatusLabel(status)}
		</span>
	)
}

export const CATEGORY_ICON: Record<string, Icon> = {
	roads: BridgeIcon,
	water: DropIcon,
	power: LightningIcon,
	health: FirstAidKitIcon,
	education: GraduationCapIcon,
	social: HandHeartIcon,
	peace: ShieldCheckIcon,
	environment: TreeIcon,
	transport: BusIcon,
	services: BuildingsIcon,
	pay: HandCoinsIcon,
	workplace: BriefcaseIcon,
	conduct: UserCircleMinusIcon,
	corruption: MoneyIcon,
	other: QuestionIcon,
}

export function CategoryChip({ category, dark = false }: { category: string; dark?: boolean }) {
	const Glyph = CATEGORY_ICON[category] ?? QuestionIcon
	if (dark)
		return (
			<Link href={`/?category=${category}`} className='dv-chip !px-3 !py-1.5'>
				<Glyph size={14} weight='bold' aria-hidden='true' />
				{grievanceCategoryLabel(category)}
			</Link>
		)
	return (
		<Link href={`/?category=${category}`} className='relative z-10 inline-flex items-center gap-1.5 text-[0.75rem] font-semibold text-[var(--ink-2)] hover:text-[var(--accent)]'>
			<Glyph size={15} weight='duotone' className='text-[var(--accent)]' aria-hidden='true' />
			{grievanceCategoryLabel(category)}
		</Link>
	)
}

const DAY = 86_400_000

/** "today", "3 days ago", "5 weeks ago", "4 months ago". */
export function ago(iso: string, now = Date.now()) {
	const days = Math.floor((now - Date.parse(iso)) / DAY)
	if (days < 1) return 'today'
	if (days === 1) return 'yesterday'
	if (days < 14) return `${days} days ago`
	if (days < 60) return `${Math.floor(days / 7)} weeks ago`
	if (days < 730) return `${Math.floor(days / 30)} months ago`
	return `${Math.floor(days / 365)} years ago`
}

/** "2 December 2026". */
export const longDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Manila' })

/** Where it is, as a line: "Datu Odin Sinsuat, Maguindanao del Norte". */
export const placeLine = (g: Pick<Grievance, 'town_name' | 'area'>) => [g.town_name, areaName(g.area)].filter(Boolean).join(', ') || null

/** One grievance as a rounded card: its vote, then what it is, where and who it is waiting on. The title's link covers the card. */
/** One grievance as a row of the board's list (user decision: "improve the listing, votes on right"): what it is, where
    and who it is waiting on, then its "me too" on the right. The title's link covers the row. */
export function GrievanceRow({ g, voted }: { g: Grievance; voted: boolean }) {
	const place = placeLine(g)
	return (
		<article className='group relative flex items-center gap-5 py-6 sm:gap-8'>
			<div className='min-w-0 flex-1'>
				<div className='flex flex-wrap items-center gap-x-3 gap-y-2'>
					<StatusChip status={g.status} />
					<CategoryChip category={g.category} />
					<span className='num text-[0.75rem] text-[var(--ink-3)]'>#{g.ref}</span>
				</div>
				<Link href={`/g/${g.ref}`} className='mt-2.5 block font-[family-name:var(--font-display)] text-[1.1875rem] font-bold leading-snug tracking-[-0.015em] text-[var(--ink)] after:absolute after:inset-0 group-hover:text-[var(--accent)]'>
					{g.title}
				</Link>
				<p className='mt-1.5 line-clamp-2 text-[0.875rem] leading-6 text-[var(--ink-3)]'>{g.details}</p>
				<p className='mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.75rem] text-[var(--ink-3)]'>
					{place ? (
						<span className='inline-flex items-center gap-1'>
							<MapPinIcon size={13} weight='bold' aria-hidden='true' />
							{place}
						</span>
					) : null}
					{g.office_name ? (
						<span className='inline-flex items-center gap-1' title={g.office_name}>
							<BuildingsIcon size={13} weight='bold' aria-hidden='true' />
							{officeShort(g.office, g.office_name)}
						</span>
					) : null}
					<span className='inline-flex items-center gap-1'>
						<ChatCircleIcon size={13} weight='bold' aria-hidden='true' />
						{g.comments} {g.comments === 1 ? 'comment' : 'comments'}
					</span>
					{g.places > 1 ? <span>“Me too” from {g.places} places</span> : null}
					<span>Filed {ago(g.created_at)}</span>
				</p>
			</div>
			<div className='relative z-10 shrink-0'>
				<VoteButton id={g.id} votes={g.votes} voted={voted} open={ACTIVE_STATUSES.includes(g.status)} />
			</div>
		</article>
	)
}

export function GrievanceCard({ g, voted, badge, compact = false }: { g: Grievance; voted: boolean; badge?: React.ReactNode; compact?: boolean }) {
	const place = placeLine(g)
	return (
		<article className={`tv-card relative h-full !flex-row gap-4 sm:gap-5 ${compact ? '!p-5' : ''}`}>
			<div className='relative z-10'>
				<VoteButton id={g.id} votes={g.votes} voted={voted} open={ACTIVE_STATUSES.includes(g.status)} />
			</div>
			<div className='min-w-0 flex-1'>
				<div className='flex flex-wrap items-center gap-x-4 gap-y-2'>
					<StatusChip status={g.status} />
					<CategoryChip category={g.category} />
					{badge}
				</div>
				<Link href={`/g/${g.ref}`} className='tv-card-link mt-2.5 block font-[family-name:var(--font-display)] text-[1.1875rem] font-bold leading-snug tracking-[-0.015em] text-[var(--ink)] after:absolute after:inset-0 after:rounded-[inherit] hover:text-[var(--accent)]'>
					{g.title}
				</Link>
				<p className={`mt-1.5 text-[0.875rem] leading-6 text-[var(--ink-3)] ${compact ? 'line-clamp-2' : 'line-clamp-2 sm:line-clamp-3'}`}>{g.details}</p>
				<p className='mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.75rem] text-[var(--ink-3)]'>
					<span className='num'>#{g.ref}</span>
					{place ? (
						<span className='inline-flex items-center gap-1'>
							<MapPinIcon size={13} weight='bold' aria-hidden='true' />
							{place}
						</span>
					) : null}
					{g.office_name ? (
						<span className='inline-flex items-center gap-1' title={g.office_name}>
							<BuildingsIcon size={13} weight='bold' aria-hidden='true' />
							{officeShort(g.office, g.office_name)}
						</span>
					) : null}
					<span className='inline-flex items-center gap-1'>
						<ChatCircleIcon size={13} weight='bold' aria-hidden='true' />
						{g.comments}
					</span>
					<span>Filed {ago(g.created_at)}</span>
				</p>
			</div>
		</article>
	)
}
