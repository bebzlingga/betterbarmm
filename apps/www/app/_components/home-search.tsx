'use client'

import { ArrowRightIcon, MagnifyingGlassIcon } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import type { SearchHit } from '../_lib/search-index'

/* The front page's search: results float under the box as you type, grouped by what they are (user decision);
   Enter still opens the full /search page. */
export function HomeSearch() {
	const [q, setQ] = useState('')
	const [open, setOpen] = useState(false)
	const [data, setData] = useState<{ hits: SearchHit[]; total: number; for: string } | null>(null)

	useEffect(() => {
		if (!q.trim()) return setData(null)
		const controller = new AbortController()
		const timer = setTimeout(() => {
			fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: controller.signal })
				.then((r) => r.json())
				.then((d: { hits: SearchHit[]; total: number }) => setData({ ...d, for: q }))
				.catch(() => {})
		}, 200)
		return () => {
			clearTimeout(timer)
			controller.abort()
		}
	}, [q])

	const groups = new Map<string, SearchHit[]>()
	for (const h of data?.hits ?? []) groups.set(h.kind, [...(groups.get(h.kind) ?? []), h])
	const shown = open && !!q.trim()
	const pending = data?.for !== q

	return (
		<form
			action='/search'
			role='search'
			data-pop={shown || undefined}
			onFocus={() => setOpen(true)}
			onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
			onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
			className='relative z-10 mx-auto mt-9 w-full max-w-2xl'
		>
			<span className='flex h-16 items-center gap-3 rounded-full bg-white pl-6 pr-2 text-[#191713] shadow-[0_24px_48px_-24px_rgba(0,0,0,0.7)]'>
				<MagnifyingGlassIcon size={20} className='shrink-0 text-[#5c574c]' aria-hidden='true' />
				<label className='sr-only' htmlFor='home-search'>
					Search BetterBARMM
				</label>
				<input
					id='home-search'
					name='q'
					type='search'
					autoComplete='off'
					value={q}
					onChange={(e) => setQ(e.target.value)}
					placeholder='A bill, a town, a budget line, an official…'
					className='min-w-0 flex-1 bg-transparent text-[1rem] outline-none placeholder:text-[#8a857a] [&::-webkit-search-cancel-button]:hidden'
				/>
				<button type='submit' className='h-12 shrink-0 cursor-pointer rounded-full bg-[#8f2328] px-6 font-[family-name:var(--font-display)] text-[0.875rem] font-semibold text-white transition hover:brightness-110'>
					Search
				</button>
			</span>
			{shown ? (
				<div className='absolute inset-x-0 top-full mt-3 max-h-[min(30rem,62svh)] overflow-y-auto rounded-[1.5rem] bg-white p-2 text-left text-[#191713] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.6)] [scrollbar-width:thin]'>
					{!data ? (
						<p role='status' className='px-4 py-3 text-[0.875rem] text-[#5c574c]'>
							Searching…
						</p>
					) : !data.total ? (
						<p className='px-4 py-3 text-[0.875rem] text-[#5c574c]'>Nothing by that name.</p>
					) : (
						<div className={pending ? 'opacity-60' : undefined}>
							{[...groups].map(([kind, hits]) => (
								<section key={kind} className='py-1.5'>
									<h2 className='px-4 pb-1 pt-2 font-[family-name:var(--font-display)] text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-[#8f2328]'>{kind}</h2>
									<ul>
										{hits.slice(0, 4).map((h) => (
											<li key={h.href + h.title}>
												<a href={h.href} className='block rounded-xl px-4 py-2 hover:bg-[#f1ede6] focus:bg-[#f1ede6] focus:outline-none'>
													<span className='block truncate text-[0.9375rem] font-semibold leading-6'>{h.title}</span>
													<span className='block truncate text-[0.78125rem] text-[#5c574c]'>{h.detail}</span>
												</a>
											</li>
										))}
									</ul>
								</section>
							))}
							<a
								href={`/search?q=${encodeURIComponent(q)}`}
								className='mt-1 flex items-center justify-end gap-1.5 rounded-xl border-t border-[#ece7dd] px-4 py-3 text-[0.8125rem] font-semibold text-[#8f2328] hover:bg-[#f1ede6]'
							>
								All {data.total.toLocaleString('en-PH')} results <ArrowRightIcon size={13} weight='bold' aria-hidden='true' />
							</a>
						</div>
					)}
				</div>
			) : null}
		</form>
	)
}
