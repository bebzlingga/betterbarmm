import { brain } from '../_lib/brain'
import { datasets, rowsIn } from '../_lib/open-data'
import { projects, TOPICS, workspaces } from '../_lib/workspaces'

/* What has been built, for the "What's built" dialog (#built): every live workspace,
   project and site-wide tool, with what a reader can do there, the datasets inside it
   (from the Brain, so the counts are the records' own), their sources and the
   workspaces it links to. Built once at build time; the dialog fetches it on opening. */
export const dynamic = 'force-static'

/** What a reader can do in each, written from the pages each one has. Keyed by the Brain's id. */
const CAN: Record<string, string[]> = {
	'w-legislation': [
		'Read every Bangsamoro Autonomy Act, bill and resolution, with its authors and the stage it has reached',
		'Open any member of Parliament: their committees and every measure they filed',
		'Check who was present at each sitting, from the published plenary journals',
		'Follow the latest filings and the session schedule',
		'Read the Local Governance Code and its implementing rules section by section',
		'Learn how Parliament works, from the Transition Authority to the elected Parliament',
	],
	'w-budget': [
		'See what each year’s General Appropriations Act gives every office, program and project, from FY 2020',
		'Browse the budget by sector, by office or by the projects it funds',
		'See where the region’s money comes from',
		'Follow how a budget is drafted, debated and passed',
		'Trace every figure to the page of the Act it was printed on',
	],
	'w-election': [
		'See the 2026 parliamentary election result, party by party and district by district',
		'Browse every party and candidate',
		'Read what a member of Parliament is elected to do',
	],
	'w-lgu': [
		'Open any province, city or municipality: its officials, barangays, finances and audits',
		'Compare what each town collects and spends, and its national tax allotment',
		'Read the Commission on Audit’s findings on each local government',
		'Browse ordinances other LGUs enacted, as models for the region’s councils',
		'Learn what each level of government does: devolution, local budgets and salaries',
	],
	'w-procurement': [
		'Search every bid notice a BARMM office has posted on PhilGEPS since 2019',
		'See who won each contract, and everything a supplier has won',
		'Check suppliers against the national blacklist',
		'Follow the peso from the budget to the contract, and the patterns in how offices buy',
	],
	'w-services': [
		'Find a service of a regional office or a local government: who it is for, what to bring, the fee and how long it takes',
		'See each office’s head, numbers and email beside its services',
	],
	'w-education': [
		'Find any school on the map or town by town, with its learners each school year',
		'See how learners do against the plan, and the scholarships on offer',
		'See what the budget gives education',
		'Post what a school needs, or help meet a need already posted',
	],
	'w-library': [
		'Search books about the Bangsamoro by title, author, publisher or year',
		'See where each can be bought, borrowed or read free',
		'Browse the authors and publishers, and the magazines the region’s own offices put out',
	],
	'w-places': [
		'Browse beaches, islands, lakes, mosques and heritage sites, area by area',
		'Find where to stay and what to eat, and how to get there by ferry, flight or road',
		'Plan a trip, save places for later and see what is on in the calendar',
		'Read an honest account of the security picture in each area',
	],
	'w-incidents': [
		'See road crashes, sea mishaps, fires, floods and shootings since 2019 on a map',
		'Read the dead and injured as each report gave them, with every news report linked',
		'Tell BetterBARMM of an incident that is missing or wrong',
	],
	'w-preparedness': [
		'Look up the flood, landslide and storm surge hazard of any barangay',
		'Find the evacuation sites, hospitals and offices nearest it',
	],
	'p-plan': ['See the regional development plan’s targets beside the latest published figures, area by area'],
	'w-crafts': [
		'Browse the region’s weaves, mats, brass, woodwork and gongs, and who makes each',
		'See where each is made, and where to see or buy it',
	],
	'p-map': [
		'See the whole region as one 3D map: hills, rivers, roads and every building',
		'Fly from the region down to a street, in any of the 108 municipalities and cities',
		'Read the history of each landmark, every date with its source',
	],
	'p-data': [
		'Download any table as CSV for a spreadsheet or JSON for code',
		'Read each table’s source, licence and every column described',
		'Reuse it freely, even commercially, crediting BetterBARMM',
	],
	'p-analytics': ['See what is read across the site: each workspace and page, where readers come from, their device, country and city, and the hours they read'],
	'w-directory': [
		'Find who heads each regional office, provincial office and local government, with numbers and emails',
		'Find every town’s police, fire, health and town hall lines',
	],
	'w-discover': ['Read how the Bangsamoro came to be, from the sultanates to the first elected Parliament, and how its government works'],
}

