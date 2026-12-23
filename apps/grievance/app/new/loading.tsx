import { Skeleton, SkeletonLine } from '@betterbarmm/editorial'
import { HeroSkeleton } from '../_components/skeletons'

/* The form while it streams in: the header, then the message's lines in their card. */
export default function Loading() {
	return (
		<>
			<HeroSkeleton lines={1} />
			<section aria-busy='true'>
				<div className='bb-container py-[clamp(4.5rem,9vw,8rem)]'>
					<div>
						<div className='text-[clamp(1rem,1.35vw,1.125rem)] leading-[2]'>
							<SkeletonLine width='92%' />
							<SkeletonLine width='70%' />
							<SkeletonLine width='40%' />
						</div>
						<SkeletonLine className='mt-1 text-[clamp(1rem,1.35vw,1.125rem)] leading-[1.7]' width='100%' />
						<div className='mt-4 flex gap-3'>
							<Skeleton className='size-24 !rounded-2xl' />
						</div>
						<div className='mt-6 text-[clamp(1rem,1.35vw,1.125rem)] leading-[2]'>
							<SkeletonLine width='55%' />
							<SkeletonLine width='85%' />
						</div>
						<Skeleton className='mt-8 h-12 w-56 !rounded-full' />
					</div>
				</div>
			</section>
		</>
	)
}
