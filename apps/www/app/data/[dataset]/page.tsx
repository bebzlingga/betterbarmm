import { ArrowSquareOutIcon, BracketsCurlyIcon, DownloadSimpleIcon, FileCsvIcon } from '@phosphor-icons/react/dist/ssr'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { GetInvolved } from '../../_components/get-involved'
import { Masthead } from '../../_components/masthead'
import { SiteHeader } from '../../_components/site-header'
import { datasetBySlug, datasets, fileSize, licenceAnchor, rowsIn, type Table } from '../../_lib/open-data'
import { pageMeta } from '../../_lib/seo'

export function generateStaticParams() {
	return datasets.map((d) => ({ dataset: d.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ dataset: string }> }): Promise<Metadata> {
	const { dataset } = await params
	const d = datasetBySlug(dataset)
	if (!d) return {}
	return pageMeta({ title: `${d.title} · Open data`, description: d.summary, path: `/data/${d.slug}` })
}

const LINK = 'underline decoration-[var(--rule)] underline-offset-4 transition hover:decoration-[var(--accent)]'

/** A sample cell as it reads in the file, cut short so a long title does not stretch the table. */
const cell = (value: unknown) => {
	if (value == null || value === '') return '—'
	const s = typeof value === 'number' ? value.toLocaleString('en-PH', { maximumFractionDigits: 4 }) : String(value)
	return s.length > 60 ? `${s.slice(0, 58)}…` : s
}

/** A column of amounts or counts, set right-aligned. */
const figure = (c: { type: string }) => c.type === 'number' || c.type === 'peso'

function Download({ table }: { table: Table }) {
	const file = 'inline-flex items-center gap-2 rounded-full border border-[var(--rule)] px-5 py-2.5 text-[0.84375rem] font-semibold text-[var(--ink)] transition hover:bg-[var(--ink)] hover:text-[var(--paper)]'
	return (
		<div className='flex flex-wrap gap-2'>
			<a href={table.files.csv.href} download className={file}>
				<FileCsvIcon size={18} aria-hidden='true' />
				CSV <span className='font-normal opacity-70'>{fileSize(table.files.csv.bytes)}</span>
				<DownloadSimpleIcon size={14} weight='bold' aria-hidden='true' />
			</a>
			<a href={table.files.json.href} download className={file}>
				<BracketsCurlyIcon size={18} aria-hidden='true' />
				JSON <span className='font-normal opacity-70'>{fileSize(table.files.json.bytes)}</span>
				<DownloadSimpleIcon size={14} weight='bold' aria-hidden='true' />
			</a>
		</div>
	)
}

export default async function DatasetPage({ params }: { params: Promise<{ dataset: string }> }) {
	const { dataset } = await params
	const d = datasetBySlug(dataset)
	if (!d) notFound()

	const facts = [
		{ label: 'Source', value: <a href={d.source.href} target='_blank' rel='noreferrer' className={LINK}>{d.source.label}</a> },
		{ label: 'Licence', value: <><Link href={licenceAnchor(d.licence)} className={LINK}>{d.licence}</Link>{d.licenceNote ? <span className='mt-1 block text-[var(--ink-3)]'>{d.licenceNote}</span> : null}</> },
		{ label: 'Covers', value: d.coverage },
		{ label: 'Read it as pages', value: <a href={d.workspace} className={`inline-flex items-center gap-1 ${LINK}`}>{d.workspace.replace('https://', '')} <ArrowSquareOutIcon size={13} aria-hidden='true' /></a> },
	]

	return (
		<main className='min-h-screen bg-[var(--paper)] text-[var(--ink)]'>
			<SiteHeader activeItem='data' />
			<Masthead
				brand
				label={`Open data · ${d.tables.length} ${d.tables.length === 1 ? 'table' : 'tables'} · ${rowsIn(d).toLocaleString('en-PH')} rows`}
				lines={[d.title]}
				standfirst={d.summary}
			/>

			<nav aria-label='Breadcrumb' className='bb-container pt-8 text-[0.8125rem] text-[var(--ink-3)]'>
				<Link href='/data' className={LINK}>
					Open data
				</Link>{' '}
				/ {d.title}
			</nav>

			{/* The dataset at a glance: its four facts side by side across the page, what to know before using it under them. */}
			<section className='bb-container pb-[clamp(3rem,6vw,5rem)] pt-8'>
				<dl className='grid gap-px overflow-hidden rounded-[1.25rem] border border-[var(--rule)] bg-[var(--rule-soft)] sm:grid-cols-2 lg:grid-cols-4'>
					{facts.map((f) => (
						<div key={f.label} className='bg-[var(--paper)] px-5 py-5 sm:px-6'>
							<dt className='label'>{f.label}</dt>
							<dd className='mt-2 text-[0.9375rem] leading-6 text-[var(--ink-2)]'>{f.value}</dd>
						</div>
					))}
				</dl>
				{d.caveats.length ? (
					<div className='mt-4 grid gap-3 rounded-[1.25rem] border-l-4 border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_5%,var(--paper))] px-6 py-5 sm:px-8 md:grid-cols-[12rem_1fr] md:gap-8'>
						<p className='eyebrow pt-1'>Before you use it</p>
						<ul className='space-y-2'>
							{d.caveats.map((c) => (
								<li key={c} className='bb-body text-[var(--ink-2)]'>{c}</li>
							))}
						</ul>
					</div>
				) : null}
			</section>

			{d.tables.map((t) => (
				<section key={t.slug} id={t.slug} className='bb-container scroll-mt-4 border-t border-[var(--rule)] py-[clamp(3rem,6vw,5rem)]'>
					<div className='flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between'>
						<div>
							<h2 className='section-title'>
								{t.title} <span className='text-[var(--ink-mute)]'>· {t.rowCount.toLocaleString('en-PH')} rows</span>
							</h2>
							<p className='mt-3 max-w-2xl bb-body text-[var(--ink-2)]'>{t.description}</p>
						</div>
						<Download table={t} />
					</div>

					{/* Every column, said plainly: a table nobody can read the header of is not open data. */}
					<div className='mt-8 overflow-x-auto'>
						<table className='w-full min-w-[36rem] border-collapse text-left'>
							<thead>
								<tr className='border-b border-[var(--rule)]'>
									<th className='label py-2 pr-6 font-semibold'>Column</th>
									<th className='label py-2 pr-6 font-semibold'>Kind</th>
									<th className='label py-2 font-semibold'>What it holds</th>
								</tr>
							</thead>
							<tbody>
								{t.columns.map((c) => (
									<tr key={c.name} className='border-b border-[var(--rule-soft)] align-top'>
										<td className='py-2.5 pr-6 font-mono text-[0.8125rem] text-[var(--ink)]'>{c.name}</td>
										<td className='py-2.5 pr-6 text-[0.8125rem] text-[var(--ink-3)]'>{c.type}</td>
										<td className='py-2.5 text-[0.875rem] leading-6 text-[var(--ink-2)]'>{c.description}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>

					<p className='label mt-10'>The first {Math.min(5, t.rowCount)} rows</p>
					{/* Across the whole frame; figures right-aligned in even digits so a column of them reads down; a missing value faint. */}
					<div className='mt-3 overflow-x-auto rounded-[1.25rem] border border-[var(--rule)] [scrollbar-width:thin]'>
						<table className='w-full border-collapse text-left [&_td:first-child]:pl-5 [&_td:last-child]:pr-5 [&_th:first-child]:pl-5 [&_th:last-child]:pr-5'>
							<thead className='tv-wash'>
								<tr>
									{t.columns.map((c) => (
										<th
											key={c.name}
											className={`whitespace-nowrap border-b border-[var(--rule)] px-4 py-3 font-mono text-[0.75rem] font-semibold text-[var(--ink)] ${figure(c) ? 'text-right' : ''}`}
										>
											{c.name}
										</th>
									))}
								</tr>
							</thead>
							<tbody>
								{t.sample.map((row, i) => (
									<tr key={i} className='border-b border-[var(--rule-soft)] transition-colors last:border-0 hover:bg-[color-mix(in_srgb,var(--ink)_3%,transparent)]'>
										{t.columns.map((c) => {
											const v = row[c.name]
											return (
												<td
													key={c.name}
													className={`whitespace-nowrap px-4 py-3 text-[0.8125rem] ${v == null || v === '' ? 'text-[var(--ink-mute)]' : 'text-[var(--ink-2)]'} ${figure(c) ? 'text-right tabular-nums' : ''}`}
												>
													{cell(v)}
												</td>
											)
										})}
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</section>
			))}

			<GetInvolved />
		</main>
	)
}
