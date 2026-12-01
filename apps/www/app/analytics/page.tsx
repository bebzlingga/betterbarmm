import type { Metadata } from 'next'
import Link from 'next/link'
import { getAnalytics, type AnalyticsReport } from '@betterbarmm/db'
import { GetInvolved } from '../_components/get-involved'
import { Masthead } from '../_components/masthead'
import { SiteHeader } from '../_components/site-header'
import { pageMeta } from '../_lib/seo'

export const metadata: Metadata = pageMeta({
	title: 'Analytics',
	description:
		'What is read across BetterBARMM, counted by the site itself: views and visitors for every workspace and page, where readers come from, their country, city and device, and the hours they read.',
	path: '/analytics',
})

/* ============================================================
   The estate's own analytics (user decision: our own count, not a
   third party's): every page of betterbarmm.com and its workspaces,
   from the collector at /api/hit. Counts only; the rows behind them
   are not public and keep no IP. Filtered by period and workspace
   through the address, so it works without script.
   ============================================================ */

const PERIODS = [
	{ days: 1, label: '24 hours' },
	{ days: 7, label: '7 days' },
	{ days: 30, label: '30 days' },
	{ days: 90, label: '90 days' },
	{ days: 365, label: '12 months' },
]

const WORKSPACES: Record<string, string> = {
	home: 'Discover BARMM',
	legislation: 'Legislation',
	election: 'Election',
	lgu: 'Local Government',
	budget: 'Budget',
	procurement: 'Procurement',
	education: 'Education',
	health: 'Health',
	library: 'Library',
	travel: 'Travel & Places',
	'public-works': 'Public Works',
}

const wsName = (key: string) => WORKSPACES[key] ?? key
const pageUrl = (ws: string, path: string) => `${ws === 'home' ? 'https://betterbarmm.com' : `https://${ws}.betterbarmm.com`}${path}`

