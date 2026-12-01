'use client'

import { BrainIcon, XIcon } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import type { brain } from '../_lib/brain'
import { BrainMap } from './brain-map'
import { useHashDialog } from './hash-dialog'

/* ============================================================
   The brain, over whatever page is open

   Opened by `#brain` in the address (see `useHashDialog`). The map's
   data is fetched the first time it opens, so no page pays for it
   otherwise.
   ============================================================ */

type Data = ReturnType<typeof brain>

export function BrainDialog() {
	const { open, ref, close } = useHashDialog('#brain')
	const [data, setData] = useState<Data | null>(null)
	const [failed, setFailed] = useState(false)

	useEffect(() => {
		if (open && !data)
			fetch('/brain.json')
				.then((r) => r.json())
				.then(setData)
				.catch(() => setFailed(true))
	}, [open, data])

	return (
		<dialog
			ref={ref}
			aria-label='The brain of BetterBARMM'
			tabIndex={-1}
			onCancel={(e) => (e.preventDefault(), close())}
			className='fixed inset-0 m-0! h-dvh! max-h-none! w-full! max-w-none! overflow-hidden border-0! bg-[radial-gradient(60rem_40rem_at_85%_0%,rgba(212,167,44,0.14),transparent_60%),radial-gradient(50rem_36rem_at_0%_100%,rgba(91,42,110,0.32),transparent_60%),radial-gradient(ellipse_at_62%_45%,#18212a_0%,#0d1216_65%)] p-0! text-white outline-none backdrop:bg-black/80'
		>
			<button type='button' onClick={close} aria-label='Close' className='fixed top-5 right-5 z-20 flex size-11 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white transition hover:bg-white hover:text-[#10161b]'>
				<XIcon size={26} weight='bold' aria-hidden='true' />
			</button>
			{/* From a laptop up the dialog is the screen: the details column against the left edge, the globe filling the rest. */}
			<div className='h-full overflow-y-auto overscroll-contain lg:overflow-hidden'>
				{data ? (
					<BrainMap nodes={data.nodes} edges={data.edges} threads={data.threads} />
				) : (
					<div role='status' className='flex h-full flex-col items-center justify-center gap-4 px-6 text-center'>
						<BrainIcon size={44} weight='fill' aria-hidden='true' className={failed ? 'text-white/40' : 'text-[#f1c453] motion-safe:animate-pulse'} />
						<p className='text-[0.9375rem] font-medium text-white/75'>{failed ? 'The map did not load.' : 'Drawing the map…'}</p>
						<p className='text-[0.78125rem] text-white/45'>{failed ? 'Close this and try again.' : 'Gathering the records, sources and links.'}</p>
					</div>
				)}
			</div>
		</dialog>
	)
}
