'use client'

import { Skeleton, SkeletonLine } from '@betterbarmm/editorial'
import { usePathname } from 'next/navigation'

/* What a page shows while it streams in, in its own shape (user decision: the travel look, as the registry's): the
   crimson header under the clear bars, its lines in white, then what sits under it at the same spacing the page uses
   (`--bt-under`). The front page, the lists and a single office or sector: the
   opening block every one of them shares, then a table as a rounded card. The questions: the header centred with
   its search, then its groups. The guides (the process, the sources): panels. */
const LIST = /^\/(offices|sectors|programs|projects|revenue|gaa|nta)$/

/** A table as the workspace draws it (`.bt-table`): a rounded card, its head on a warm tint, soft rules between rows. */
function TableSkeleton({ rows = 7 }: { rows?: number }) {
	return (
		<div className='overflow-hidden rounded-[var(--dv-r)] border border-[var(--rule)]'>
			<div className='flex justify-between gap-6 border-b border-[var(--rule)] bg-[color-mix(in_srgb,var(--accent)_5%,var(--paper))] px-6 py-4'>
				<SkeletonLine className='text-[0.6875rem]' width='6rem' />
				<SkeletonLine className='text-[0.6875rem]' width='5rem' />
			</div>
			{Array.from({ length: rows }, (_, i) => (
				<div key={i} className='flex items-center justify-between gap-6 border-b border-[var(--rule-soft)] px-6 py-5 last:border-b-0'>
					<div className='min-w-0 flex-1'>
						<SkeletonLine className='text-[1.0625rem]' width='min(22rem, 70%)' />
						<SkeletonLine className='mt-1 text-[0.8125rem]' width='min(30rem, 85%)' />
					</div>
					<SkeletonLine className='text-[0.9375rem]' width='6rem' />
				</div>
			))}
		</div>
	)
}

/** The opening block (year-hero.tsx): the label and the total, the year select, a column a year, the row of parts. */
function HeroSkeleton() {
	return (
		<div>
			<div className='flex flex-col gap-7 sm:flex-row sm:items-start sm:justify-between'>
				<div>
					<SkeletonLine className='text-[0.9375rem]' width='16rem' />
					<SkeletonLine className='mt-4 text-[clamp(2.5rem,5.5vw,4.25rem)] leading-[0.9]' width='min(24rem, 80vw)' />
				</div>
				<Skeleton className='h-12 w-full rounded-full sm:mt-6 sm:w-[13.5rem]' />
			</div>
			<div className='mt-14 flex h-[18rem] items-end border-b border-[var(--rule)]'>
				{[58, 66, 70, 75, 86, 83, 100].map((h, i) => (
					<div key={i} className='flex h-full flex-1 items-end justify-center px-1 sm:px-4'>
						<Skeleton className='w-full max-w-[6.5rem] rounded-t-lg' style={{ height: `${h * 0.84}%` }} />
					</div>
				))}
			</div>
			<div className='mt-20 grid grid-cols-2 gap-x-5 gap-y-8 lg:grid-cols-4 lg:gap-x-8'>
				{Array.from({ length: 4 }, (_, i) => (
					<div key={i} className='border-t-[3px] border-[var(--rule)] pt-4'>
						<SkeletonLine className='text-[0.875rem]' width='70%' />
						<SkeletonLine className='mt-3 text-[1.5rem]' width='85%' />
						<SkeletonLine className='mt-2 text-[0.8125rem]' width='50%' />
					</div>
				))}
			</div>
		</div>
	)
}

export default function Loading() {
	const path = usePathname()
	const home = path === '/'
	const faq = path === '/faq'
	const record = /^\/(offices|sectors)\/[^/]+$/.test(path)
	const list = LIST.test(path)

	return (
		<div role='status'>
			<span className='sr-only'>Loading…</span>
			<header aria-hidden='true' className='dv-hero brand-bg bb-lattice'>
				<div className={`bb-container relative flex flex-col justify-end ${faq ? 'items-center text-center' : ''}`}>
					<div className={`flex gap-3 ${faq ? 'justify-center' : ''}`}>
						{record ? <Skeleton className='h-7 w-24 rounded-full' /> : null}
						<SkeletonLine className='text-[0.75rem]' width='12rem' />
					</div>
					<div className='pg-hero-title mt-4 w-full !max-w-none'>
						<SkeletonLine width={faq ? 'min(40rem, 90%)' : 'min(30rem, 75%)'} />
					</div>
					<div className='mt-5 w-full max-w-3xl text-[1.0625rem] leading-relaxed'>
						<SkeletonLine width='92%' />
						<SkeletonLine width='60%' />
					</div>
					{faq ? <Skeleton className='mx-auto mt-8 h-14 w-full max-w-[40rem] rounded-full' /> : null}
				</div>
			</header>

			<div className='bb-container grid gap-[var(--bt-under)] pb-[var(--bt-under)] pt-[var(--bt-under)]'>
				{faq ? (
					<div className='mx-auto grid w-full max-w-[64rem] gap-8'>
						{Array.from({ length: 3 }, (_, i) => (
							<Skeleton key={i} className='h-64 w-full rounded-[var(--dv-r)]' />
						))}
					</div>
				) : home || record || list ? (
					<>
						<HeroSkeleton />
						<TableSkeleton />
					</>
				) : (
					<div className='grid gap-5 md:grid-cols-2'>
						{Array.from({ length: 4 }, (_, i) => (
							<div key={i} className='rounded-[var(--dv-r)] border border-[var(--rule)] p-7'>
								<SkeletonLine className='dv-title' width='60%' />
								<div className='mt-4 text-[0.9375rem] leading-7'>
									<SkeletonLine width='95%' />
									<SkeletonLine width='88%' />
									<SkeletonLine width='70%' />
								</div>
							</div>
						))}
					</div>
				)}
			</div>
		</div>
	)
}