const n = (v: number | null | undefined) => (v ?? 0).toLocaleString('en-PH')
const pct = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : '—')
const duration = (s: number | null | undefined) => (s == null ? '—' : s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`)

const regions = new Intl.DisplayNames(['en'], { type: 'region' })
const languages = new Intl.DisplayNames(['en'], { type: 'language' })
const country = (code: string) => {
	try {
		return code ? (regions.of(code) ?? code) : 'Unknown'
	} catch {
		return code || 'Unknown'
	}
}
const language = (code: string) => {
	try {
		return code ? (languages.of(code) ?? code) : 'Unknown'
	} catch {
		return code || 'Unknown'
	}
}

/** A referring host as a reader would name it. */
const source = (host: string) => {
	if (!host) return 'Typed or bookmarked'
	const ours = host.match(/^(?:www\.)?(?:([a-z-]+)\.)?betterbarmm\.com$/)
	if (ours) return `BetterBARMM · ${wsName(ours[1] ?? 'home')}`
	if (/(^|\.)facebook\.com$|^fb\.me$/.test(host)) return 'Facebook'
	if (/(^|\.)google\.[a-z.]+$/.test(host)) return 'Google'
	if (/(^|\.)bing\.com$/.test(host)) return 'Bing'
	if (/^t\.co$|(^|\.)(x|twitter)\.com$/.test(host)) return 'X'
	if (/(^|\.)instagram\.com$/.test(host)) return 'Instagram'
	if (/(^|\.)youtube\.com$/.test(host)) return 'YouTube'
	if (/(^|\.)linkedin\.com$|^lnkd\.in$/.test(host)) return 'LinkedIn'
	if (/(^|\.)chatgpt\.com$|(^|\.)openai\.com$/.test(host)) return 'ChatGPT'
	if (/(^|\.)claude\.ai$/.test(host)) return 'Claude'
	if (/(^|\.)perplexity\.ai$/.test(host)) return 'Perplexity'
	return host.replace(/^www\./, '')
}

/** The referring hosts merged under the names a reader knows them by (l.facebook.com and m.facebook.com are both Facebook). */
const bySource = (rows: AnalyticsReport['sources']) => {
	const merged = new Map<string, number>()
	for (const row of rows) merged.set(source(row.host), (merged.get(source(row.host)) ?? 0) + row.sessions)
	return [...merged].sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ key: label, value, label }))
}

const SCREENS: Record<number, string> = { 0: 'Phone, under 640px', 640: 'Tablet, 640–1,023px', 1024: 'Laptop, 1,024–1,439px', 1440: 'Large screen, 1,440px and up' }
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const SECTION = 'bb-container border-t border-[var(--rule)] py-[clamp(3rem,6vw,5rem)]'
const CARD = 'rounded-[1.25rem] border border-[var(--rule)] bg-[var(--paper)] p-5 sm:p-6'
const LINK = 'underline decoration-[var(--rule)] underline-offset-4 transition hover:decoration-[var(--accent)]'

function Head({ title, note }: { title: string; note?: string }) {
	return (
		<div>
			<h2 className='section-title'>{title}</h2>
			{note ? <p className='mt-3 max-w-3xl bb-body text-[var(--ink-2)]'>{note}</p> : null}
		</div>
	)
}

/** A change on the period before, or nothing to compare with. */
function Change({ now, before, days }: { now: number; before: number; days: number }) {
	if (!before) return <span className='text-[var(--ink-mute)]'>nothing to compare yet</span>
	const d = Math.round(((now - before) / before) * 100)
	return (
		<span className={d >= 0 ? 'text-[#2f6b4f] dark:text-[#7fc9a1]' : 'text-[var(--accent)]'}>
			{d >= 0 ? '▲' : '▼'} {Math.abs(d)}% <span className='text-[var(--ink-3)]'>on the {days === 1 ? 'day' : `${days} days`} before</span>
		</span>
	)
}

/** A ranked list with a thin share bar under each row. */
function Ranked({ title, rows, unit = 'views', empty = 'None yet.' }: { title: string; rows: { label: React.ReactNode; value: number; note?: string; key: string }[]; unit?: string; empty?: string }) {
	const max = Math.max(1, ...rows.map((r) => r.value))
	const total = rows.reduce((s, r) => s + r.value, 0)
	return (
		<div className={CARD}>
			<div className='flex items-baseline justify-between gap-4'>
				<h3 className='label'>{title}</h3>
				<span className='label text-[var(--ink-mute)]'>{unit}</span>
			</div>
			{rows.length ? (
				<ul className='mt-4 space-y-3'>
					{rows.map((r) => (
						<li key={r.key}>
							<div className='flex items-baseline justify-between gap-4 text-[0.875rem]'>
								<span className='min-w-0 truncate text-[var(--ink)]'>
									{r.label}
									{r.note ? <span className='ml-2 text-[0.75rem] text-[var(--ink-3)]'>{r.note}</span> : null}
								</span>
								<span className='shrink-0 tabular-nums text-[var(--ink-2)]'>
									{n(r.value)} <span className='ml-1 inline-block w-9 text-right text-[0.75rem] text-[var(--ink-mute)]'>{pct(r.value, total)}</span>
								</span>
							</div>
							<div className='mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--rule-soft)]'>
								<div className='h-full rounded-full bg-[var(--accent)]' style={{ width: `${(r.value / max) * 100}%` }} />
							</div>
						</li>
					))}
				</ul>
			) : (
				<p className='mt-4 text-[0.875rem] text-[var(--ink-3)]'>{empty}</p>
			)}
		</div>
	)
}

/** Upright bars, each with its figure on hover. */
function Columns({ bars, height = 'h-40' }: { bars: { key: string; value: number; label: string; tip: string }[]; height?: string }) {
	const max = Math.max(1, ...bars.map((b) => b.value))
	// Few enough labels to read on a phone.
	const every = Math.ceil(bars.length / 6)
	return (
		<div>
			<div className={`flex items-end gap-[2px] ${height}`}>
				{bars.map((b) => (
					<div key={b.key} className='group relative flex h-full min-w-0 flex-1 items-end'>
						<div
							className='w-full rounded-t-[4px] bg-[var(--accent)] opacity-85 transition-opacity group-hover:opacity-100'
							style={{ height: `${Math.max(b.value ? 2 : 0, (b.value / max) * 100)}%` }}
						/>
						<span className='pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[var(--ink)] px-2.5 py-1.5 text-[0.75rem] text-[var(--paper)] opacity-0 shadow-lg transition-opacity group-hover:opacity-100'>
							{b.tip}
						</span>
					</div>
				))}
			</div>
			<div className='mt-2 flex gap-[2px] border-t border-[var(--rule)] pt-2'>
				{bars.map((b, i) => (
					<span key={b.key} className='min-w-0 flex-1 overflow-visible whitespace-nowrap text-[0.6875rem] text-[var(--ink-3)]'>
						{i % every === 0 ? b.label : ''}
					</span>
				))}
			</div>
		</div>
	)
}

/** Every day of the period, a day with no views kept as a gap. */
function dailyBars(r: AnalyticsReport) {
	const byDay = new Map(r.daily.map((d) => [d.day, d]))
	const today = new Date(new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' }))
	return Array.from({ length: r.days }, (_, i) => {
		const d = new Date(today)
		d.setUTCDate(d.getUTCDate() - (r.days - 1 - i))
		const key = d.toISOString().slice(0, 10)
		const row = byDay.get(key)
		const label = d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', timeZone: 'UTC' })
		return { key, value: row?.views ?? 0, label, tip: `${label}: ${n(row?.views)} views, ${n(row?.visitors)} visitors` }
	})
}

function Filters({ days, ws }: { days: number; ws?: string }) {
	const href = (d: number, w?: string) => `/analytics?days=${d}${w ? `&w=${w}` : ''}`
	const chip = (on: boolean) =>
		`rounded-full border px-3.5 py-1.5 text-[0.8125rem] font-semibold transition ${on ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]' : 'border-[var(--rule)] text-[var(--ink-2)] hover:border-[var(--ink)]'}`
	return (
		<div className='flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between'>
			<nav aria-label='Workspace' className='flex flex-wrap gap-2'>
				<Link href={href(days)} className={chip(!ws)} aria-current={!ws ? 'page' : undefined}>
					Whole site
				</Link>
				{Object.entries(WORKSPACES).map(([key, label]) => (
					<Link key={key} href={href(days, key)} className={chip(ws === key)} aria-current={ws === key ? 'page' : undefined}>
						{label}
					</Link>
				))}
			</nav>
			<nav aria-label='Period' className='flex shrink-0 flex-wrap gap-2'>
				{PERIODS.map((p) => (
					<Link key={p.days} href={href(p.days, ws)} className={chip(days === p.days)} aria-current={days === p.days ? 'page' : undefined}>
						{p.label}
					</Link>
				))}
			</nav>
		</div>
	)
}

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ days?: string; w?: string }> }) {
	const sp = await searchParams
	const days = PERIODS.find((p) => p.days === Number(sp.days))?.days ?? 30
	const ws = sp.w && WORKSPACES[sp.w] ? sp.w : undefined
	const r = await getAnalytics(days, ws)
	const t = r?.totals
	const since = r?.since ? new Date(r.since).toLocaleDateString('en-PH', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Manila' }) : null
	const period = PERIODS.find((p) => p.days === days)!.label

	return (
		<main className='min-h-screen bg-[var(--paper)] text-[var(--ink)]'>
			<SiteHeader activeItem='analytics' />
			<Masthead
				brand
				label='Analytics'
				lines={['What is read,', 'across BetterBARMM.']}
				muted={[1]}
				standfirst={`Every page viewed on betterbarmm.com and its ${Object.keys(WORKSPACES).length - 1} workspaces, counted by the site itself${since ? ` since ${since}` : ''}. No IP address is kept and nothing is stored in your browser; only the totals are shown.`}
			/>

			<section className='bb-container pb-10 pt-10'>
				<Filters days={days} ws={ws} />
			</section>

			{!r || !t || !t.views ? (
				<section className={SECTION}>
					<div className={`${CARD} tv-wash`}>
						<p className='item-title font-title'>Nothing counted {r ? `in the last ${period}` : 'yet'}{ws ? ` on ${wsName(ws)}` : ''}.</p>
						<p className='mt-2 bb-body text-[var(--ink-2)]'>
							{r ? 'Try a longer period or the whole site.' : 'Counting begins once the collector is switched on; figures appear here as pages are read.'}
						</p>
					</div>
				</section>
			) : (
				<>
					{/* ---- The period in figures ---- */}
					<section className='bb-container pb-[clamp(3rem,6vw,5rem)]'>
						<dl className='grid gap-px overflow-hidden rounded-[1.25rem] border border-[var(--rule)] bg-[var(--rule-soft)] grid-cols-2 lg:grid-cols-4'>
							{[
								{ label: 'Pages viewed', value: n(t.views), change: <Change now={t.views} before={r.previous.views} days={days} /> },
								{ label: 'Visitors', value: n(t.visitors), change: <Change now={t.visitors} before={r.previous.visitors} days={days} /> },
								{ label: 'Visits', value: n(t.sessions), change: <Change now={t.sessions} before={r.previous.sessions} days={days} /> },
								{ label: 'Reading now', value: n(r.now.sessions), change: <span className='text-[var(--ink-3)]'>{n(r.now.views)} pages in the last 30 minutes</span> },
								{ label: 'Pages per visit', value: (r.sessionStats.perSession ?? 0).toLocaleString('en-PH'), change: <span className='text-[var(--ink-3)]'>{n(t.pages)} different pages read</span> },
								{ label: 'Time on a page', value: duration(t.seconds), change: <span className='text-[var(--ink-3)]'>on average, while it stayed open</span> },
								{ label: 'Left after one page', value: pct(r.sessionStats.bounced, t.sessions), change: <span className='text-[var(--ink-3)]'>{n(r.sessionStats.bounced)} of {n(t.sessions)} visits</span> },
								{ label: 'Visits across workspaces', value: pct(r.sessionStats.multiWorkspace, t.sessions), change: <span className='text-[var(--ink-3)]'>{n(r.sessionStats.multiWorkspace)} visits opened 2 or more</span> },
							].map((s) => (
								<div key={s.label} className='bg-[var(--paper)] px-5 py-5 sm:px-6'>
									<dt className='label'>{s.label}</dt>
									<dd className='num mt-2 font-[family-name:var(--font-display)] text-[clamp(1.75rem,3vw,2.5rem)] font-extrabold leading-none tracking-[-0.03em]'>{s.value}</dd>
									<dd className='mt-2 text-[0.8125rem]'>{s.change}</dd>
								</div>
							))}
						</dl>
					</section>

					{/* ---- Day by day ---- */}
					{days > 1 ? (
						<section className={SECTION}>
							<Head title='Day by day' note={`Pages viewed each day of the last ${period}, Manila time. Point at a bar for its day.`} />
							<div className={`${CARD} mt-8`}>
								<Columns bars={dailyBars(r)} />
							</div>
						</section>
					) : null}

					{/* ---- The workspaces ---- */}
					{!ws ? (
						<section className={SECTION}>
							<Head title='Workspaces' note='Which parts of the site are read, and how deeply. Open one for its own figures.' />
							<div className='mt-8 overflow-x-auto rounded-[1.25rem] border border-[var(--rule)]'>
								<table className='w-full min-w-[44rem] border-collapse text-left text-[0.875rem]'>
									<thead className='tv-wash'>
										<tr className='border-b border-[var(--rule)]'>
											{['Workspace', 'Pages viewed', 'Share', 'Visitors', 'Visits', 'Pages read', 'Time on a page'].map((h, i) => (
												<th key={h} className={`label px-4 py-3 font-semibold first:pl-5 last:pr-5 ${i ? 'text-right' : ''}`}>{h}</th>
											))}
										</tr>
									</thead>
									<tbody>
										{r.workspaces.map((w) => (
											<tr key={w.workspace} className='border-b border-[var(--rule-soft)] last:border-0 hover:bg-[color-mix(in_srgb,var(--ink)_3%,transparent)]'>
												<td className='px-4 py-3 pl-5'>
													<Link href={`/analytics?days=${days}&w=${w.workspace}`} className={`font-semibold text-[var(--ink)] ${LINK}`}>{wsName(w.workspace)}</Link>
												</td>
												<td className='px-4 py-3 text-right tabular-nums'>{n(w.views)}</td>
												<td className='px-4 py-3'>
													<div className='ml-auto flex w-32 items-center gap-2'>
														<div className='h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--rule-soft)]'>
															<div className='h-full rounded-full bg-[var(--accent)]' style={{ width: `${(w.views / r.workspaces[0].views) * 100}%` }} />
														</div>
														<span className='w-9 text-right text-[0.75rem] tabular-nums text-[var(--ink-3)]'>{pct(w.views, t.views)}</span>
													</div>
												</td>
												<td className='px-4 py-3 text-right tabular-nums'>{n(w.visitors)}</td>
												<td className='px-4 py-3 text-right tabular-nums'>{n(w.sessions)}</td>
												<td className='px-4 py-3 text-right tabular-nums'>{n(w.pages)}</td>
												<td className='px-4 py-3 pr-5 text-right tabular-nums'>{duration(w.seconds)}</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
						</section>
					) : null}

					{/* ---- The pages ---- */}
					<section className={SECTION}>
						<Head title='Most-read pages' note={`The ${Math.min(60, r.pages.length)} pages viewed most in the last ${period}${ws ? ` on ${wsName(ws)}` : ''}.`} />
						<div className='mt-8 overflow-x-auto rounded-[1.25rem] border border-[var(--rule)]'>
							<table className='w-full min-w-[44rem] border-collapse text-left text-[0.875rem]'>
								<thead className='tv-wash'>
									<tr className='border-b border-[var(--rule)]'>
										{['#', 'Page', ...(ws ? [] : ['Workspace']), 'Pages viewed', 'Visitors', 'Time on page'].map((h, i) => (
											<th key={h} className={`label px-4 py-3 font-semibold first:pl-5 last:pr-5 ${i > (ws ? 1 : 2) ? 'text-right' : ''}`}>{h}</th>
										))}
									</tr>
								</thead>
								<tbody>
									{r.pages.map((p, i) => (
										<tr key={p.workspace + p.path} className='border-b border-[var(--rule-soft)] align-top last:border-0 hover:bg-[color-mix(in_srgb,var(--ink)_3%,transparent)]'>
											<td className='px-4 py-3 pl-5 tabular-nums text-[var(--ink-mute)]'>{i + 1}</td>
											<td className='max-w-[28rem] px-4 py-3'>
												<a href={pageUrl(p.workspace, p.path)} className={`block truncate font-semibold text-[var(--ink)] ${LINK}`}>{p.title || p.path}</a>
												<span className='mt-0.5 block truncate font-mono text-[0.75rem] text-[var(--ink-3)]'>{p.path}</span>
											</td>
											{ws ? null : <td className='whitespace-nowrap px-4 py-3 text-[var(--ink-2)]'>{wsName(p.workspace)}</td>}
											<td className='px-4 py-3 text-right tabular-nums'>{n(p.views)}</td>
											<td className='px-4 py-3 text-right tabular-nums'>{n(p.visitors)}</td>
											<td className='px-4 py-3 pr-5 text-right tabular-nums'>{duration(p.seconds)}</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					</section>

					{/* ---- How visits begin and end ---- */}
					<section className={SECTION}>
						<Head title='Where visits begin and end' note='The first page a visit opened on, and how many left from it without reading another; and the last page read before leaving.' />
						<div className='mt-8 grid gap-4 lg:grid-cols-2'>
							<Ranked
								title='First page'
								unit='visits'
								rows={r.entries.map((e) => ({ key: e.workspace + e.path, value: e.sessions, note: `${pct(e.bounced, e.sessions)} left`, label: <a href={pageUrl(e.workspace, e.path)} className={LINK}>{ws ? e.path : `${wsName(e.workspace)} ${e.path}`}</a> }))}
							/>
							<Ranked
								title='Last page'
								unit='visits'
								rows={r.exits.map((e) => ({ key: e.workspace + e.path, value: e.sessions, label: <a href={pageUrl(e.workspace, e.path)} className={LINK}>{ws ? e.path : `${wsName(e.workspace)} ${e.path}`}</a> }))}
							/>
						</div>
					</section>

					{/* ---- Where readers come from ---- */}
					<section className={SECTION}>
						<Head title='Where readers come from' note='The site a visit arrived from, and the moves readers make from one workspace to another.' />
						<div className='mt-8 grid gap-4 lg:grid-cols-2'>
							<Ranked title='Arrived from' unit='visits' rows={bySource(r.sources)} />
							<Ranked title='Between workspaces' rows={r.moves.map((m) => ({ key: m.from + m.to, value: m.views, label: `${wsName(m.from)} → ${wsName(m.to)}` }))} empty='No moves between workspaces yet.' />
						</div>
					</section>

					{/* ---- Where they are ---- */}
					<section className={SECTION}>
						<Head title='Where readers are' note='The country and city the connection is from, as the host reads it; a phone on mobile data often shows the city its network routes through.' />
						<div className='mt-8 grid gap-4 lg:grid-cols-2'>
							<Ranked title='Countries' rows={r.countries.map((c) => ({ key: c.country || 'unknown', value: c.views, note: `${n(c.visitors)} visitors`, label: country(c.country) }))} />
							<Ranked title='Cities' rows={r.cities.slice(0, Math.max(10, r.countries.length)).map((c) => ({ key: c.city + c.region + c.country, value: c.views, note: c.country === 'PH' ? undefined : country(c.country), label: c.city }))} empty='No city known yet.' />
						</div>
					</section>

					{/* ---- On what ---- */}
					<section className={SECTION}>
						<Head title='What they read on' note='The kind of device, the browser and system it runs, the language it is set to and the width of its screen.' />
						<div className='mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3'>
							<Ranked title='Device' rows={r.devices.map((d) => ({ key: d.name, value: d.views, label: d.name || 'Unknown' }))} />
							<Ranked title='Screen' rows={r.screens.map((s) => ({ key: String(s.min), value: s.views, label: SCREENS[s.min] }))} />
							<Ranked title='Browser' rows={r.browsers.map((d) => ({ key: d.name, value: d.views, label: d.name || 'Unknown' }))} />
							<Ranked title='System' rows={r.systems.map((d) => ({ key: d.name, value: d.views, label: d.name || 'Unknown' }))} />
							<Ranked title='Language' rows={r.languages.map((d) => ({ key: d.name, value: d.views, label: language(d.name) }))} />
						</div>
					</section>

					{/* ---- When ---- */}
					<section className={SECTION}>
						<Head title='When they read' note='Pages viewed by hour of the day and day of the week, Manila time.' />
						<div className='mt-8 grid gap-4 lg:grid-cols-[2fr_1fr]'>
							<div className={CARD}>
								<h3 className='label mb-5'>By hour</h3>
								<Columns
									height='h-32'
									bars={Array.from({ length: 24 }, (_, h) => {
										const v = r.hours.find((x) => x.hour === h)?.views ?? 0
										const label = h === 0 ? '12am' : h < 12 ? `${h}am` : h === 12 ? '12pm' : `${h - 12}pm`
										return { key: String(h), value: v, label, tip: `${label}: ${n(v)} views` }
									})}
								/>
							</div>
							<div className={CARD}>
								<h3 className='label mb-5'>By day</h3>
								<Columns
									height='h-32'
									bars={WEEKDAYS.map((d, i) => {
										const v = r.weekdays.find((x) => x.day === i + 1)?.views ?? 0
										return { key: d, value: v, label: d, tip: `${d}: ${n(v)} views` }
									})}
								/>
							</div>
						</div>
					</section>
				</>
			)}

			{/* ---- How it is counted ---- */}
			<section className='bb-container pb-[clamp(3rem,6vw,5rem)]'>
				<p className='border-t border-[var(--rule-soft)] pt-6 text-[0.8125rem] leading-[1.7] text-[var(--ink-3)]'>
					How this is counted: each workspace tells BetterBARMM&rsquo;s own collector the page it opened, the site the reader came from (its name only, not the link), the browser&rsquo;s language
					and screen width, and how long the page stayed open. The host adds the country and city of the connection. No IP address is stored: a visitor is a key scrambled from the day, the
					connection and the browser, so the same reader on another day, browser or network counts again, and several readers behind one connection can count once. A visit is one
					visitor&rsquo;s run of pages with no gap longer than 30 minutes, across workspaces. Search engines and other robots are left out, as are readers whose browsers block the count.
					Nothing is stored in your browser. Figures are live and change as pages are read.
				</p>
			</section>

			<GetInvolved />
		</main>
	)
}
