import type { Metadata } from 'next'
import Link from 'next/link'
import { Masthead, TABLE_CARD, TABLE_HEAD, TD as CELL, TH as HEAD, TR, peso } from '../_components/parts'
import { nationalWorks } from '../_lib/dpwh'
import { mpw } from '../_lib/mpw'
import { works } from '../_lib/works'

export const metadata: Metadata = {
	title: 'By town',
	description: 'Every BARMM town and city by its public works: the Ministry of Public Works’ projects in its tracker, the projects the Bangsamoro budget names in it since FY 2020, and the DPWH contracts let inside it since 2016.',
}

// A table on a rounded card, its head on a warm tint, as procurement's (user decision: the travel look).
const TH = HEAD
const TD = CELL

type Town = { area: string; areaName: string; slug: string; name: string; mCount: number; mCost: number; count: number; amount: number; dCount: number; dCost: number }

export default function TownsPage() {
	const towns = new Map<string, Town>()
	const at = (area: string, areaName: string, slug: string, name: string) => {
		const k = `${area}/${slug}`
		const t = towns.get(k) ?? { area, areaName, slug, name, mCount: 0, mCost: 0, count: 0, amount: 0, dCount: 0, dCost: 0 }
		towns.set(k, t)
		return t
	}
	for (const p of mpw) {
		if (!p.town || !p.area || !p.areaName) continue
		const t = at(p.area, p.areaName, p.town.slug, p.town.name)
		t.mCount += 1
		t.mCost += p.cost
	}
	for (const w of works) {
		if (!w.town || !w.area) continue
		const t = at(w.area, w.areaName, w.town.slug, w.town.name)
		t.count += 1
		t.amount += w.amount
	}
	for (const w of nationalWorks) {
		const t = at(w.area, w.areaName, w.town.slug, w.town.name)
		t.dCount += 1
		t.dCost += w.cost ?? 0
	}
	const rows = [...towns.values()].sort((a, b) => b.mCost + b.dCost - (a.mCost + a.dCost))
	const unplaced = works.filter((w) => !w.town)
	const q = (t: Town) => `area=${encodeURIComponent(t.areaName)}&q=${encodeURIComponent(t.name)}`

	return (
		<>
			<Masthead
				kicker='Public works · Bangsamoro'
				name='By town'
				note='Each town and city by three records of what is built in it: the ministry’s own tracker, the projects the Bangsamoro budget names there, and the contracts DPWH let there. Most of the budget’s projects are in the tracker too; DPWH is a separate builder with separate money.'
			/>
			<section className='bb-container bb-section'>
				<div className={TABLE_CARD}>
					<table className='w-full min-w-[58rem] border-collapse text-left text-[0.875rem]'>
						<thead>
							<tr className={TABLE_HEAD}>
								<th scope='col' className={`${TH} w-12`}>#</th>
								<th scope='col' className={TH}>Town or city</th>
								<th scope='col' className={`${TH} text-right`}>Ministry projects</th>
								<th scope='col' className={`${TH} text-right`}>Their cost</th>
								<th scope='col' className={`${TH} text-right`}>In the budget</th>
								<th scope='col' className={`${TH} text-right`}>Appropriated</th>
								<th scope='col' className={`${TH} text-right`}>DPWH projects</th>
								<th scope='col' className={`${TH} text-right`}>In contracts</th>
							</tr>
						</thead>
						<tbody>
							{rows.map((t, i) => (
								<tr key={`${t.area}/${t.slug}`} className={TR}>
									<td className={`${TD} num text-[var(--ink-3)]`}>{i + 1}</td>
									<td className={TD}>
										<span className='font-semibold text-[var(--ink)]'>{t.name}</span>
										{t.area !== 'cotabato-city' ? <span className='text-[var(--ink-3)]'> · {t.areaName}</span> : null}
									</td>
									<td className={`${TD} num text-right`}>
										{t.mCount ? (
											<Link href={`/?${q(t)}`} className='rule-link'>
												{t.mCount}
											</Link>
										) : (
											<span className='text-[var(--ink-mute)]'>—</span>
										)}
									</td>
									<td className={`${TD} num whitespace-nowrap text-right font-bold text-[var(--ink)]`}>{t.mCost ? peso(t.mCost) : ''}</td>
									<td className={`${TD} num text-right`}>
										{t.count ? (
											<Link href={`/?view=acts&${q(t)}`} className='rule-link'>
												{t.count}
											</Link>
										) : (
											<span className='text-[var(--ink-mute)]'>—</span>
										)}
									</td>
									<td className={`${TD} num whitespace-nowrap text-right font-bold text-[var(--ink)]`}>{t.amount ? peso(t.amount) : ''}</td>
									<td className={`${TD} num text-right`}>
										{t.dCount ? (
											<Link href={`/dpwh?${q(t)}`} className='rule-link'>
												{t.dCount}
											</Link>
										) : (
											<span className='text-[var(--ink-mute)]'>—</span>
										)}
									</td>
									<td className={`${TD} num whitespace-nowrap text-right font-bold text-[var(--ink)]`}>{t.dCost ? peso(t.dCost) : ''}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
				<p className='mt-8 text-[0.8125rem] leading-6 text-[var(--ink-3)]'>
					The ministry&rsquo;s projects are counted where its tracker places them, so Sulu&rsquo;s, and the{' '}
					{mpw.filter((p) => !p.town && p.areaName !== 'Sulu').length.toLocaleString('en-PH')} others whose place names no town in the
					directory, are not in the table. {unplaced.length.toLocaleString('en-PH')} of the budget&rsquo;s projects ({peso(unplaced.reduce((s, w) => s + w.amount, 0))}) name no town the
					directory knows: inter-town roads, sitios named alone, and Sulu&rsquo;s, whose towns left the region in 2024. They are in
					the full list under their province. Every DPWH project here has a town, by its map point or its description.
				</p>
			</section>
		</>
	)
}
