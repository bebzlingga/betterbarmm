import { BooksIcon, BrainIcon, BuildingsIcon, ChartLineIcon, GraduationCapIcon, MapPinAreaIcon, CheckSquareOffsetIcon, CoinsIcon, DatabaseIcon, DiamondsFourIcon, MapTrifoldIcon, HouseIcon, ScrollIcon, ShoppingCartIcon, SirenIcon, TargetIcon, UmbrellaIcon } from '@phosphor-icons/react/ssr'

/* The estate: its workspaces and its projects, one list each, read by the strip's switches and by the guide. */

/** The groups the workspaces fall in, as the front page groups them. */
export const GROUPS = ['Start here', 'Laws & elections', 'Public money', 'Sectors', 'Places & culture'] as const

/** The live workspaces, each in its group and with a line on what it holds. */
export const WORKSPACES = [
	{ key: 'home', href: 'https://betterbarmm.com', label: 'Discover BARMM', icon: HouseIcon, group: 'Start here', blurb: 'The region, its government and every record' },
	{ key: 'legislation', href: 'https://legislation.betterbarmm.com', label: 'Legislation', icon: ScrollIcon, group: 'Laws & elections', blurb: 'Bills, laws and the members who filed them' },
	{ key: 'election', href: 'https://election.betterbarmm.com', label: 'Election', icon: CheckSquareOffsetIcon, group: 'Laws & elections', blurb: 'Parties, candidates and districts' },
	{ key: 'lgu', href: 'https://lgu.betterbarmm.com', label: 'Local Government', icon: BuildingsIcon, group: 'Laws & elections', blurb: 'Every province, town and barangay' },
	{ key: 'budget', href: 'https://budget.betterbarmm.com', label: 'Budget', icon: CoinsIcon, group: 'Public money', blurb: 'What each year’s Act sets aside' },
	{ key: 'procurement', href: 'https://procurement.betterbarmm.com', label: 'Procurement', icon: ShoppingCartIcon, group: 'Public money', blurb: 'Bids, contracts and who won them' },
	{ key: 'education', href: 'https://education.betterbarmm.com', label: 'Education', icon: GraduationCapIcon, group: 'Sectors', blurb: 'Every school, its learners and scholarships' },
	{ key: 'library', href: 'https://library.betterbarmm.com', label: 'Library', icon: BooksIcon, group: 'Places & culture', blurb: 'Books on the Bangsamoro and where to find them' },
	{ key: 'travel', href: 'https://travel.betterbarmm.com', label: 'Travel & Places', icon: MapPinAreaIcon, group: 'Places & culture', blurb: 'Beaches, islands, mosques and heritage' },
] as const

export type WorkspaceKey = (typeof WORKSPACES)[number]['key']

/** The projects: records of a different kind, each a page on the landing
 *  site rather than a workspace of its own, listed from every workspace. */
export const PROJECTS = [
	{ key: 'accidents', href: 'https://betterbarmm.com/incidents', label: 'Incident Watch', icon: SirenIcon, blurb: 'Crashes, fires, floods and shootings, mapped from the news' },
	{ key: 'preparedness', href: 'https://betterbarmm.com/preparedness', label: 'Preparedness', icon: UmbrellaIcon, blurb: 'Hazards for every barangay and the evacuation sites near it' },
	{ key: 'plan', href: 'https://betterbarmm.com/development-plan', label: 'Plan scorecard', icon: TargetIcon, blurb: 'The regional plan’s targets beside the latest figures' },
	{ key: 'crafts', href: 'https://betterbarmm.com/crafts', label: 'Crafts', icon: DiamondsFourIcon, blurb: 'Weaves, mats, brass and gongs, and where each is made' },
	{ key: 'map', href: 'https://betterbarmm.com/#bangsamoro-map', label: 'Map', icon: MapTrifoldIcon, blurb: 'Every building, hill and river of the region in 3D, with each landmark’s history' },
	{ key: 'data', href: 'https://betterbarmm.com/data', label: 'Open data', icon: DatabaseIcon, blurb: 'Every workspace’s records as tables to download' },
	{ key: 'analytics', href: 'https://betterbarmm.com/analytics', label: 'Analytics', icon: ChartLineIcon, blurb: 'What is read across the site: workspaces, pages, where readers come from' },
	{ key: 'brain', href: 'https://betterbarmm.com/#brain', label: 'Brain', icon: BrainIcon, blurb: 'A map of every source, dataset and workspace on the site' },
] as const

export type ProjectKey = (typeof PROJECTS)[number]['key']
