import { Skeleton, SkeletonLine } from '@betterbarmm/editorial'
import { HeroSkeleton } from './_components/skeletons'

/* The board while it streams in: the centred header with its search pill and buttons, then the filters down the left
   and the grievances as one list on the right. */
export default function Loading() {
	return (
		<>
			<HeroSkeleton center>
				<Skeleton className='mx-auto mt-9 h-16 w-full max-w-2xl !rounded-full' />
				<div className='mt-6 flex justify-center gap-2'>
					{['9.5rem', '7rem'].map((w) => (
						<Skeleton key={w} className='h-9 !rounded-full' style={{ width: w }} />
					))}
				</div>
			</HeroSkeleton>
			<section aria-busy='true' className='bb-container pb-[clamp(4rem,8vw,7rem)] pt-12 lg:pt-16'>
				<div className='grid gap-8 lg:grid-cols-[19.5rem_minmax(0,1fr)] lg:gap-28'>
					<div className='grid gap-1 self-start lg:border-r lg:border-[var(--rule)] lg:pr-10'>
						<SkeletonLine className='text-[0.6875rem]' width='4rem' />
						{[70, 40, 55, 60, 50, 45, 30].map((w, i) => (
							<SkeletonLine key={i} className='py-2 text-[0.875rem]' width={`${w}%`} />
						))}
						<SkeletonLine className='mt-5 text-[0.6875rem]' width='7rem' />
						{[55, 70, 40, 50, 45, 55, 65, 50].map((w, i) => (
							<SkeletonLine key={i} className='py-2 text-[0.875rem]' width={`${w}%`} />
						))}
					</div>
					<div>
						<SkeletonLine className='px-1 text-[0.875rem]' width='7rem' />
						<div className='mt-3 divide-y divide-[var(--rule)] border-y border-[var(--rule)]'>
							{[82, 68, 90, 74].map((w, i) => (
								<div key={i} className='flex items-center gap-5 py-6 sm:gap-8'>
									<div className='min-w-0 flex-1'>
										<div className='flex gap-3'>
											<Skeleton className='h-6 w-24 !rounded-full' />
											<Skeleton className='h-6 w-28 !rounded-full' />
										</div>
										<SkeletonLine className='mt-2.5 text-[1.1875rem] leading-snug' width={`${w}%`} />
										<SkeletonLine className='mt-1.5 text-[0.875rem] leading-6' width='96%' />
										<SkeletonLine className='mt-3 text-[0.75rem]' width='55%' />
									</div>
									<Skeleton className='h-[4.5rem] w-14 shrink-0 !rounded-2xl' />
								</div>
							))}
						</div>
					</div>
				</div>
			</section>
		</>
	)
}
