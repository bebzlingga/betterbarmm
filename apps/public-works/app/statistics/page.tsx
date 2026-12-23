import type { Metadata } from 'next'
import type { Icon } from '@phosphor-icons/react'
import {
	AnchorIcon,
	BankIcon,
	BasketballIcon,
	BookOpenTextIcon,
	BridgeIcon,
	CloudRainIcon,
	DotsThreeCircleIcon,
	DropIcon,
	FirstAidKitIcon,
	MosqueIcon,
	RoadHorizonIcon,
	SolarPanelIcon,
	StorefrontIcon,
	StudentIcon,
	TractorIcon,
	UsersThreeIcon,
	WavesIcon,
} from '@phosphor-icons/react/ssr'
import Link from 'next/link'
import { Figures, Masthead, SectionHead, peso } from '../_components/parts'
import { nationalWorks } from '../_lib/dpwh'
import { byAdministration, contractors, fundLabel, mpw, mpwAreas, mpwByAct, mpwYears, type MpwProject } from '../_lib/mpw'
import { workYears, works } from '../_lib/works'
import { Columns, Donut, HBars, Split, type Series } from './charts'

export const metadata: Metadata = {
	title: 'Statistics',
	description: 'The Ministry of Public Works’ projects counted: what the money bought, from roads to solar street lights, how much of it is finished, where it went, what a kilometre of road costs, who builds them, and how the budget’s projects show up in its tracker.',
	alternates: { canonical: '/statistics' },
}

const n = (x: number) => x.toLocaleString('en-PH')
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '–')
const short = (v: number) => (v >= 1e9 ? `₱${(v / 1e9).toFixed(v >= 1e10 ? 0 : 1)}B` : v >= 1e6 ? `₱${Math.round(v / 1e6)}M` : v >= 1e3 ? `₱${Math.round(v / 1e3)}K` : `₱${Math.round(v)}`)
const S = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)', 'var(--s6)']
const DONE: Series[] = [
	{ name: 'Completed', color: 'var(--s1)' },
	{ name: 'Not completed', color: 'var(--s2)' },
]
const median = (xs: number[]) => {
	const s = [...xs].sort((a, b) => a - b)
	return s.length ? (s.length % 2 ? s[(s.length - 1) / 2]! : (s[s.length / 2 - 1]! + s[s.length / 2]!) / 2) : 0
}
/** A road's length in kilometres, when the tracker gives one in km or m. */
const km = (p: MpwProject) => {
	const m = p.length?.toLowerCase().replace(/,/g, '').match(/^\s*([\d.]+)\s*(km|kms|kilometers?|m|meters?|lm|l\.m\.?)\s*$/)
	if (!m) return null
	const v = Number(m[1]) / (m[2]!.startsWith('k') ? 1 : 1000)
	return v > 0.05 && v < 60 ? v : null
}

/* What the money bought, read off each project's title: the first item whose words it has, in this order (a solar
   street light before a street, a seawall before flood control, a farm-to-market road before a road). */
const ITEMS: [string, RegExp, Icon][] = [
	['Solar street lights', /solar.*light|light.*solar|street ?light|lamp ?post/, SolarPanelIcon],
	['Mosques', /mosque|masjid/, MosqueIcon],
	['Madaris', /madras/, BookOpenTextIcon],
	['School buildings', /school|classroom|learning cent/, StudentIcon],
	['Health facilities', /health|hospital|clinic|infirmary|birthing/, FirstAidKitIcon],
	['Multi-purpose halls', /multi[- ]?purpose|\bmph\b/, UsersThreeIcon],
	['Government buildings', /municipal hall|barangay hall|government cent|office building|admin\w* building|capitol/, BankIcon],
	['Markets', /market/, StorefrontIcon],
	['Sports facilities', /gym|covered court|sports|basketball|grandstand|oval/, BasketballIcon],
	['Water systems', /water|spring|deep well|potable|reservoir|cistern/, DropIcon],
	['Seawalls and shore protection', /seawall|sea wall|shore protection|coastal/, WavesIcon],
	['Flood control and drainage', /flood|drainage|canal|revetment|slope protection|dike|riprap|culvert/, CloudRainIcon],
	['Ports and wharves', /\bport\b|wharf|jetty|causeway|landing/, AnchorIcon],
	['Bridges', /bridge/, BridgeIcon],
	['Farm-to-market roads', /farm[- ]to[- ]market|\bfmr\b/, TractorIcon],
	['Roads', /road|street|highway|concreting|bypass|boulevard/, RoadHorizonIcon],
]
const OTHER: [string, RegExp, Icon] = ['Other works', /$^/, DotsThreeCircleIcon]
const itemOf = (title: string) => (ITEMS.find(([, rx]) => rx.test(title.toLowerCase())) ?? OTHER)[0]

