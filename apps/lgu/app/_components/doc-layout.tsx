import { DocToc, type TocItem } from './doc-toc'

/**
 * A page read like documentation: its summary, if it has one, in a light
 * panel across the top, then one column of text with "On this page" beside
 * it on a wide screen, folded above it on a phone.
 */
export function DocLayout({
	toc,
	summary,
	wide,
	children,
}: {
	/** "On this page"; leave it off and the text takes the full width. */
	toc?: TocItem[]
	summary?: React.ReactNode
	/** Lift the text width cap, for a page laid out in columns. */
	wide?: boolean
	children: React.ReactNode
}) {
	return (
		<div className={`bb-container bb-section grid gap-12 ${toc ? 'lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-16' : ''}`}>
			{summary ? (
				<p className={`rounded-[var(--dv-r)] bg-[color-mix(in_srgb,var(--accent)_5%,var(--paper))] px-6 py-6 text-[0.9375rem] leading-7 text-[var(--ink-2)] sm:px-9 sm:py-7 ${toc ? 'lg:col-span-2' : ''}`}>
					{summary}
				</p>
			) : null}

			{toc ? (
			<details className='rounded-[var(--dv-r)] bg-[var(--paper-2)] px-6 py-4 lg:hidden'>
				<summary className='cursor-pointer text-[0.875rem] font-semibold text-[var(--ink)]'>On this page</summary>
				<ol className='mt-3'>
					{toc.map((item) => (
						<li key={item.id}>
							<a href={`#${item.id}`} className={`block py-1 text-[0.84375rem] text-[var(--ink-2)] ${item.depth === 2 ? 'pl-4' : 'font-medium'}`}>
								{item.label}
							</a>
						</li>
					))}
				</ol>
			</details>
			) : null}

			{/* One text width for every Learn page: wide enough for its tables. */}
			<article className={`min-w-0 ${wide ? '' : 'max-w-[58rem]'}`}>{children}</article>

			{toc ? (
			<aside className='hidden lg:block'>
				<div className='sticky top-[calc(var(--sticky-top)+2rem)] max-h-[calc(100vh-var(--sticky-top)-4rem)] overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden transition-[top] duration-300'>
					<DocToc items={toc} />
				</div>
			</aside>
			) : null}
		</div>
	)
}
