'use client'

import { ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon, CaretDownIcon, CompassIcon, DatabaseIcon, DownloadSimpleIcon, EnvelopeSimpleIcon, FolderOpenIcon, MagnifyingGlassIcon, SealCheckIcon, XIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { PROJECTS, WORKSPACES, type ProjectKey, type WorkspaceKey } from './estate'

/* ============================================================
   The guide: what is inside BetterBARMM, for a first-time reader

   A walkthrough in four steps, opened from "Guide" in the strip on
   every workspace: what the site is, the workspaces and what each
   one's menu holds, the projects, and how to get around. A list at
   the left (user decision): the welcome, each workspace, each
   project, getting around; whatever is picked fills the right, and
   Back and Next walk the list in order. A workspace shows a picture
   of its front page (apps/www/public/guide, served from
   betterbarmm.com to every subdomain) and every page of its menu,
   each with what it holds. It opens
   by itself once, on a new reader's first visit to a workspace's
   front page; a cookie on .betterbarmm.com remembers it across
   every subdomain. A link to any page with #guide opens it too.

   The workspaces and projects are the switches' own lists
   (estate.ts). What each workspace's menu holds is written out
   below, from each app's navigation: a page added to a menu needs
   a line here too.
   ============================================================ */

/** A menu link: its label and path, a line for the menu, and what the page holds and lets a reader do, for the guide. */
type Section = { label: string; path: string; note: string; about?: string }
type Group = { title?: string; links: Section[] }

/** What each workspace is for, and its menu as its bar shows it. */
const INSIDE: Record<WorkspaceKey, { intro: string; groups: Group[] }> = {
	home: {
		intro: 'The front door: the region explained in chapters, the latest news, who runs each office and what each one gives.',
		groups: [
			{
				title: 'Discover BARMM',
				links: [
					{ label: 'History', path: '/discover/history', note: 'Sultanates, the peace process, the Organic Law', about: 'A long-read chapter on 6 centuries of argument over who governs the Bangsamoro, from the sultanates through the peace process to the Organic Law, with a timeline of the moments that changed the answer.' },
					{ label: 'Government', path: '/discover/governance', note: 'Parliament, the Chief Minister, the ministries', about: 'A chapter on how the region is governed: the Parliament, the Chief Minister and Cabinet, and what each ministry, commission and institution is for, with a diagram of who chooses whom.' },
					{ label: 'Local Government', path: '/discover/local-government', note: 'Provinces, cities, municipalities and barangays', about: 'A chapter on the provinces, cities, municipalities and barangays: what each unit is, which posts are on the ballot, how many of each the region has, and where to look each official up.' },
					{ label: 'People', path: '/discover/people', note: 'Moro groups, indigenous peoples, languages', about: 'A chapter on the 13 Moro groups, 3 Indigenous peoples and the settler communities who call the region home, and the languages they speak.' },
					{ label: 'Culture & Places', path: '/discover/culture-places', note: 'Mosques, islands, food, textiles', about: 'A chapter on the region as it is lived in: mosques, sandbars, lake towns, carved beams and food, set out people by people with what each one cooks, weaves and plays.' },
				],
			},
			{
				links: [
					{ label: 'Latest news', path: '/news', note: 'The region’s news from local and national outlets, gathered through the day', about: 'The region’s news laid out as a newspaper: Bangsamoro stories from its own offices and the press, sorted by desk, then the nation and the world. Search the stories; each links to the outlet that reported it.' },
					{ label: 'Directory', path: '/directory', note: 'Every regional office: its head, address and numbers', about: 'Who heads each office of the Bangsamoro Government and how to reach it, every governor, mayor and punong barangay, and the 80 Members of Parliament, in one directory you can search by office, name or place.' },
				],
			},
			{
				title: 'Services',
				links: [
					{ label: 'Regional offices', path: '/services', note: 'What the regional ministries and offices give', about: 'What the regional ministries and offices offer the public, from their Citizen’s Charters: who each service is for, what to bring, the fee and how long it takes. Search, or filter by category and audience.' },
					{ label: 'Local governments', path: '/services/lgu', note: 'What the provinces, cities and municipalities give', about: 'What the provinces, cities and municipalities offer, from their Citizen’s Charters: permits, certificates and assistance, what to bring, the fee and the time. Search or filter by category, audience and place.' },
				],
			},
			{ links: [{ label: 'Explainers', path: '/explainers', note: 'Plain-language guides to laws, budgets and decisions', about: 'Short, sourced, plain-language pieces on laws, budgets, elections, procurement and local government. Filter by topic or tag, and find longer guides from the other workspaces under Go deeper.' }] },
		],
	},
	legislation: {
		intro: 'Every law, bill and resolution of the Bangsamoro Parliament, with its sources, its status and a plain-language reading, and the members who filed them.',
		groups: [
			{ links: [{ label: 'Latest updates', path: '/latest', note: 'What was filed, passed or adopted most recently', about: 'Every step a bill or resolution took, and every act ratified, newest first, week by week over the last 8 weeks with any movement: one card a measure, each linking to it.' }] },
			{
				title: 'Registry',
				links: [
					{ label: 'Autonomy Acts', path: '/acts', note: 'The laws Parliament has passed', about: 'Every Bangsamoro Autonomy Act ratified since 2019, with its title, date, authors, sectors, amendments, source documents and a plain-language summary. Search and filter the list, or download Parliament’s full list as CSV.' },
					{ label: 'Bills', path: '/bills', note: 'Proposed laws and where each one stands', about: 'Every bill filed in the Transition Authority, September 2022 to October 2026, with the last stage each reached and which became law. Search by number, title, sector or author, filter by status, session and year, or download CSV.' },
					{ label: 'Resolutions', path: '/resolutions', note: 'What Parliament has resolved or asked for', about: 'Every resolution of Parliament, adopted and still pending, read as one list with authors, sitting and history. Search, split adopted from proposed, filter by status or sector, or download the list as CSV.' },
					{ label: 'Journal', path: '/journal', note: 'The record of each session', about: 'Every plenary journal Parliament has published, March 2019 to March 2023, read in full from the PDF. Each sitting is summarised, and its own page has the measures taken up, the debate, the amendments and the votes.' },
					{ label: 'Implementing Rules', path: '/irr', note: 'What implementing rules are, and where to find them', about: 'What Implementing Rules and Regulations are, and why a law’s real effect often lives in them. The rules themselves are not on the site yet; the page links to them in the Bangsamoro Official Gazette.' },
				],
			},
			{
				title: 'People',
				links: [
					{ label: 'First Parliament', path: '/members/elected', note: 'The members elected in 2026', about: 'The 80 Members elected on 14 September 2026: who presides, who holds cabinet seats, and every Member by district, party, sectoral or indigenous seat, each with their career, elections and relatives in public life, cited.' },
					{ label: 'Bangsamoro Transition Authority', path: '/members', note: 'The appointed Parliament before it', about: 'Everyone who served in the Bangsamoro Transition Authority, 2019 to 2026: their term, the parliaments they sat in, their role and the measures they are credited on. Search by name, role or province and filter by parliament.' },
					{ label: 'Committees', path: '/committees', note: 'Who studies each bill', about: 'The Parliament’s committees: what each has jurisdiction over, who chairs it and sits on it, and the measures referred to it, each on its own page, with an explainer of what a committee does.' },
					{ label: 'Attendance', path: '/attendance', note: 'Who was present at each session', about: 'Each Transition Authority Member’s roll-call record at every sitting with a published journal, 2019 to 2023: present, absent or on leave. Search a name and filter by year, term and attendance.' },
				],
			},
			{
				links: [
					{ label: 'Stats', path: '/stats', note: 'The record in counts and charts', about: 'The registry’s records counted and charted: bills filed and acts ratified by year, where bills stand, who files them, the Members who file the most, and what bills and acts are about by subject.' },
					{ label: 'Data', path: '/about', note: 'Where the records come from', about: 'What the registry covers and how it was compiled: the 4 steps from Parliament’s archives to this site, each archive with its known gaps, and what each sector tag means.' },
				],
			},
		],
	},
	election: {
		intro: 'The 2026 Bangsamoro Parliamentary Election: the count that filled the seats, the parties, the candidates in each district, and the source behind every line.',
		groups: [
			{
				links: [
					{ label: 'The election', path: '/', note: 'How the seats are filled', about: 'How the 2026 election filled one 80-seat Parliament: the party vote, the district vote and the reserved seats, a summary of the count, how the members elect the Chief Minister, and how the vote was postponed from 2022.' },
					{ label: 'The result', path: '/results', note: 'The count, seat by seat', about: 'How the Bangsamoro voted on 14 September 2026: turnout, a seat map of all 80 seats, the party vote, every district with each candidate’s votes, and the reserved seats, with the source behind every figure.' },
					{ label: 'Candidates', path: '/candidates', note: 'Who filed in each district', about: 'The 13 parties on the regional ballot and every sectoral nominee and district filer on record. Open a party for how it did and who stood under it, or search candidates by name, party or district.' },
					{ label: 'The job', path: '/the-job', note: 'What a Member of Parliament does', about: 'What a Member of Parliament is elected to do, as Parliament’s rulebook and the Organic Law put it: making law, electing the Chief Minister, passing the budget, committee work, the duties owed to voters, and the office’s limits.' },
				],
			},
		],
	},
	lgu: {
		intro: 'Every province, city, municipality and barangay: who leads it, the local laws it passed, its money, and how local government works.',
		groups: [
			{
				links: [
					{ label: 'LGU profiles', path: '/', note: 'Pick a province, then a city or municipality, then a barangay', about: 'Every province, city, municipality and barangay, with its people, land, money and elected officials, each traced to its record. Open an area from the list or the regional map to reach its cities, municipalities and barangays.' },
					{ label: 'Officials', path: '/officials', note: 'Who was elected to each office', about: 'Every governor, vice-governor, provincial board member, mayor, vice-mayor and council member elected in BARMM, term by term from 2001, with party and votes. Pick a term, search, filter by province, level, position and party, and sort.' },
					{ label: 'Ordinances', path: '/ordinances', note: 'The local laws councils have passed', about: 'A reference library of ordinances other Philippine LGUs have enacted, by topic, for BARMM councils drafting their own: highlights, what replicating each needs, and what changes under the Bangsamoro code. Search it; it also explains how an ordinance becomes law.' },
				],
			},
			{
				title: 'Learn',
				links: [
					{ label: 'What each level does', path: '/what-each-level-does', note: 'Barangay to province, who does what', about: 'The province, city or municipality, and barangay: who you elect at each, what each does for you, the offices that run it day to day, the most it may charge you, and where to look things up.' },
					{ label: 'Devolution', path: '/devolution', note: 'How the region hands powers down', about: 'What the Bangsamoro Local Governance Code hands down from the region to its local governments: how a power moves, what is already devolved, who answers for it, the services each level owes, and the offices that deliver them.' },
					{ label: 'Local budgets', path: '/local-budgets', note: 'Where local money comes from, and the rules on spending it', about: 'Where a local government’s money comes from, what the law makes it set aside before its council votes, and the dates its budget must clear, in charts you can switch by level.' },
					{ label: 'Salaries and benefits', path: '/salaries', note: 'What officials are paid', about: 'What the Bangsamoro Local Governance Code pays a governor, mayor, council member and barangay captain, the allowances, how income class matters, the limits on a local payroll, and the benefits that come with the post.' },
					{ label: 'Governance Code', path: '/governance-code', note: 'The law local government runs on', about: 'A reader’s guide to Bangsamoro Autonomy Act 49: how it was passed, its 605 sections in 4 books, what it devolves, who may run, how local money is raised and shared, and where it differs from the 1991 code.' },
					{ label: 'BLGC and LGC compared', path: '/codes-compared', note: 'The two codes side by side', about: 'The Bangsamoro Local Governance Code (BAA 49) and the Local Government Code of 1991 (RA 7160) side by side: the same questions answered by each, and what only the Bangsamoro code has.' },
				],
			},
			{
				title: 'Finances',
				links: [
					{ label: 'LGU finances', path: '/finances', note: 'What each treasurer reported', about: 'Every province, city and municipality ranked on what its treasurer reported, FY 2016 to 2025: local taxes, NTA, operating income and spending, capital outlay and borrowing. Search, filter by province, type, income class and year, and sort.' },
					{ label: 'National Tax Allotment', path: '/nta', note: 'Each LGU’s share of national taxes', about: 'The National Tax Allotment DBM set for every province, city, municipality and its barangays: the regional total, the split by level, each province, its 10 highest shares, and how each share is set. An allocation, not money received.' },
					{ label: 'Support fund (LGSF)', path: '/lgsf', note: 'Projects paid from DBM’s fund', about: 'Every Local Government Support Fund project DBM lists for a BARMM province, city or municipality, FY 2023 to 2026: what it is for, how much was allotted and how much cash released. Search and filter by year, program and province.' },
					{ label: 'COA audits', path: '/audits', note: 'What the auditors found', about: 'What the Commission on Audit found in BARMM’s municipalities and cities: each audit opinion, the main findings, and how much of the previous year’s advice was acted on. Filter by area and by opinion.' },
					{ label: 'Regional budget', path: '/regional-budget', note: 'What the region spends where', about: 'How much each Bangsamoro budget, FY 2020 to FY 2026, set aside for construction in each province and area, read off the itemised projects in the 7 enacted Acts. The region’s money, not the area’s own budget.' },
				],
			},
		],
	},
	budget: {
		intro: 'What each year’s Bangsamoro budget sets aside, office by office and project by project, traced to the page of the Act. Any page can be read for any year from 2020.',
		groups: [
			{ links: [{ label: 'All years', path: '/', note: 'Each year’s budget at a glance', about: 'Every enacted Bangsamoro budget side by side, FY 2020 to FY 2026: what each Act gave to wages, running costs and capital outlay, the money in funds no ministry holds, and every office, sector and area year by year.' }] },
			{
				title: 'GAAB, the regional budget',
				links: [
					{ label: 'Sectors', path: '/sectors', note: 'What the money is for', about: 'The budget sorted by what the money is for rather than who spends it: every line of the Act filed under the subject it pays for, ranked. Search a sector, or open one for every line under it.' },
					{ label: 'Offices', path: '/offices', note: 'Who holds it', about: 'Every ministry, office, commission and special purpose fund the Act gives money to, largest first, with how each splits its money between people, running costs and capital outlay.' },
					{ label: 'Programs', path: '/programs', note: 'What it pays for', about: 'Every program and sub-program in the Act, largest first, from scholarships to health facilities and farm-to-market roads. Search by name or office, and narrow it to a sector.' },
					{ label: 'Projects', path: '/projects', note: 'What is being built', about: 'Every road, bridge, flood control work and building the Act funds the Ministry of Public Works to build, on a map and in a list. Search a barangay, town or kind of work, filter by area, and see works funded across several Acts.' },
					{ label: 'Revenue', path: '/revenue', note: 'Where it comes from', about: 'Where the money comes from: the annual block grant, the Special Development Fund and the share in national taxes the national budget sets aside for the region each year, beside what the region’s own Act spends.' },
					{ label: 'Transparency', path: '/transparency', note: 'What offices report', about: 'Every Bangsamoro office’s Transparency Seal page, checked on its own website: which offices post financial reports, budgets and procurement plans, and what those reports say, read and charted. Open an office for its documents.' },
				],
			},
			{
				title: 'GAA, the national budget',
				links: [
					{ label: 'National budget', path: '/gaa', note: 'What Manila spends here', about: 'What national offices, hospitals, universities and projects in the Bangsamoro get from the national General Appropriations Act, FY 2020 to FY 2027: by sector, by province and line by line. The block grant and the local governments’ tax share are not in it. Choose a year, search the lines, filter by area and sector, or download them all.' },
				],
			},
			{
				title: 'NTA, the local governments’ share',
				links: [
					{ label: 'National Tax Allotment', path: '/nta', note: 'The LGUs’ share of national taxes', about: 'The share of national taxes set for BARMM’s provinces, cities, municipalities and barangays, FY 2022 to FY 2027: the regional total each year, the split by level, every local government’s share, and how the law divides it.' },
				],
			},
			{
				title: 'Learn',
				links: [
					{ label: 'Process', path: '/process', note: 'How a budget is made', about: 'How a Bangsamoro budget is prepared, enacted, released and audited: its 4 phases, told step by step and checked against the 25 steps of MFBM’s own budget cycle.' },
					{ label: 'FAQs', path: '/faq', note: 'What the words mean', about: 'Questions about the budget in plain words: what PS, MOOE and capital outlay pay for, what a GAAB is, how a budget is made and passed, what special purpose funds do, and how to read the figures. Search or open a question.' },
				],
			},
			{ links: [{ label: 'Sources', path: '/sources', note: 'Where the figures came from', about: 'Where every figure comes from: each Act as published and the extraction read from it. Download the fiscal year you want; the page numbers printed across the workspace take you to the line.' }] },
		],
	},
	procurement: {
		intro: 'Every bid notice a BARMM office has posted on PhilGEPS since 2019: what it set out to buy, for how much, and who won the contract.',
		groups: [
			{
				title: 'Records',
				links: [
					{ label: 'Entities', path: '/', note: 'Each buying office and what it bought', about: 'Every bid notice BARMM offices have posted on PhilGEPS since 2019: notices, approved budgets and awards by year, notices still open for bids, the top 15 offices, categories and suppliers, and every office ranked, each with its own page.' },
					{ label: 'Bid notices', path: '/notices', note: 'Every notice, searchable', about: 'Every notice, newest first: what an office means to buy and its approved budget, with the winner and amount where PhilGEPS records them. Search by title, reference, category or supplier, filter by stage, category, mode, fund and year, and download CSV.' },
					{ label: 'Suppliers', path: '/suppliers', note: 'Who won contracts, and for how much', about: 'Every supplier PhilGEPS records winning a contract from a BARMM office, ranked by the amount awarded. Search, filter by category, year and award size, open one for every contract it won, or download the list as CSV.' },
				],
			},
			{ title: 'Analysis', links: [{ label: 'Follow the peso', path: '/follow-the-peso', note: 'Where the money went', about: 'Each regional office 3 ways, year by year: what the budget gave it to buy goods, services and works with, what it put out to bid on PhilGEPS, and what PhilGEPS records as awarded, with notes on why they differ.' }] },
			{
				title: 'Guide',
				links: [
					{ label: 'How it works', path: '/how-it-works', note: 'How public bidding runs', about: 'How a government office buys, from the plan to the contract: the law it follows, who decides, the steps of a public bidding, the other ways an office may buy, and the amounts that trigger each rule.' },
					{ label: 'Sources', path: '/sources', note: 'Where the records come from', about: 'Where the procurement figures come from (PhilGEPS open data), what its terms mean, how notices are grouped, how the records were checked, and what they cannot tell you.' },
				],
			},
		],
	},
	education: {
		intro: 'The region’s schools, public and private, on a map and in a list, the scholarships open to students, and what the budget gives education.',
		groups: [
			{
				links: [
					{ label: 'Overview', path: '/', note: 'Education in the region at a glance', about: 'Education at a glance: search for a school, municipality or school ID, see how learners are doing against the plan, a map of every school by kind, scholarships, the biggest schools and busiest towns, schools by area, and school news.' },
					{ label: 'Schools', path: '/schools', note: 'Every school, searchable by name or ID', about: 'The region’s public and private schools from DepEd’s list, plus the madaris and colleges OpenStreetMap and Wikipedia add. Search by name or school ID, filter by area, kind and public or private, then pick a town and open a school.' },
					{ label: 'Districts', path: '/districts', note: 'Schools by division and district', about: 'The schools divisions and districts DepEd files the region’s schools under, each district with its schools, its learners and the municipalities it covers, linked to its list of schools.' },
					{ label: 'Scholarships', path: '/services', note: 'Scholarships and how to apply', about: 'Scholarships, training, grants and over-the-counter services the Bangsamoro Government offers students, teachers and schools, as each office states them. Filter by who it is for, and open one for how to apply on betterbarmm.com.' },
					{ label: 'Budget', path: '/budget', note: 'What education gets each year', about: 'What each year’s General Appropriations Act gives the Ministry of Basic, Higher and Technical Education, charted year by year, and where the latest year’s money goes. Figures are appropriations, not spending.' },
					{ label: 'Sources', path: '/sources', note: 'Where the records come from', about: 'Where the workspace’s figures come from and what each record cannot tell you: the budget, DepEd’s school list, private schools, madaris and colleges, photographs and histories, and where each school is.' },
				],
			},
		],
	},
	library: {
		intro: 'Every book written about the Bangsamoro and its peoples, who wrote and published it, where to buy, borrow or read it, and the magazines the region’s offices put out.',
		groups: [
			{
				links: [
					{ label: 'Overview', path: '/', note: 'The collection at a glance', about: 'The collection at a glance: search by title, author, publisher or year, see the newest books, writers from the region and their books, and each subject shelf.' },
					{ label: 'Books', path: '/books', note: 'Every book, and where to find it', about: 'Every book about the Bangsamoro on the shelf, with where each can be bought, borrowed or read free. Search by title, author, publisher or year, filter by subject, language, availability and writers from the region, and open a book.' },
					{ label: 'Authors', path: '/authors', note: 'Who wrote them', about: 'The historians, journalists, scholars, poets, soldiers and officials who wrote the books, writers from the region first, then every author A to Z. Each opens on a life in brief and their books on the shelf.' },
					{ label: 'Publishers', path: '/publishers', note: 'Who published them', about: 'The university presses, institutes, trade houses, government offices and authors’ own imprints that published the books, grouped by kind, each with a page of its own.' },
					{ label: 'Magazines', path: '/magazines', note: 'What the region’s offices publish', about: 'The magazines, newsletters, journals and reports the Bangsamoro Government’s ministries and offices publish, issue by issue. Each issue opens on the office’s own site.' },
					{ label: 'Sources', path: '/sources', note: 'Where the records come from', about: 'How the catalogue was compiled by hand from library records, publishers’ pages and office websites: where each book’s record and buying options come from, the authors, publishers and magazines, its limits, and how to help.' },
				],
			},
		],
	},
	travel: {
		intro: 'A guide to travelling the Bangsamoro: the places in each of its 7 areas, how to get there, what to eat, and an honest account of safety.',
		groups: [
			{ links: [{ label: 'Discover', path: '/', note: 'Places to see, area by area', about: 'Islands, beaches, mosques, lakes, falls and heritage sites across the 7 areas, each with what to do and eat, how to get there and what to know first. Search or filter places by kind, then browse area by area.' }] },
			{
				title: 'Getting here',
				links: [
					{ label: 'Flights', path: '/flights', note: 'Airports and the routes into them', about: 'The airports in and next to the region, who flies to each, and every scheduled route with its airlines. Search a route for every airline’s fares; the site sells no tickets.' },
					{ label: 'Ferries & boats', path: '/ferries', note: 'Sea routes between the islands', about: 'The sea routes into Basilan and Tawi-Tawi and between the islands: who sails them, what kind of boat, and how long they take.' },
				],
			},
			{
				links: [
					{ label: 'Calendar', path: '/calendar', note: 'Festivals and events through the year', about: 'The festivals, craft fairs and founding anniversaries of the region’s provinces, cities and municipalities, month by month.' },
					{ label: 'Where to eat', path: '/eat', note: 'Local dishes and where to find them', about: 'Halal restaurants, cafés, bakeries and eateries across the region, area by area, each with its source and when it was last seen open. Confirm before you go.' },
					{ label: 'Saved', path: '/saved', note: 'The places you have saved', about: 'The places you have saved, kept in this browser only: there are no accounts, and clearing browsing data clears them. With nothing saved, it suggests places to start with.' },
				],
			},
		],
	},
}

/** Served from betterbarmm.com, so every subdomain shows the same files; from the page's own server in development. */
const shot = (key: string) => `${location.hostname.endsWith('betterbarmm.com') ? 'https://betterbarmm.com' : ''}/guide/${key}.jpg`

const COOKIE = 'bb_guide'
const seen = () => document.cookie.split('; ').some((c) => c.startsWith(`${COOKIE}=`))
/** Once seen, on every subdomain: the cookie sits on .betterbarmm.com where the site is served from there. */
const remember = () => {
	const domain = location.hostname.endsWith('betterbarmm.com') ? '; domain=.betterbarmm.com' : ''
	document.cookie = `${COOKIE}=1; max-age=31536000; path=/; samesite=lax${domain}`
}

const noSubscribe = () => () => {}

/** The page behind stays put while the guide is open; the gutter keeps it from shifting where scrollbars take space. */
const lock = (on: boolean) => {
	const s = document.documentElement.style
	s.overflow = on ? 'hidden' : ''
	s.scrollbarGutter = on ? 'stable' : ''
}

/** Open the dialog with focus on Next, so Enter walks through; mark it seen. */
const show = (dialog: HTMLDialogElement | null) => {
	if (!dialog) return
	dialog.showModal()
	lock(true)
	dialog.querySelector<HTMLButtonElement>('[data-guide-next]')?.focus()
	remember()
}

/* The Brain's colours for workspaces and projects, on the site's own paper (user decision: a light guide). */
const RED = '#c3313b'
const PURPLE = '#8b5fd6'

const KICKER = 'font-[family-name:var(--font-display)] text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]'
const GLASS = 'rounded-full border border-[var(--rule)] bg-[var(--paper)] text-[var(--ink-2)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]'
// Thin, and only there while the pointer is over the pane or a key is in it: a clear thumb keeps the width, so nothing shifts.
const SCROLL = '[scrollbar-width:thin] [scrollbar-color:transparent_transparent] hover:[scrollbar-color:var(--ink-mute)_transparent] focus-within:[scrollbar-color:var(--ink-mute)_transparent]'
const TITLE = 'font-[family-name:var(--font-display)] font-bold leading-[1.1] tracking-[-0.025em]'
/** Every page the menus hold, for the count on the welcome. */
const PAGES = Object.values(INSIDE).reduce((n, w) => n + w.groups.reduce((m, g) => m + g.links.length, 0), 0)

type Icon = (typeof WORKSPACES)[number]['icon']
type Key = WorkspaceKey | ProjectKey
type Item = { key: Key; href: string; label: string; icon: Icon; blurb: string }
const isWorkspace = (k: Key): k is WorkspaceKey => WORKSPACES.some((w) => w.key === k)
const itemOf = (k: Key): Item => (WORKSPACES as readonly Item[]).find((w) => w.key === k) ?? (PROJECTS as readonly Item[]).find((p) => p.key === k)!
const bare = (href: string) => href.replace(/^https?:\/\//, '')

/** What each project holds, as the Brain describes it (apps/www brain.ts). */
const ABOUT: Record<ProjectKey, string> = {
	accidents: 'Road crashes, shootings, drownings, fires and floods reported in the region, on a map.',
	preparedness: 'Flood, landslide and storm surge hazard for every barangay, from Project NOAH, and the evacuation sites, hospitals and offices nearest each one.',
	plan: 'The regional development plan’s targets beside the latest published figures, area by area.',
	crafts: 'The weaves, mats, brass and gongs of the region, who makes them and where to see them.',
	map: 'One 3D map of all 108 municipalities and cities: hills from satellite heights, every building, the rivers and roads, and the history of each landmark.',
	data: 'The records behind every workspace as tables anyone can download, CSV and JSON, each with its source.',
	analytics: 'What is read across the site, counted by BetterBARMM itself: views and visitors by workspace and page, where readers come from, their device, country and city, and the hours they read.',
	brain: 'Every source, dataset and workspace on the site, and how they join. Follow a town or an office to see every part of the site that holds it.',
}

/** The list, in the order Back and Next walk it. */
type Sel = 'welcome' | 'around' | Key
const ORDER: Sel[] = ['welcome', ...WORKSPACES.map((w) => w.key), ...PROJECTS.map((p) => p.key), 'around']
const nameOf = (s: Sel) => (s === 'welcome' ? 'Welcome' : s === 'around' ? 'Getting around' : itemOf(s).label)

export function SiteGuide({ current = 'home' }: { current?: WorkspaceKey }) {
	const dialog = useRef<HTMLDialogElement>(null)
	const body = useRef<HTMLDivElement>(null)
	const list = useRef<HTMLElement>(null)
	const still = useRef<ReturnType<typeof setTimeout>>(undefined)
	const [sel, setSel] = useState<Sel>('welcome')

	const open = () => {
		setSel('welcome')
		show(dialog.current)
	}

	// The dialog goes on the page's body, not inside the strip: the headers restyle buttons and text for their own
	// grounds, and the guide would wear them. The body exists only in the browser.
	const host = useSyncExternalStore(
		noSubscribe,
		() => document.body,
		() => null,
	)

	useEffect(() => {
		if (!host) return
		// #guide on any page, or the first visit to a workspace's front page: not a deep link someone followed to read
		// one thing, and not a headless browser. Already on the welcome, so nothing to reset.
		const first = location.pathname === '/' && !location.hash && !navigator.webdriver && !seen()
		if (location.hash === '#guide' || first) show(dialog.current)
	}, [host])

	// Whatever is picked starts at its top, and its row in the list comes into view.
	useEffect(() => {
		body.current?.scrollTo(0, 0)
		list.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'nearest' })
	}, [sel])

	const at = ORDER.indexOf(sel)
	const next = ORDER[at + 1]

	const row = (s: Sel, Glyph: Icon, color: string, here = false) => (
		<li key={s}>
			<button
				type='button'
				onClick={() => setSel(s)}
				aria-current={sel === s ? 'page' : undefined}
				className={`flex w-full cursor-pointer items-center gap-3 rounded-l-xl py-2 pl-3 pr-5 text-left text-[0.875rem] transition-colors ${sel === s ? 'bg-[var(--paper)] font-semibold text-[var(--accent)]' : 'text-[var(--ink-2)] hover:bg-[var(--paper)]/60 hover:text-[var(--ink)]'}`}
			>
				<span className='grid size-7 shrink-0 place-items-center rounded-full text-white' style={{ background: color }}>
					<Glyph size={13} weight='bold' aria-hidden='true' />
				</span>
				<span className='min-w-0 flex-1 truncate'>{nameOf(s)}</span>
				{here ? <span className='rounded-full bg-[var(--accent-soft)] px-1.5 py-px text-[0.5625rem] font-bold uppercase tracking-[0.1em] text-[var(--accent)]'>Here</span> : null}
			</button>
		</li>
	)
	const heading = (t: string, n?: number) => (
		<p className='px-3 pb-2 pt-6 font-[family-name:var(--font-display)] text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]'>
			{t} {n ? <span className='num'>{n}</span> : null}
		</p>
	)

	return (
		<>
			<button
				type='button'
				onClick={open}
				title='What is inside BetterBARMM'
				// A link in all but tag, so it hovers as About does: the apps' hero strips give their buttons a box on hover (for the theme switch).
				className='utility-bar-link cursor-pointer bg-transparent! [font:inherit] [letter-spacing:inherit] [text-transform:inherit]'
			>
				Guide
			</button>

			{host
				? createPortal(
						<dialog
							ref={dialog}
							aria-labelledby='bb-guide-title'
							// A click on the backdrop lands on the dialog itself.
							onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
							// Every way out (Close, Start exploring, the backdrop, Esc) ends here.
							onClose={() => lock(false)}
							className='m-auto h-[85dvh] max-h-none w-[90vw] max-w-none md:w-[80vw] overflow-hidden rounded-[1.75rem] border border-[var(--rule)] bg-[var(--paper)] p-0 font-[family-name:var(--font-body)] text-[0.875rem] font-normal normal-case leading-normal tracking-normal text-[var(--ink)] shadow-[0_40px_90px_-30px_rgba(0,0,0,0.5)] backdrop:bg-black/55 open:flex open:flex-col md:grid-cols-[minmax(18rem,22rem)_minmax(0,1fr)] md:open:grid'
						>
							{/* ---- The list ---- */}
							<aside className='flex shrink-0 flex-col md:min-h-0 md:border-r md:border-[var(--rule)] md:bg-[var(--paper-2)]'>
								<header className='flex items-center gap-3 px-5 pt-5 md:border-b md:border-[var(--rule)] md:px-7 md:pb-6 md:pt-7'>
									<span className='grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]'>
										<CompassIcon size={20} weight='duotone' aria-hidden='true' />
									</span>
									<span className='min-w-0 flex-1'>
										<span className='block font-[family-name:var(--font-display)] text-[1.125rem] font-bold leading-tight tracking-[-0.02em]'>The guide</span>
										<span className='block text-[0.75rem] text-[var(--ink-3)]'>What is inside BetterBARMM</span>
									</span>
									<button type='button' onClick={() => dialog.current?.close()} aria-label='Close the guide' className={`grid size-10 shrink-0 place-items-center md:absolute md:right-5 md:top-5 md:z-10 md:size-11 ${GLASS}`}>
										<XIcon size={18} weight='bold' aria-hidden='true' />
									</button>
								</header>

								{/* A phone has no room for the list beside the page: the same list, as a menu. */}
								<div className='relative mx-5 mb-1 mt-4 md:hidden'>
									<select
										aria-label='Go to'
										value={sel}
										onChange={(e) => setSel(e.target.value as Sel)}
										className='w-full cursor-pointer appearance-none rounded-xl border border-[var(--rule)] bg-[var(--paper-2)] py-2.5 pl-4 pr-10 text-[0.875rem] font-semibold text-[var(--ink)]'
									>
										<option value='welcome'>Welcome</option>
										<optgroup label='Workspaces'>
											{WORKSPACES.map((w) => (
												<option key={w.key} value={w.key}>
													{w.label}
													{w.key === current ? ' (you are here)' : ''}
												</option>
											))}
										</optgroup>
										<optgroup label='Projects'>
											{PROJECTS.map((p) => (
												<option key={p.key} value={p.key}>
													{p.label}
												</option>
											))}
										</optgroup>
										<option value='around'>Getting around</option>
									</select>
									<CaretDownIcon size={14} weight='bold' aria-hidden='true' className='pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[var(--ink-3)]' />
								</div>

								<nav
									ref={list}
									aria-label='What is in the guide'
									// The list's scrollbar shows only while it moves, and goes once it has been still a moment.
									onScroll={(e) => {
										const el = e.currentTarget
										el.dataset.scrolling = ''
										clearTimeout(still.current)
										still.current = setTimeout(() => delete el.dataset.scrolling, 800)
									}}
									className='min-h-0 flex-1 overflow-y-auto pb-8 pl-4 pt-4 [scrollbar-color:transparent_transparent] [scrollbar-width:thin] data-[scrolling]:[scrollbar-color:var(--ink-mute)_transparent] max-md:hidden'
								>
									<ul>{row('welcome', CompassIcon, 'var(--ink-2)')}</ul>
									{heading('Workspaces', WORKSPACES.length)}
									<ul className='grid gap-0.5'>{WORKSPACES.map((w) => row(w.key, w.icon, RED, w.key === current))}</ul>
									{heading('Projects', PROJECTS.length)}
									<ul className='grid gap-0.5'>{PROJECTS.map((p) => row(p.key, p.icon, PURPLE))}</ul>
									{heading('Help')}
									<ul>{row('around', MagnifyingGlassIcon, 'var(--ink-2)')}</ul>
								</nav>
							</aside>

							{/* ---- What is picked ---- */}
							<div className='flex min-h-0 flex-1 flex-col'>
								<div ref={body} className={`@container min-h-0 flex-1 overflow-y-auto px-5 pb-10 pt-5 sm:px-10 md:px-14 md:pt-16 xl:px-16 ${SCROLL}`}>
									{sel === 'welcome' ? <Welcome go={setSel} /> : sel === 'around' ? <GettingAround current={current} /> : <Feature k={sel} here={sel === current} go={setSel} />}
								</div>

								<div className='flex items-center gap-3 border-t border-[var(--rule)] px-4 py-3 sm:px-10 md:px-14 xl:px-16'>
									<button type='button' onClick={() => setSel(ORDER[at - 1])} disabled={at === 0} className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-[0.8125rem] font-semibold disabled:invisible ${GLASS}`}>
										<ArrowLeftIcon size={13} weight='bold' aria-hidden='true' /> Back
									</button>
									<span className='num mx-auto text-[0.75rem] text-[var(--ink-3)]'>
										{at + 1} of {ORDER.length}
									</span>
									<button
										type='button'
										data-guide-next=''
										onClick={() => (next ? setSel(next) : dialog.current?.close())}
										className='inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-fill)] px-5 py-2.5 text-[0.8125rem] font-bold text-white transition hover:brightness-110'
									>
										{next ? (
											<span>
												Next<span className='max-md:hidden'>: {nameOf(next)}</span>
											</span>
										) : (
											'Start exploring'
										)}
										{next ? <ArrowRightIcon size={13} weight='bold' aria-hidden='true' /> : null}
									</button>
								</div>
							</div>
						</dialog>,
						host,
					)
				: null}
		</>
	)
}

/** A workspace's or project's mark: a disc in its colour. */
function Node({ icon: Icon, color, size = 40 }: { icon: Icon; color: string; size?: number }) {
	return (
		<span className='grid shrink-0 place-items-center rounded-full text-white' style={{ width: size, height: size, background: color, boxShadow: `0 6px 16px -4px ${color}88` }}>
			<Icon size={Math.round(size * 0.45)} weight='bold' aria-hidden='true' />
		</span>
	)
}

/** A front page in a browser's frame: the address bar over the top of the page. Each new workspace or project needs one in apps/www/public/guide:
 * the page at 1280 wide taken at 2x, scaled to 1600 and cut to its top 1600 by 700, so it stays sharp on a retina screen. */
function Browser({ k, href }: { k: Key; href: string }) {
	return (
		<span className='block overflow-hidden rounded-xl border border-[var(--rule)] bg-[var(--paper)] shadow-[0_24px_50px_-30px_rgba(0,0,0,0.45)]'>
			<span className='flex items-center gap-1.5 border-b border-[var(--rule)] bg-[var(--paper-2)] px-3 py-2'>
				<span className='size-2 rounded-full bg-[var(--ink-mute)]/50' />
				<span className='size-2 rounded-full bg-[var(--ink-mute)]/50' />
				<span className='size-2 rounded-full bg-[var(--ink-mute)]/50' />
				<span className='ml-2 truncate rounded-full bg-[var(--paper)] px-2.5 py-0.5 text-[0.625rem] text-[var(--ink-3)]'>{bare(href)}</span>
			</span>
			{/* eslint-disable-next-line @next/next/no-img-element -- a shared package, outside next/image's loader */}
			<img src={shot(k)} alt='' loading='lazy' decoding='async' className='block aspect-[16/7] w-full object-cover object-top @xl:aspect-[16/5]' />
		</span>
	)
}

const PRIMARY = 'inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-fill)] px-5 py-2.5 text-[0.8125rem] font-bold text-white transition hover:brightness-110'
const SUBHEAD = `mt-5 pt-3 ${KICKER}`
const LINE = 'group grid w-full grid-cols-[2rem_minmax(0,1fr)_1rem] gap-x-3 gap-y-1.5 py-4 text-left @2xl:grid-cols-[2.25rem_minmax(0,12rem)_minmax(0,1fr)_1rem] @2xl:gap-x-5'

/** The top of every page in the guide: a cover, a mark on its edge, the title and lead, and At a glance beside them. */
function Head({ cover, mark, kicker, title, lead, action, glance }: { cover: React.ReactNode; mark?: React.ReactNode; kicker: React.ReactNode; title: string; lead: string; action?: React.ReactNode; glance?: React.ReactNode }) {
	return (
		<>
			{cover}
			{mark ? <span className='relative -mt-8 ml-5 inline-block rounded-full ring-[5px] ring-[var(--paper)] @xl:ml-8'>{mark}</span> : null}
			<div className={`grid items-start gap-8 ${mark ? 'mt-4' : 'mt-8'} ${glance ? '@xl:grid-cols-[minmax(0,1fr)_14rem] @4xl:grid-cols-[minmax(0,1fr)_16rem]' : ''}`}>
				<div className='min-w-0'>
					<p className={KICKER}>{kicker}</p>
					<h2 id='bb-guide-title' className={`mt-2 max-w-[40rem] text-[1.875rem] @2xl:text-[2.375rem] ${TITLE}`}>
						{title}
					</h2>
					<p className='mt-4 max-w-[44rem] text-[0.9375rem] leading-7 text-[var(--ink-2)]'>{lead}</p>
					{action}
				</div>
				{glance ? (
					<aside aria-label='At a glance' className='rounded-2xl border border-[var(--rule)] bg-[var(--paper-2)] p-5'>
						<p className={KICKER}>At a glance</p>
						<dl className='mt-4 grid gap-4 max-@xl:@md:grid-cols-3'>{glance}</dl>
					</aside>
				) : null}
			</div>
		</>
	)
}

/** One line of At a glance. */
function Fact({ term, children }: { term: string; children: React.ReactNode }) {
	return (
		<div className='min-w-0'>
			<dt className='text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-[var(--ink-3)]'>{term}</dt>
			<dd className='mt-1 text-[0.8125rem] leading-snug text-[var(--ink)]'>{children}</dd>
		</div>
	)
}

/** A big figure for At a glance. */
const Big = ({ n }: { n: number }) => <span className={`num mr-1 text-[1.5rem] ${TITLE}`}>{n}</span>

/** A part of a page: its title, a count or note on the right, and what is in it. */
function Part({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) {
	return (
		<div className='mt-14'>
			<div className='flex items-baseline justify-between gap-4'>
				<h3 className={`text-[1.375rem] ${TITLE}`}>{title}</h3>
				{aside ? <span className='text-[0.75rem] text-[var(--ink-3)]'>{aside}</span> : null}
			</div>
			{children}
		</div>
	)
}

/** A line of a numbered list: its number, a name with its address under it, what it holds, and an arrow when it goes somewhere. */
function Line({ n, title, sub, text, href, onClick }: { n: number; title: string; sub?: string; text: string; href?: string; onClick?: () => void }) {
	const Arrow = href ? ArrowUpRightIcon : ArrowRightIcon
	const inner = (
		<>
			<span className='num pt-[0.2rem] text-[0.75rem] font-bold text-[var(--accent)]'>{String(n).padStart(2, '0')}</span>
			<span className='min-w-0'>
				<span className='block font-[family-name:var(--font-display)] text-[0.96875rem] font-bold leading-snug group-hover:text-[var(--accent)]'>{title}</span>
				{sub ? <span className='mt-0.5 block truncate text-[0.6875rem] text-[var(--ink-3)]'>{sub}</span> : null}
			</span>
			<span className='col-start-2 text-[0.8125rem] leading-[1.65] text-[var(--ink-2)] @2xl:col-start-3 @2xl:row-start-1'>{text}</span>
			{href || onClick ? (
				<Arrow size={13} weight='bold' aria-hidden='true' className='col-start-3 row-start-1 mt-1 text-[var(--ink-mute)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent)] @2xl:col-start-4' />
			) : null}
		</>
	)
	return (
		<li className='border-b border-[var(--rule)] last:border-b-0'>
			{href ? (
				<a href={href} className={LINE}>
					{inner}
				</a>
			) : onClick ? (
				<button type='button' onClick={onClick} className={`cursor-pointer ${LINE}`}>
					{inner}
				</button>
			) : (
				<div className={LINE}>{inner}</div>
			)}
		</li>
	)
}

function Welcome({ go }: { go: (s: Sel) => void }) {
	const home = itemOf('home')
	return (
		<section>
			<Head
				cover={<Browser k='home' href={home.href} />}
				mark={<Node icon={CompassIcon} color={RED} size={60} />}
				kicker='Welcome'
				title='The Bangsamoro’s public records, in one place.'
				lead='Laws, budgets, elections, local governments, contracts, schools and more, gathered from official sources and written in plain language. This guide goes through all of it: pick anything in the list, or press Next to go in order.'
				action={
					<button type='button' onClick={() => go(ORDER[1])} className={`mt-6 cursor-pointer ${PRIMARY}`}>
						Start with {nameOf(ORDER[1])} <ArrowRightIcon size={12} weight='bold' aria-hidden='true' />
					</button>
				}
				glance={
					<>
						<Fact term='Workspaces'>
							<Big n={WORKSPACES.length} /> sites of their own
						</Fact>
						<Fact term='Projects'>
							<Big n={PROJECTS.length} /> on betterbarmm.com
						</Fact>
						<Fact term='Explained here'>
							<Big n={PAGES} /> pages
						</Fact>
					</>
				}
			/>

			<Part
				title='In this guide'
				aside={
					<>
						<span className='num'>{WORKSPACES.length + PROJECTS.length}</span> stops
					</>
				}
			>
				<p className={SUBHEAD}>Workspaces</p>
				<ol>
					{WORKSPACES.map((w, i) => (
						<Line key={w.key} n={i + 1} title={w.label} sub={bare(w.href)} text={`${w.blurb}.`} onClick={() => go(w.key)} />
					))}
				</ol>
				<p className={SUBHEAD}>Projects</p>
				<ol>
					{PROJECTS.map((p, i) => (
						<Line key={p.key} n={WORKSPACES.length + i + 1} title={p.label} sub={bare(p.href)} text={`${p.blurb}.`} onClick={() => go(p.key)} />
					))}
				</ol>
			</Part>
		</section>
	)
}

/** A workspace or project: its front page as a cover, what it is, and for a workspace every page of its menu with what each one holds. */
function Feature({ k, here, go }: { k: Key; here: boolean; go: (s: Sel) => void }) {
	const it = itemOf(k)
	const inside = isWorkspace(k) ? INSIDE[k] : null
	const of = inside ? WORKSPACES : PROJECTS
	const n = (of as readonly Item[]).findIndex((x) => x.key === k) + 1
	const groups = inside?.groups ?? []
	// The pages are numbered straight through the groups: where each group's numbers start.
	const starts = groups.map((_, gi) => groups.slice(0, gi).reduce((m, g) => m + g.links.length, 0))
	const pages = groups.reduce((m, g) => m + g.links.length, 0)
	const sections = groups.flatMap((g) => (g.title ? [g.title] : []))
	return (
		<section>
			<Head
				cover={<Browser k={k} href={it.href} />}
				mark={<Node icon={it.icon} color={inside ? RED : PURPLE} size={60} />}
				kicker={`${inside ? 'Workspace' : 'Project'} ${n} of ${of.length}${here ? ' · You are here' : ''}`}
				title={it.label}
				lead={inside ? inside.intro : ABOUT[k as ProjectKey]}
				action={
					<a href={it.href} className={`mt-6 ${PRIMARY}`}>
						Open {it.label} <ArrowUpRightIcon size={12} weight='bold' aria-hidden='true' />
					</a>
				}
				glance={
					<>
						<Fact term='Address'>
							<span className='block truncate'>{bare(it.href)}</span>
						</Fact>
						{inside ? (
							<Fact term='In its menu'>
								<Big n={pages} /> pages
							</Fact>
						) : (
							<Fact term='Part of'>The main site, betterbarmm.com</Fact>
						)}
						{sections.length ? <Fact term='Sections'>{sections.join(' · ')}</Fact> : null}
					</>
				}
			/>

			{inside ? (
				<Part
					title='What is inside'
					aside={
						<>
							<span className='num'>{pages}</span> pages
						</>
					}
				>
					{groups.map((g, gi) => (
						<div key={g.title ?? gi}>
							{g.title ? <p className={SUBHEAD}>{g.title}</p> : null}
							<ol>
								{g.links.map((s, i) => (
									<Line key={s.path + s.label} n={starts[gi] + i + 1} title={s.label} sub={s.path} text={s.about ?? `${s.note}.`} href={`${it.href}${s.path === '/' ? '' : s.path}`} />
								))}
							</ol>
						</div>
					))}
				</Part>
			) : (
				// A project has no menu of its own: the others, to go on to.
				<Part title='The other projects'>
					<ol>
						{PROJECTS.map((p, i) => (p.key === k ? null : <Line key={p.key} n={i + 1} title={p.label} sub={bare(p.href)} text={`${p.blurb}.`} onClick={() => go(p.key)} />))}
					</ol>
				</Part>
			)}
		</section>
	)
}

function GettingAround({ current }: { current: WorkspaceKey }) {
	return (
		<section>
			<Head
				cover={
					// The strip drawn small, its controls numbered and explained under the title.
					<div aria-hidden='true' className='overflow-x-auto rounded-xl border border-[var(--rule)] bg-[var(--paper-2)] px-5 pb-8 pt-10 [scrollbar-width:thin] @xl:px-8 @xl:pb-12 @xl:pt-14'>
						<div className='flex min-w-[34rem] items-center justify-between gap-4 rounded-xl bg-[var(--paper)] px-4 py-3 font-[family-name:var(--font-display)] text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)] shadow-[0_14px_30px_-16px_rgba(0,0,0,0.35)]'>
							<span className='flex items-center gap-5'>
								<Mock n={1}>
									<b className='text-[var(--ink)]'>Workspace:</b> {itemOf(current).label} <CaretDownIcon size={10} weight='bold' aria-hidden='true' />
								</Mock>
								<Mock n={2}>
									<FolderOpenIcon size={12} weight='bold' aria-hidden='true' /> Projects <CaretDownIcon size={10} weight='bold' aria-hidden='true' />
								</Mock>
							</span>
							<span className='flex items-center gap-5'>
								<Mock n={3}>Guide</Mock>
								<span>About</span>
								<Mock n={4}>
									<MagnifyingGlassIcon size={12} weight='bold' aria-hidden='true' /> Search
								</Mock>
							</span>
						</div>
					</div>
				}
				kicker='Getting around'
				title='A few things that work the same everywhere.'
				lead='Every workspace has the same strip at the top, and the same habits underneath: search, sources, data, and who to tell when something is wrong.'
			/>

			<Part title='The strip at the top of every page' aside='Numbered as drawn above'>
				<ol>
					{[
						['Workspace', 'Moves you between the workspaces. It always shows the one you are in.'],
						['Projects', 'Opens the projects. On a phone they are in the menu.'],
						['Guide', 'Brings this guide back whenever you want it.'],
						['Search', 'Searches every workspace at once: a town, a law, a member, an office, a supplier.'],
					].map(([t, d], i) => (
						<Line key={t} n={i + 1} title={t} text={d} />
					))}
				</ol>
			</Part>

			<Part title='Habits worth knowing'>
				<ul>
					{/* Each tip with a small drawing of the thing it is about. */}
					<Tip icon={MagnifyingGlassIcon} title='Search everything' text='Search at the top of every page, or ⌘K (Ctrl+K), looks through every workspace at once.'>
						<span className='flex items-center gap-2 rounded-full border border-[var(--rule)] bg-[var(--paper)] px-3 py-2 text-[0.8125rem]'>
							<MagnifyingGlassIcon size={13} aria-hidden='true' className='text-[var(--ink-3)]' /> Cotabato City<span className='h-3.5 w-px bg-[var(--accent)]' />
						</span>
						{[
							['Cotabato City', 'City'],
							['Bills filed by its members', 'Legislation'],
						].map(([t, k]) => (
							<span key={t} className='mt-1.5 flex items-center justify-between rounded-lg bg-[var(--paper)] px-3 py-1.5 text-[0.75rem]'>
								<span className='font-semibold'>{t}</span>
								<span className='text-[0.5625rem] font-semibold uppercase tracking-[0.12em] text-[var(--ink-3)]'>{k}</span>
							</span>
						))}
					</Tip>
					<Tip icon={SealCheckIcon} title='Check the source' text='Figures and records link to the official document they came from, and each workspace has a Sources page.'>
						<span className='block rounded-lg bg-[var(--paper)] px-3 py-2.5'>
							<span className='block text-[0.625rem] uppercase tracking-[0.12em] text-[var(--ink-3)]'>Bangsamoro budget, 2026</span>
							<span className='num block whitespace-nowrap font-[family-name:var(--font-display)] text-[1.375rem] font-bold leading-tight'>₱114.08 billion</span>
							<span className='mt-2 inline-flex items-center gap-1 rounded-full border border-[var(--accent)] px-2 py-0.5 text-[0.6875rem] font-semibold text-[var(--accent)]'>
								Source <ArrowUpRightIcon size={10} weight='bold' aria-hidden='true' />
							</span>
						</span>
					</Tip>
					<Tip icon={DatabaseIcon} title='Take the data' text='Open data has the records of every workspace as tables you can download.' href='https://betterbarmm.com/data' cta='Open data'>
						<span className='block overflow-hidden rounded-lg border border-[var(--rule)] bg-[var(--paper)] text-[0.6875rem]'>
							{['Municipality · Population · km²', 'Wao · 51,081 · 485.24', 'Datu Montawal · 42,181 · 461.1'].map((r, i) => (
								<span key={r} className={`flex items-center justify-between px-3 py-1.5 ${i ? 'border-t border-[var(--rule)] text-[var(--ink-2)]' : 'bg-[var(--paper-2)] font-semibold'}`}>
									{r}
									{i === 0 ? <DownloadSimpleIcon size={12} weight='bold' aria-hidden='true' className='text-[var(--accent)]' /> : null}
								</span>
							))}
						</span>
					</Tip>
					<Tip icon={EnvelopeSimpleIcon} title='Spot a mistake?' text='Email support@betterbarmm.com with the page and what is wrong. An editor checks it against the source.' href='mailto:support@betterbarmm.com' cta='Email us'>
						<span className='block rounded-lg bg-[var(--paper)] px-3 py-2 text-[0.75rem] leading-5'>
							<span className='block text-[var(--ink-3)]'>To: support@betterbarmm.com</span>
							<span className='block font-semibold'>The page, and what it should say</span>
						</span>
					</Tip>
				</ul>
			</Part>

			<Part title='Not sure where to start?'>
				<ol>
					{(
						[
							['home', 'The region explained in chapters: its history, government, people and places.'],
							['lgu', 'A page for your province, city or municipality, and each of its barangays.'],
						] as const
					).map(([k, text], i) => {
						const w = itemOf(k)
						return <Line key={k} n={i + 1} title={w.label} sub={bare(w.href)} text={text} href={w.href} />
					})}
				</ol>
			</Part>
		</section>
	)
}

/** A habit, as a line: what it is on the left, a small drawing of it on the right. */
function Tip({ icon: Icon, title, text, href, cta, children }: { icon: Icon; title: string; text: string; href?: string; cta?: string; children: React.ReactNode }) {
	return (
		<li className='grid items-start gap-5 border-b border-[var(--rule)] py-6 last:border-b-0 @2xl:grid-cols-[minmax(0,1fr)_17rem] @2xl:gap-8'>
			<span className='flex gap-4'>
				<span className='grid size-10 shrink-0 place-items-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]'>
					<Icon size={18} weight='duotone' aria-hidden='true' />
				</span>
				<span className='min-w-0'>
					<span className='block font-[family-name:var(--font-display)] text-[0.96875rem] font-bold'>{title}</span>
					<span className='mt-1 block text-[0.8125rem] leading-[1.65] text-[var(--ink-2)]'>{text}</span>
					{href ? (
						<a href={href} className='mt-2 inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-[var(--accent)] hover:underline'>
							{cta} <ArrowUpRightIcon size={11} weight='bold' aria-hidden='true' />
						</a>
					) : null}
				</span>
			</span>
			<span aria-hidden='true' className='block rounded-xl bg-[var(--paper-2)] p-3'>
				{children}
			</span>
		</li>
	)
}

/** A control of the strip as the last step draws it, with its number over it. */
function Mock({ n, children }: { n: number; children: React.ReactNode }) {
	return (
		<span className='relative inline-flex items-center gap-1.5 whitespace-nowrap'>
			<span className='num absolute -top-3.5 left-1/2 grid size-4 -translate-x-1/2 place-items-center rounded-full bg-[var(--accent-fill)] text-[0.5625rem] font-bold tracking-normal text-white'>{n}</span>
			{children}
		</span>
	)
}