/** A chart under its own small heading and a rule, no card. */
const Chart = ({ title, note, children, wide = false }: { title: string; note?: React.ReactNode; children: React.ReactNode; wide?: boolean }) => (
	<section className={`min-w-0 border-t border-[var(--rule)] pt-6 ${wide ? 'lg:col-span-2' : ''}`}>
		<h3 className='font-[family-name:var(--font-display)] text-[1.125rem] font-extrabold leading-tight tracking-[-0.02em] text-[var(--ink)]'>{title}</h3>
		{note ? <p className='mt-1.5 text-[0.8125rem] leading-6 text-[var(--ink-3)]'>{note}</p> : null}
		<div className='mt-6'>{children}</div>
	</section>
)
/* The light band: halfway from the page's paper to --paper-2, lighter than the shared token (user decision), in either theme.
   --band-bg is what the charts' axis labels mask their gridline with, so they sit on the band and not on a white box. */
const TINT = '[--band-bg:color-mix(in_srgb,var(--paper-2)_50%,var(--paper))] bg-[var(--band-bg)]'
/** A section of the page: its heading, then its charts two to a row; `tint` puts it on the light band. */
const Band = ({ title, note, children, tint = false }: { title: string; note?: React.ReactNode; children: React.ReactNode; tint?: boolean }) => (
	<section className={tint ? TINT : ''}>
		<div className='bb-container bb-section'>
			<SectionHead title={title} note={note} />
			<div className='mt-10 grid gap-x-14 gap-y-14 lg:grid-cols-2'>{children}</div>
		</div>
	</section>
)

