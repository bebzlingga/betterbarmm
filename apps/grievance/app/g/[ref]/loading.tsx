import { Skeleton, SkeletonLine } from '@betterbarmm/editorial'
import { HeroSkeleton } from '../../_components/skeletons'

/* A grievance while it streams in: its header with the chips, the big "me too" and the buttons; then the text, the
   timeline and the comments beside the "Where it stands" card. */
export default function Loading() {
	return (
		<>
			<HeroSkeleton small lines={0}>
				<div className='mt-6 flex flex-wrap gap-2'>
					{['14rem', '12rem', '10rem', '9rem'].map((w) => (
						<Skeleton key={w} className='h-8 !rounded-full' style={{ width: w }} />
					))}
				</div>
				<div className='mt-8 flex items-center gap-3'>
					<Skeleton className='h-28 w-24 !rounded-2xl' />
					<div className='grid gap-2'>
						<SkeletonLine className='text-[0.875rem]' width='16rem' />
						<div className='flex gap-2'>
							<Skeleton className='h-11 w-28 !rounded-full' />
							<Skeleton className='h-11 w-24 !rounded-full' />
						</div>
					</div>
				</div>
			</HeroSkeleton>

			<div aria-busy='true' className='bb-container grid gap-14 py-[clamp(3.5rem,7vw,6rem)] lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-20'>
				<div className='min-w-0'>
					{[96, 92, 98, 60].map((w, i) => (
						<SkeletonLine key={i} className='text-[1.125rem] leading-8' width={`${w}%`} />
					))}
					<SkeletonLine className='dv-title mt-16' width='16rem' />
					<div className='mt-8 grid gap-4'>
						{[false, false, true, true].map((card, i) => (
							<div key={i} className='flex gap-4'>
								<Skeleton className='size-10 shrink-0 !rounded-full' />
								<div className={`min-w-0 flex-1 ${card ? 'tv-card !p-5' : 'pt-2'}`}>
									<SkeletonLine className='text-[0.9375rem]' width={card ? '45%' : '30%'} />
									<SkeletonLine className='mt-0.5 text-[0.75rem]' width='22%' />
									{card ? <SkeletonLine className='mt-3 text-[0.9375rem] leading-7' width='88%' /> : null}
								</div>
							</div>
						))}
					</div>
				</div>
				<div className='tv-card self-start'>
					<SkeletonLine className='text-[0.75rem]' width='8rem' />
					<div className='mt-5 grid gap-5'>
						{[0, 1, 2, 3].map((i) => (
							<div key={i} className='flex items-center gap-3'>
								<Skeleton className='size-8 shrink-0 !rounded-full' />
								<SkeletonLine className='flex-1 text-[0.9375rem]' width={`${[50, 45, 55, 40][i]}%`} />
							</div>
						))}
					</div>
					<div className='mt-6 grid grid-cols-2 gap-4 border-t border-[var(--rule)] pt-5'>
						<Skeleton className='h-12 !rounded-xl' />
						<Skeleton className='h-12 !rounded-xl' />
					</div>
				</div>
			</div>
		</>
	)
}
