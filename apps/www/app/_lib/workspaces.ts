import type { Workspace } from '../_components/workspace-index'
import { SECTORS_LISTED, sectors } from './sectors'

/**
 * What a reader is looking for, in the order the front page groups them.
 *
 * Every workspace and project names one, so a new one lands in a group the
 * day it is added. A reader does not know or care which is a workspace and
 * which a project; they know whether they are after a law, a peso or a place.
 */
export const TOPICS = [
	{ key: 'government', title: 'Laws & elections', lead: 'Who governs, and what they decided' },
	{ key: 'money', title: 'Public money', lead: 'What is spent, bought and promised' },
	{ key: 'sectors', title: 'Sectors', lead: 'A whole field in one place' },
	{ key: 'services', title: 'Services & safety', lead: 'What offices offer, and what is risky' },
	{ key: 'places', title: 'Places & culture', lead: 'Where to go, what to read, what is made here' },
	{ key: 'data', title: 'Data', lead: 'The records underneath, to download' },
] as const

export type Topic = (typeof TOPICS)[number]['key']

const SECTOR_TOPIC: Record<string, Topic> = {
	'business-economy': 'money',
	'taxes-finance': 'money',
	'law-justice': 'government',
}

/** A record of a different kind: a page on this site rather than a workspace of its own. */
export type Project = {
	key: 'accidents' | 'preparedness' | 'plan' | 'crafts' | 'map' | 'data' | 'analytics' | 'services'
	label: string
	topic: Topic
	href?: string
	measure: string
	blurb: string
	state: 'live' | 'soon'
}

/** Every workspace, in the order the front page shows them. */
export const workspaces: Workspace[] = [
	{
		label: 'Budget',
		topic: 'money',
		href: 'https://budget.betterbarmm.com',
		blurb:
			'Every enacted appropriation by sector, office, program and project, traced to the page of the Act it was printed on.',
		measure: 'GAAB FY 2020–2026',
		state: 'live',
	},
	{
		label: 'Local government',
		topic: 'government',
		href: 'https://lgu.betterbarmm.com',
		blurb:
			'Every province, city, municipality and barangay in the region — population, land area, and the officials elected to each.',
		measure: 'LGU directory',
		state: 'live',
	},
	{
		label: 'Legislation',
		topic: 'government',
		href: 'https://legislation.betterbarmm.com',
		blurb:
			'Bills, autonomy acts, resolutions, committees, and the members who filed them — with the stage each measure has reached.',
		measure: 'Bangsamoro Parliament',
		state: 'live',
	},
	{
		label: 'Election',
		topic: 'government',
		href: 'https://election.betterbarmm.com',
		blurb:
			'Parties, candidates, districts, and sectoral seats for the 2026 Parliamentary Elections, with the source record behind each one.',
		measure: '2026 Parliament',
		state: 'live',
	},
	{
		label: 'Public works',
		topic: 'money',
		blurb: 'Infrastructure projects, their cost, their contractor, and whether they were finished.',
		measure: 'Infrastructure',
		state: 'planned',
	},
	{
		label: 'Procurement',
		topic: 'money',
		href: 'https://procurement.betterbarmm.com',
		blurb:
			'Every bid notice a BARMM government office has posted on PhilGEPS since 2019, its approved budget, and who won the contract.',
		measure: 'PhilGEPS 2019–2026',
		state: 'live',
	},
	{
		label: 'Public services',
		topic: 'services',
		href: '/services',
		blurb: 'What each regional office, province, city and town offers the public: who it is for, what to bring, the fee and how long it takes.',
		measure: 'Citizen’s Charters',
		state: 'live',
	},
	{
		label: 'Education',
		topic: 'sectors',
		href: 'https://education.betterbarmm.com',
		blurb:
			'Every school in the region, public and private, on a map and town by town, with its learners each year; how learners do against the plan; the scholarships on offer; and what the budget gives education.',
		measure: 'DepEd SY 2025–26 · MBHTE',
		state: 'live',
	},
	{
		label: 'Library',
		topic: 'places',
		href: 'https://library.betterbarmm.com',
		blurb:
			'The books written about the Bangsamoro and its peoples, who wrote and published them, where each can be bought, borrowed or read free, and the magazines the region’s own offices put out.',
		measure: 'Books · Authors · Magazines',
		state: 'live',
	},
	{
		label: 'Travel & Places',
		topic: 'places',
		href: 'https://travel.betterbarmm.com',
		blurb:
			'Beaches, islands, lakes, mosques and heritage sites to browse like stays, with what to do and eat, where to sleep, how to get there and an honest account of the security picture in each area.',
		measure: '131 places, seven areas',
		// The only workspace here that is written rather than captured, and its
		// pages say so: everything else on this index promises a record traced to
		// the body that published it, and this one cannot make that promise.
		state: 'live',
	},
	// The sector workspaces stay off the front page everywhere for now (user decision); their pages open by URL in development.
	...(SECTORS_LISTED ? sectors : []).map(
		(s): Workspace => ({ label: s.title, topic: SECTOR_TOPIC[s.slug] ?? 'services', href: `/sectors/${s.slug}`, blurb: s.lead, measure: 'In development', state: 'live' }),
	),
]

/** The projects: records of a different kind, each a page on this site rather than a workspace of its own. */
export const projects: Project[] = [
	{
		key: 'accidents',
		label: 'Incident Watch',
		topic: 'services',
		href: '/incidents',
		measure: 'Since 2019',
		blurb: 'Road crashes, sea mishaps, fires, floods and shootings across the region, mapped from the news, every report linked.',
		state: 'live',
	},
	{
		key: 'preparedness',
		label: 'Preparedness',
		topic: 'services',
		href: '/preparedness',
		measure: 'Project NOAH Hazards',
		blurb: 'Flood, landslide and storm surge hazard for every barangay, with the evacuation sites, hospitals and offices nearest each.',
		state: 'live',
	},
	{
		key: 'plan',
		label: 'Development Plan Scorecard',
		topic: 'money',
		href: '/development-plan',
		measure: 'BDP 2023–2028',
		blurb: 'The regional plan’s targets for poverty, jobs, farms, tourism, schools, health, housing, forests and peace, each beside the latest published figure.',
		state: 'live',
	},
	{
		key: 'crafts',
		label: 'Crafts',
		topic: 'places',
		href: '/crafts',
		measure: 'Weaves, Brass, Gongs',
		blurb: 'The weaves, mats, brass and gongs of the region: where each is made, who makes it, and where to see it.',
		state: 'live',
	},
	{
		key: 'map',
		label: 'Map of the Bangsamoro',
		topic: 'places',
		href: '/#bangsamoro-map',
		measure: 'Every building, hill and river',
		blurb: 'One map of all 108 municipalities and cities in 3D: hills from satellite heights, every building, the rivers and roads, and the history of each landmark.',
		state: 'live',
	},
	{
		key: 'data',
		label: 'Open Data',
		topic: 'data',
		href: '/data',
		measure: 'CSV and JSON',
		blurb: 'The records underneath every workspace as tables anyone can download, each with its source and every column described.',
		state: 'live',
	},
	{
		key: 'analytics',
		label: 'Analytics',
		topic: 'data',
		href: '/analytics',
		measure: 'Our own count',
		blurb: 'What is read across BetterBARMM: each workspace and page, where readers come from, on what, and when, counted by the site itself.',
		state: 'live',
	},
	{
		key: 'services',
		label: 'Programs & Services',
		topic: 'services',
		measure: 'Citizen’s Charters',
		blurb: 'What each office offers, who it is for, and what to bring, from its own Citizen’s Charter.',
		state: 'soon',
	},
]
