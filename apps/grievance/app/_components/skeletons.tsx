import { Skeleton, SkeletonLine } from '@betterbarmm/editorial'

/* ============================================================
   The grievance pages in grey while they stream in (user decision:
   "improve skeletons"). Each block is drawn with the real element's
   own classes: the crimson header up under the clear bars, the filter
   panel, the cards, the timeline. So the grey is the page's shape, to
   the line, and nothing jumps when the content lands. On the header's
   crimson the grey turns to a white wash by itself, since the band
   re-points the ink.
   ============================================================ */

/** The header, as Masthead draws it. */
export function HeroSkeleton({ center = false, tall = false, small = false, lines = 2, children }: { center?: boolean; tall?: boolean; small?: boolean; lines?: number; children?: React.ReactNode }) {
	return (
		<header aria-hidden='true' className={`dv-hero brand-bg bb-lattice ${tall ? 'dv-hero-tall' : 'dv-hero-short'}`}>
			<div
				className={`bb-container relative flex min-h-[inherit] flex-col ${center ? 'items-center justify-center pb-20 pt-[calc(var(--tv-nav-h)+4.5rem)] text-center' : 'justify-end pb-[clamp(3.5rem,6.5vw,6rem)] pt-[calc(var(--tv-nav-h)+3rem)]'}`}
			>
				<SkeletonLine className='w-full text-[0.75rem]' width='11rem' />
				<SkeletonLine className={`pg-hero-title mt-4 w-full ${small ? 'pg-hero-title-sm' : ''}`} width={center ? '70%' : '62%'} />
				{small ? <SkeletonLine className='pg-hero-title pg-hero-title-sm w-full' width='40%' /> : null}
				<div className={`mt-5 w-full max-w-2xl ${center ? 'mx-auto' : ''}`}>
					{Array.from({ length: lines }, (_, i) => (
						<SkeletonLine key={i} className='text-[0.9375rem] leading-relaxed md:text-[1rem]' width={i === lines - 1 ? '58%' : '96%'} />
					))}
				</div>
				{children}
			</div>
			<div className='bb-weave absolute inset-x-0 bottom-0' />
		</header>
	)
}

/** One grievance card, as GrievanceCard draws it. */
export function CardSkeleton({ compact = false, seed = 0 }: { compact?: boolean; seed?: number }) {
	const w = [82, 68, 90, 74][seed % 4]!
	return (
		<div aria-hidden='true' className={`tv-card h-full !flex-row gap-4 sm:gap-5 ${compact ? '!p-5' : ''}`}>
			<Skeleton className='h-[4.5rem] w-14 shrink-0 !rounded-2xl' />
			<div className='min-w-0 flex-1'>
				<div className='flex gap-4'>
					<Skeleton className='h-6 w-24 !rounded-full' />
					<Skeleton className='h-6 w-28 !rounded-full' />
				</div>
				<SkeletonLine className='mt-2.5 text-[1.1875rem] leading-snug' width={`${w}%`} />
				<SkeletonLine className='mt-1.5 text-[0.875rem] leading-6' width='96%' />
				<SkeletonLine className='text-[0.875rem] leading-6' width={`${w - 20}%`} />
				<SkeletonLine className='mt-3 text-[0.75rem]' width='64%' />
			</div>
		</div>
	)
}

/** Cards in the grid the forwarded row uses. */
export function CardGridSkeleton({ count = 6, columns = 'lg:grid-cols-2', compact = false }: { count?: number; columns?: string; compact?: boolean }) {
	return (
		<div aria-hidden='true' className={`grid gap-4 ${columns}`}>
			{Array.from({ length: count }, (_, i) => (
				<CardSkeleton key={i} seed={i} compact={compact} />
			))}
		</div>
	)
}

/** The board's filter panel: the status switch, the category chips, and the place, office and order bar. */
export function PanelSkeleton() {
	const chips = [7, 9, 6, 7, 6, 6, 8, 9, 8, 7, 10, 8, 9]
	return (
		<div aria-hidden='true' className='tv-card !p-4 sm:!p-6'>
			<div className='flex gap-1 overflow-hidden rounded-full bg-[var(--paper-2)] p-1'>
				{[10, 4, 6, 7, 6, 5, 3].map((w, i) => (
					<Skeleton key={i} className='h-9 shrink-0 !rounded-full' style={{ width: `${w + 3}rem` }} />
				))}
			</div>
			<SkeletonLine className='mt-6 px-1 text-[0.6875rem]' width='7rem' />
			<div className='mt-3 flex flex-wrap gap-2'>
				{chips.map((w, i) => (
					<Skeleton key={i} className='h-[2.375rem] !rounded-full' style={{ width: `${w}rem` }} />
				))}
			</div>
			<div className='mt-6 grid gap-2 border-t border-[var(--rule)] pt-5 sm:grid-cols-[repeat(3,minmax(0,1fr))_auto]'>
				{[0, 1, 2].map((i) => (
					<div key={i} className='grid gap-1'>
						<SkeletonLine className='px-1 text-[0.6875rem]' width='3.5rem' />
						<Skeleton className='h-[2.625rem] w-full !rounded-full' />
					</div>
				))}
				<Skeleton className='h-[2.625rem] w-24 self-end !rounded-full' />
			</div>
		</div>
	)
}

/** A section's heading and lede, as SectionHead draws them. */
export function HeadSkeleton({ note = true }: { note?: boolean }) {
	return (
		<div aria-hidden='true'>
			<SkeletonLine className='dv-title' width='18rem' />
			{note ? <SkeletonLine className='dv-lede' width='min(36rem, 90%)' /> : null}
		</div>
	)
}