export default function Statistics() {
	// sums of money leave out the costs that look mis-entered; counts keep every project
	const fair = mpw.filter((p) => !p.costNote)
	const money = (ps: MpwProject[]) => ps.reduce((s, p) => s + (p.costNote ? 0 : p.cost), 0)
	const done = (ps: MpwProject[]) => ps.filter((p) => p.status === 'completed').length
	const last = mpwYears.at(-1)!
	const open = mpw.filter((p) => p.status === 'ongoing')
	const late = open.filter((p) => p.year != null && p.year <= last - 3)
	const year = (y: number) => mpw.filter((p) => p.year === y)

	const bought = [...ITEMS, OTHER]
		.map(([k, , icon]) => {
			const ps = fair.filter((p) => itemOf(p.title) === k)
			const fin = ps.filter((p) => p.status === 'completed')
			return { k, icon, total: money(ps), done: money(fin), count: ps.length, finished: fin.length }
		})
		.filter((x) => x.count)
		.sort((a, b) => (a.k === OTHER[0] ? 1 : b.k === OTHER[0] ? -1 : b.total - a.total))

	const areas = mpwAreas.map((a) => ({ a, ps: mpw.filter((p) => p.areaName === a) })).sort((x, y) => money(y.ps) - money(x.ps))
	const funds = [...new Set(fair.map((p) => p.fund ?? ''))].map((f) => ({ f, v: money(fair.filter((p) => (p.fund ?? '') === f)) })).sort((a, b) => b.v - a.v)
	const roads = fair.filter((p) => p.kind === 'Road' && p.cost > 0).map((p) => ({ p, km: km(p) })).filter((r): r is { p: MpwProject; km: number } => r.km != null)
	const perKm = mpwYears.map((y) => ({ y, xs: roads.filter((r) => r.p.year === y).map((r) => r.p.cost / r.km) })).filter((r) => r.xs.length >= 15)
	const byCost = [...contractors].sort((a, b) => b.cost - a.cost)
	const firmCost = byCost.reduce((s, c) => s + c.cost, 0)
	const dpwhSince = nationalWorks.filter((w) => w.year != null && w.year >= 2020)
	const both = [...new Set([...mpwYears.filter((y) => y >= 2020), ...dpwhSince.map((w) => w.year!)])].sort()
	const biggest = [...fair].sort((a, b) => b.cost - a.cost).slice(0, 10)

	return (
		<>
			<Masthead
				kicker='Public works · Statistics'
				name='The works, counted'
				note='What the Ministry of Public Works’ money bought, how much of it is finished, where it went, what a kilometre of road costs, who builds it, and how the budget’s projects show up on the ground.'
			/>

			<Figures
				title='At a glance'
				note={`From the ministry’s tracker, E-BARMM, ${mpwYears[0]} to ${last}. Sums of money leave out the ${n(mpw.length - fair.length)} costs that look mis-entered. The bars are by the year a project was funded.`}
				years={mpwYears}
				items={[
					{ value: n(mpw.length), label: 'Projects in the tracker', series: mpwYears.map((y) => year(y).length) },
					{ value: short(money(mpw)), label: 'Their cost', series: mpwYears.map((y) => money(year(y))) },
					{ value: pct(done(mpw), mpw.length), label: `Completed (${n(done(mpw))})`, series: mpwYears.map((y) => (done(year(y)) / year(y).length) * 100) },
					{ value: n(late.length), label: `Not completed after 3+ years (${short(money(late))})`, series: mpwYears.map((y) => late.filter((p) => p.year === y).length) },
				]}
			/>

			{/* the page's lead: what the money bought, an item a row */}
			<section className='bb-container bb-section'>
				<SectionHead title='What the money bought' note='Each project sorted by what its title says it builds. The bar is the share of that money in projects the tracker marks completed; the rest is still being built.' />
				<div className='mt-6 flex flex-wrap gap-x-5 gap-y-1.5 text-[0.75rem] text-[var(--ink-2)]'>
					{DONE.map((x) => (
						<span key={x.name} className='flex items-center gap-2'>
							<span aria-hidden='true' className='size-2.5 rounded-full' style={{ background: x.color }} />
							{x.name === 'Completed' ? 'In completed projects' : 'In projects not completed'}
						</span>
					))}
				</div>
				<ul className='mt-5 border-t border-[var(--rule)]'>
					{bought.map(({ k, icon: Icon, total, done: fin, count, finished }) => (
						<li key={k} className='grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-x-4 border-b border-[var(--rule-soft)] py-3.5 sm:grid-cols-[2.5rem_minmax(0,14rem)_minmax(0,1fr)_6rem] sm:gap-x-6'>
							<span aria-hidden='true' className='grid size-10 place-items-center rounded-full bg-[color-mix(in_srgb,var(--accent)_9%,var(--paper))] text-[var(--accent)]'>
								<Icon size={19} weight='duotone' />
							</span>
							<span className='min-w-0'>
								<span className='block text-[0.9375rem] font-semibold text-[var(--ink)]'>{k}</span>
								<span className='num block text-[0.75rem] text-[var(--ink-3)]'>
									{n(count)} projects · {n(finished)} completed
								</span>
							</span>
							<span className='col-span-3 col-start-2 row-start-2 mt-2 flex h-5 gap-[2px] overflow-hidden rounded-[4px] sm:col-span-1 sm:col-start-3 sm:row-start-1 sm:mt-0' title={`${k}: ${short(fin)} in completed projects, ${short(total - fin)} in projects not completed`}>
								<span className='num grid place-items-center text-[0.6875rem] font-semibold text-white' style={{ width: `${(fin / (total || 1)) * 100}%`, background: DONE[0]!.color }}>
									{fin / (total || 1) > 0.15 ? pct(fin, total) : ''}
								</span>
								<span style={{ width: `${((total - fin) / (total || 1)) * 100}%`, background: DONE[1]!.color }} />
							</span>
							<span className='num text-right font-[family-name:var(--font-display)] text-[1.0625rem] font-extrabold text-[var(--ink)]'>{short(total)}</span>
						</li>
					))}
				</ul>
				<p className='mt-5 text-[0.8125rem] leading-6 text-[var(--ink-3)]'>The cost is the contract amount the tracker gives. The tracker records no payments, so &ldquo;in completed projects&rdquo; is the money that went into finished work, not money paid out.</p>
			</section>

			<Band tint title='Finished, and not' note={`${n(open.length)} projects, ${short(money(open))}, are not marked completed. ${n(late.length)} of them were funded in ${last - 3} or before: late, or finished and not yet updated in the tracker.`}>
				<Chart title='Projects a year, by the year funded' wide>
					<Columns label='Projects by fund year, completed and not' series={DONE} fmt={n} data={mpwYears.map((y) => ({ label: String(y), values: [done(year(y)), year(y).length - done(year(y))], tip: `${pct(done(year(y)), year(y).length)} completed` }))} />
				</Chart>
				<Chart title='By province' note='The share of each province’s projects marked completed.'>
					<Split label='Completed and not, by province' series={DONE} rows={areas.map(({ a, ps }) => ({ key: a, label: <Link href={`/?area=${encodeURIComponent(a)}`} className='rule-link'>{a}</Link>, values: [done(ps), ps.length - done(ps)] }))} />
				</Chart>
				<Chart title='What the record leaves out' note='Out of every project in the tracker.'>
					<HBars
						label='Gaps in the tracker'
						rows={[
							{ key: 'map', label: 'Not drawn on the map', value: mpw.filter((p) => !p.at).length, display: n(mpw.filter((p) => !p.at).length), sub: pct(mpw.filter((p) => !p.at).length, mpw.length) },
							{ key: 'firm', label: 'No contractor named', value: mpw.filter((p) => !p.contractor).length, display: n(mpw.filter((p) => !p.contractor).length), sub: pct(mpw.filter((p) => !p.contractor).length, mpw.length) },
							{ key: 'photo', label: 'Completed, no photo', value: mpw.filter((p) => p.status === 'completed' && !p.photos).length, display: n(mpw.filter((p) => p.status === 'completed' && !p.photos).length), sub: pct(mpw.filter((p) => p.status === 'completed' && !p.photos).length, done(mpw)) },
							{ key: 'cost', label: 'Cost looks mis-entered', value: mpw.length - fair.length, display: n(mpw.length - fair.length), sub: pct(mpw.length - fair.length, mpw.length) },
						]}
					/>
					<p className='mt-6 text-right text-[0.8125rem]'>
						<Link href='/?status=ongoing' className='rule-link font-semibold'>
							Every project not completed
						</Link>
					</p>
				</Chart>
			</Band>

			<Band title='Where the money went' note='By province and by fund, and year by year.'>
				<Chart title='By province' note='Sulu left the region in 2024; its projects before then are kept.'>
					<HBars label='Cost by province' rows={areas.map(({ a, ps }) => ({ key: a, label: <Link href={`/?area=${encodeURIComponent(a)}`} className='rule-link'>{a}</Link>, value: money(ps), display: short(money(ps)), sub: `${n(ps.length)} projects` }))} />
				</Chart>
				<Chart title='By fund'>
					<Donut
						label='Cost by fund'
						fmt={short}
						center={[short(money(fair)), 'in all']}
						slices={[
							...funds.slice(0, 5).map((x, i) => ({ name: x.f ? fundLabel(x.f).replace(/ \(.*\)$/, '') : 'Not given', value: x.v, color: S[i]! })),
							{ name: 'All others', value: funds.slice(5).reduce((s, x) => s + x.v, 0), color: 'var(--s-rest)' },
						]}
					/>
				</Chart>
				<Chart title='A year' wide>
					<Columns label='Cost by fund year' series={[{ name: 'Cost', color: 'var(--s1)' }]} fmt={short} data={mpwYears.map((y) => ({ label: String(y), values: [money(year(y))], tip: `${n(year(y).length)} projects` }))} />
				</Chart>
			</Band>

			<Band tint title='Prices and builders' note={`What a kilometre of road costs, and who holds the work: ${n(contractors.length)} contractors are named; ${n(byAdministration)} projects were done by a district office itself.`}>
				<Chart title='A kilometre of road' wide note={`The middle cost per kilometre of the ${n(roads.length)} road projects that give a length, a year (years with 15 or more). Width, surface and terrain vary, so it is a guide, not a price.`}>
					<Columns label='Median road cost per kilometre, by fund year' series={[{ name: 'Middle cost per km', color: 'var(--s1)' }]} fmt={short} data={perKm.map(({ y, xs }) => ({ label: String(y), values: [median(xs)], tip: `${n(xs.length)} roads` }))} />
				</Chart>
				<Chart title='How much the largest hold' note='The cost of the projects with a named contractor.'>
					<Donut
						label='Share of contractor cost'
						fmt={short}
						center={[short(firmCost), 'to contractors']}
						slices={[
							{ name: 'The 10 largest', value: byCost.slice(0, 10).reduce((s, c) => s + c.cost, 0), color: S[0]! },
							{ name: 'The next 40', value: byCost.slice(10, 50).reduce((s, c) => s + c.cost, 0), color: S[1]! },
							{ name: `The other ${n(Math.max(0, byCost.length - 50))}`, value: byCost.slice(50).reduce((s, c) => s + c.cost, 0), color: S[2]! },
						]}
					/>
				</Chart>
				<Chart title='The busiest'>
					<HBars label='Contractors by projects' rows={contractors.slice(0, 8).map((c) => ({ key: c.slug, label: <Link href={`/contractors/${c.slug}`} className='rule-link'>{c.name}</Link>, value: c.projects.length, display: n(c.projects.length), sub: short(c.cost) }))} />
					<p className='mt-6 text-right text-[0.8125rem]'>
						<Link href='/contractors' className='rule-link font-semibold'>
							Every contractor
						</Link>
					</p>
				</Chart>
			</Band>

			<Band title='The budget and the ground' note='The projects each year’s Act names for the ministry, how many its tracker files, and the national department building beside it.'>
				<Chart title='The Acts’ projects, found in the tracker'>
					<Columns
						label='Budget Act projects found and not found in the tracker'
						series={[
							{ name: 'Found in the tracker', color: 'var(--s1)' },
							{ name: 'Not found', color: 'var(--s2)' },
						]}
						fmt={n}
						data={workYears.map((y) => {
							const ws = works.filter((w) => w.year === y)
							const f = ws.filter((w) => mpwByAct.has(w.id)).length
							return { label: `FY ${y}`, values: [f, ws.length - f], tip: `${pct(f, ws.length)} found · ${short(ws.reduce((s, w) => s + w.amount, 0))} appropriated` }
						})}
					/>
				</Chart>
				<Chart title='The ministry and DPWH, a year' note='Each one’s projects in the region since 2020, by cost.'>
					<Columns
						label='Ministry and DPWH cost by year'
						grouped
						series={[
							{ name: 'Ministry of Public Works', color: 'var(--s1)' },
							{ name: 'DPWH (national)', color: 'var(--s2)' },
						]}
						fmt={short}
						data={both.map((y) => ({ label: String(y), values: [money(year(y)), dpwhSince.filter((w) => w.year === y).reduce((s, w) => s + (w.cost ?? 0), 0)] }))}
					/>
				</Chart>
			</Band>

			<section className={TINT}>
				<div className='bb-container bb-section'>
					<SectionHead title='The largest projects' note='By the tracker’s cost, leaving out the costs that look mis-entered.' />
					<ol className='mt-10 border-t border-[var(--rule)]'>
						{biggest.map((p, i) => (
							<li key={p.id} className='grid grid-cols-[2rem_minmax(0,1fr)_auto] items-baseline gap-x-4 border-b border-[var(--rule-soft)] py-4'>
								<span className='num font-[family-name:var(--font-display)] text-[0.875rem] font-bold text-[var(--ink-3)]'>{i + 1}</span>
								<span className='min-w-0'>
									<Link href={`/projects/${p.id}`} className='block text-[0.9375rem] font-semibold text-[var(--ink)] hover:underline'>
										{p.title}
									</Link>
									<span className='mt-0.5 block text-[0.75rem] text-[var(--ink-3)]'>{[itemOf(p.title), p.year, p.town?.name ?? p.townName, p.areaName, p.status === 'completed' ? 'Completed' : 'Not completed'].filter(Boolean).join(' · ')}</span>
								</span>
								<span className='num whitespace-nowrap text-right text-[0.9375rem] font-bold text-[var(--ink)]'>{peso(p.cost)}</span>
							</li>
						))}
					</ol>
					<p className='mt-10 text-[0.8125rem] leading-6 text-[var(--ink-3)]'>
						Counted off the ministry&rsquo;s tracker, E-BARMM, the budget Acts and DPWH&rsquo;s transparency portal; what each holds and how it is read is on{' '}
						<Link href='/sources' className='rule-link'>
							Sources
						</Link>
						. Costs are as the records give them; the {n(mpw.length - fair.length)} tracker costs that look mis-entered are counted as projects but left out of the sums of money. A few
						large ones the check cannot catch remain, such as a ₱5B government centre in Basilan.
					</p>
				</div>
			</section>
		</>
	)
}
