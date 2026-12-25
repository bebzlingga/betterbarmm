import { FISCAL_YEARS, LATEST_YEAR, budgetFor, formatNumber, percent, peso, pesoShort } from '@betterbarmm/budget-data'
import { BarRows } from './page-figures'
import { GREY, PartsBar, TONES, YearHero, type HeroPart } from './year-hero'
import lgu from '../../../../datasets/lgu/barmm-lgu.json'

/* Each area's people, PSA 2024 census, to put the itemised projects per resident. Maguindanao before the 2022
   split is its two provinces together; Sulu, which left the region, and region-wide projects have no figure. */
const PEOPLE = new Map((lgu as { provinces: { name: string; population: number }[] }).provinces.map((p) => [p.name, p.population]))
PEOPLE.set('Maguindanao', (PEOPLE.get('Maguindanao del Norte') ?? 0) + (PEOPLE.get('Maguindanao del Sur') ?? 0))

/* ============================================================
   The itemised projects: how much each year, where, and what

   The areas are a whole: every project is under exactly one, so
   they stack into a year's column. The kinds are not: a project
   can be two things at once, a road with a bridge on it, so the
   kinds together come to more than the projects cost, and they
   are only ever listed.
   ============================================================ */

/** The areas in the page's colours. Maguindanao is one province in the older Acts and two in the newer, so both halves are one here. */
const AREAS: HeroPart[] = [
	{ key: 'lds', label: 'Lanao del Sur', tone: TONES[0]! },
	{ key: 'mag', label: 'Maguindanao, both provinces', tone: TONES[1]! },
	{ key: 'sulu', label: 'Sulu', tone: TONES[2]! },
	{ key: 'tawi', label: 'Tawi-Tawi', tone: TONES[3]! },
	{ key: 'other', label: 'Everywhere else', tone: GREY },
]
const areaKey = (name: string) => (/^Maguindanao/.test(name) ? 'mag' : ({ 'Lanao del Sur': 'lds', Sulu: 'sulu', 'Tawi-Tawi': 'tawi' }[name] ?? 'other'))

const YEARS = [...FISCAL_YEARS].reverse().map((year) => {
	const amounts: Record<string, number> = {}
	for (const group of budgetFor(year).projectsByProvince) amounts[areaKey(group.province)] = (amounts[areaKey(group.province)] ?? 0) + group.total
	return { year, amounts }
})

export function ProjectHero({ fy }: { fy: number }) {
	const { budget, projects, projectsTotal } = budgetFor(fy)
	return (
		<YearHero path='/projects' fy={fy} standard={LATEST_YEAR} label={`For construction the Act names project by project, FY ${fy}`} parts={AREAS} years={YEARS}>
			<p>
				{formatNumber(projects.length)} projects, {percent((projectsTotal / budget.total) * 100, 1)} of the Act. Everywhere else is Basilan, the Special Geographic Area and Cotabato City. Works paid for
				through an office’s general programs are not named one by one, so they are not here.
			</p>
		</YearHero>
	)
}

/** The same projects as two lists: by area, with what it comes to for each resident, and by kind of work. */
export function ProjectLists({ fy }: { fy: number }) {
	const { projectsByProvince, projectKinds } = budgetFor(fy)
	const areas = [...projectsByProvince].sort((a, b) => b.total - a.total)
	const kinds = [...projectKinds].sort((a, b) => b.total - a.total)
	const count = (n: number) => `${formatNumber(n)} ${n === 1 ? 'project' : 'projects'}`
	const bar = (tone: string, amount: number, of: number) => <PartsBar parts={[{ key: 'all', label: 'Total', tone }]} amounts={{ all: amount }} of={of} />
	return (
		<>
			<div className='grid grid-cols-1 items-start gap-4 lg:grid-cols-2'>
				<BarRows
					narrow
					head='By area'
					rows={areas.map((g) => {
						const people = PEOPLE.get(g.province)
						return {
							key: g.province,
							name: g.province,
							bar: bar(AREAS.find((a) => a.key === areaKey(g.province))!.tone, g.total, areas[0]!.total),
							note: `${count(g.projects.length)}${people ? `, ₱${formatNumber(Math.round(g.total / people))} for each resident` : ''}`,
							value: pesoShort(g.total),
							title: peso(g.total),
						}
					})}
				/>
				<BarRows
					narrow
					head='By kind of work'
					rows={kinds.map((k) => ({ key: k.kind, name: k.kind, bar: bar('var(--accent)', k.total, kinds[0]!.total), note: count(k.count), value: pesoShort(k.total), title: peso(k.total) }))}
				/>
			</div>
			<p className='mt-4 text-[0.75rem] leading-6 text-[var(--ink-3)]'>
				Residents are PSA’s 2024 census, used for every year. An area whose roads are funded through an office’s general programs looks thinner here than it is.
			</p>
		</>
	)
}