/** The front page's names for the Brain's ids. */
const WORKSPACE_ID: Record<string, string> = {
	Budget: 'w-budget',
	'Local government': 'w-lgu',
	Legislation: 'w-legislation',
	Election: 'w-election',
	Procurement: 'w-procurement',
	'Public services': 'w-services',
	Education: 'w-education',
	Library: 'w-library',
	'Travel & Places': 'w-places',
}
const PROJECT_ID: Record<string, string> = { accidents: 'w-incidents', preparedness: 'w-preparedness', plan: 'p-plan', crafts: 'w-crafts', map: 'p-map', data: 'p-data', analytics: 'p-analytics' }

export type BuiltEntry = {
	id: string
	label: string
	href: string
	measure?: string
	blurb: string
	can: string[]
	data: { label: string; count?: number; unit?: string; note: string }[]
	sources: string[]
	links: { label: string; via: string }[]
}

export function GET() {
	const { nodes, edges } = brain()
	const node = new Map(nodes.map((n) => [n.id, n]))

	const entry = (id: string, label: string, href: string, blurb: string, measure?: string): BuiltEntry => {
		const data = edges.filter((e) => e.kind === 'feeds' && e.to === id && e.from.startsWith('d-')).map((e) => node.get(e.from)!)
		const sources = [...new Set(data.flatMap((d) => edges.filter((e) => e.kind === 'feeds' && e.to === d.id && e.from.startsWith('s-')).map((e) => node.get(e.from)!.label)))]
		const links = edges
			.filter((e) => e.kind === 'join' && (e.from === id || e.to === id))
			.map((e) => ({ label: e.from === id ? e.to : e.from, via: e.label ?? '' }))
		return {
			id,
			label,
			href,
			measure,
			blurb,
			can: CAN[id] ?? [],
			data: data.map((d) => ({ label: d.label, count: d.count, unit: d.unit, note: d.note })),
			sources,
			links,
		}
	}

	const liveWorkspaces = workspaces.filter((w) => w.state === 'live' && w.href)
	const liveProjects = projects.filter((p) => p.state === 'live' && p.href)
	const tools = [
		entry('w-directory', 'Directory', '/directory', node.get('w-directory')!.note),
		entry('w-discover', 'Discover BARMM', '/discover', node.get('w-discover')!.note),
	]

	const groups = TOPICS.map((t) => ({
		key: t.key,
		title: t.title,
		lead: t.lead,
		entries: liveWorkspaces.filter((w) => w.topic === t.key).map((w) => entry(WORKSPACE_ID[w.label] ?? w.label, w.label, w.href!, w.blurb, w.measure)),
	})).filter((g) => g.entries.length)
	const shown = [...groups.flatMap((g) => g.entries), ...liveProjects.map((p) => entry(PROJECT_ID[p.key] ?? p.key, p.label, p.href!, p.blurb, p.measure)), ...tools]
	// A link names the other workspace as this dialog does, and only one the dialog shows (Health is not open yet).
	const named = new Map(shown.map((e) => [e.id, e.label]))
	for (const e of shown) e.links = e.links.filter((l) => named.has(l.label)).map((l) => ({ ...l, label: named.get(l.label)! }))

	return Response.json({
		stats: {
			workspaces: liveWorkspaces.length,
			projects: liveProjects.length,
			datasets: nodes.filter((n) => n.kind === 'dataset').length,
			sources: nodes.filter((n) => n.kind === 'source').length,
			tables: datasets.reduce((k, d) => k + d.tables.length, 0),
			rows: datasets.reduce((k, d) => k + rowsIn(d), 0),
		},
		groups,
		projects: shown.filter((e) => liveProjects.some((p) => PROJECT_ID[p.key] === e.id)),
		tools,
		// Not open yet; a planned entry already open under another name (Programs & Services is the live Public services) left out.
		coming: [...workspaces, ...projects]
			.filter((e) => e.state !== 'live' && ![...liveWorkspaces, ...liveProjects].some((l) => l.measure === e.measure))
			.map((e) => ({ label: e.label, measure: e.measure, blurb: e.blurb })),
	})
}
