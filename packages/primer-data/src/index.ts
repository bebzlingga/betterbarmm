export type DiscoverBarmmReference = {
	label: string
	href: string
}

export type DiscoverBarmmPeople = {
	name: string
	description: string
	href?: string
}

export type DiscoverBarmmPeopleGroup = {
	category: string
	description: string
	people: DiscoverBarmmPeople[]
}

export type DiscoverBarmmDetailCard = {
	label: string
	value?: string
	title: string
	description: string
	href?: string
	sourceLabel?: string
}

export type DiscoverBarmmTimelineEvent = {
	era: string
	title: string
	description: string
}

export type DiscoverBarmmTopic = {
	slug: string
	label: string
	navTitle?: string
	title: string
	description: string
	sections: string[]
	references: DiscoverBarmmReference[]
	detailEyebrow?: string
	detailTitle?: string
	detailDescription?: string
	detailCards?: DiscoverBarmmDetailCard[]
	peopleGroups?: DiscoverBarmmPeopleGroup[]
	timeline?: DiscoverBarmmTimelineEvent[]
}

/* ============================================================
   The region, in figures

   Discover opens with numbers rather than prose because a reader who has
   never heard of BARMM needs a shape to hang the rest on: how many seats,
   split how, elected when.

   Every figure below is transcribed from this repository's own election
   dataset — `datasets/election/election.min.json`, which carries the
   COMELEC and Parliament sources behind each one. It is transcribed
   rather than imported because the landing site does not otherwise depend
   on the election workspace, and four numbers are not worth a dependency.
   If the dataset moves, these move with it.
   ============================================================ */

export type BangsamoroSeatBlock = {
	constituency: string
	seats: number
}

/**
 * Single-member district seats by constituency, 32 in total.
 *
 * Sulu is absent rather than listed at zero. The Supreme Court excluded it
 * from BARMM, so it is not a constituency with no seats — it is not a
 * constituency.
 */
export const bangsamoroDistrictSeats: BangsamoroSeatBlock[] = [
	{ constituency: 'Lanao del Sur', seats: 9 },
	{ constituency: 'Maguindanao del Norte', seats: 5 },
	{ constituency: 'Maguindanao del Sur', seats: 5 },
	{ constituency: 'Basilan', seats: 4 },
	{ constituency: 'Tawi-Tawi', seats: 4 },
	{ constituency: 'Cotabato City', seats: 3 },
	{ constituency: 'Special Geographic Area', seats: 2 },
]

export const bangsamoroParliament = {
	totalSeats: 80,
	partyRepresentativeSeats: 40,
	districtSeats: 32,
	reservedSeats: 8,
	majorityThreshold: 41,
	/** First regular parliamentary election under the Bangsamoro Organic Law. */
	electionDay: 'September 14, 2026',
	source: {
		label: 'BetterBARMM election dataset',
		href: 'https://election.betterbarmm.com/results',
	},
} as const

export const discoverBarmmTopics: DiscoverBarmmTopic[] = [
	{
		slug: 'history',
		label: 'History',
		navTitle: 'History',
		title: 'How BARMM came to be',
		description: 'A plain-language path from identity and peace talks to the Bangsamoro Organic Law and BARMM transition.',
		sections: [
			'What followed was a long cycle of deals that fell short. The Tripoli Agreement in 1976 promised autonomy and did not deliver it; the first autonomous region, set up at the end of the 1980s, arrived with powers thinner than the ones being demanded; a final peace deal with the MNLF in 1996 left the underlying question open. In 2008 an agreement on ancestral domain was struck down by the Supreme Court before it could be signed — which is why the map of what it would have covered is worth looking at.',
			'The settlement that held was built in stages: a framework agreement in 2012, a comprehensive one in 2014, and a law in 2018. That law is the Bangsamoro Organic Law. It was ratified in plebiscites in 2019, and it did three things at once — it abolished the ARMM, drew the new region by asking each area whether it wanted to be in it, and created a parliament to govern what the vote produced.',
			'The parliament that governed from 2019 was a transitional one, appointed rather than elected, and it spent the years after ratification building ministries, codes and budgets from very little. The first regular election, on 14 September 2026, ended that: the elected Parliament first sat on 30 October 2026 and chose Abdulraof Macacua as Chief Minister, 51 votes to 27, and the region is now governed by a body the voters chose.',
		],
		references: [
			{
				label: 'BARMM legal basis and mandate',
				href: 'https://bangsamoro.gov.ph/about-us/legal-basis-mandate/',
			},
			{
				label: 'Bangsamoro Government transition report',
				href: 'https://bangsamoro.gov.ph/news/latest-news/2019-bangsamoro-government-made-significant-strides-in-governance/',
			},
		],
		timeline: [
			{
				era: 'Before 1565',
				title: 'Sultanates and self-rule',
				description: 'Long before Manila became a colonial capital, the peoples of Mindanao and the Sulu archipelago governed themselves. Islam arrived through trade and missionaries from the 13th and 14th centuries, and by the 15th century powerful sultanates had formed — among them the Sultanate of Sulu (traditionally dated to around 1457) and the Sultanate of Maguindanao. These states ran their own courts, collected tribute, maintained armies and navies, and traded across maritime Southeast Asia — leaving the Bangsamoro a deep memory of sovereignty and self-rule.',
			},
			{
				era: '1565–1898',
				title: 'Three centuries of resistance',
				description: 'When Spain colonized the northern Philippines, it tried again and again to bring the Muslim south under its control — and never fully succeeded. Across more than three centuries, the sultanates fought a long series of campaigns the Spanish called the "Moro Wars," defending their territory, faith, and institutions. That sustained resistance is why the region entered the 20th century with a distinct history, largely unconquered and never integrated into the colonial order on Spanish terms.',
			},
			{
				era: '1899–1946',
				title: 'Annexation under American rule',
				description: 'After Spain ceded the Philippines to the United States in 1898, American forces moved to place the Moro territories under a single Philippine administration — through military campaigns in Sulu and Lanao, and later through civil governance and public-land laws. Homesteading and resettlement policies began opening Moro lands to migrants from the north. These decades folded the sultanate territories into a unitary state without the consent of their peoples, planting grievances over land, identity, and self-government that would shape the century ahead.',
			},
			{
				era: '1946–1967',
				title: 'Marginalization in the homeland',
				description: 'Philippine independence in 1946 did not resolve those grievances. Resettlement programs kept moving settlers into Mindanao, steadily shifting land ownership and the demographic balance of once majority-Moro provinces. Political and economic power concentrated elsewhere, and many Moro communities came to feel like a marginalized minority in their own historic homeland — a sense of dispossession that made the coming decade combustible.',
			},
			{
				era: '1968',
				title: 'The Jabidah massacre',
				description: 'In March 1968, reports emerged that Moro military trainees had been killed on Corregidor Island in a secret operation later known as the Jabidah incident. The details remain contested to this day, but the story struck a nerve. It became a powerful symbol of how little the state seemed to value Moro lives, and a catalyst for a new, more organized Bangsamoro political consciousness — pushing long-simmering grievances into open mobilization.',
			},
			{
				era: '1969–1972',
				title: 'The MNLF takes up the cause',
				description: 'Out of that awakening, Nur Misuari and other young activists founded the Moro National Liberation Front (MNLF), which took shape around 1969 to 1972. The MNLF reframed the struggle as one for Bangsamoro self-determination and launched an armed campaign that escalated sharply after martial law was declared in 1972. By the mid-1970s the fighting in Mindanao had grown into one of the largest internal conflicts the country had seen.',
			},
			{
				era: '1976',
				title: 'The Tripoli Agreement',
				description: 'With the Organization of Islamic Cooperation mediating and Libya hosting, the government and the MNLF signed the Tripoli Agreement in December 1976. It envisioned autonomy for a Bangsamoro region spanning 13 provinces. But the two sides disagreed sharply over how to implement it — including a plebiscite the MNLF rejected — so the agreement was never fully carried out and the fighting resumed.',
			},
			{
				era: '1977–1984',
				title: 'The MILF emerges',
				description: 'The stalled peace and disagreements over strategy, ideology, and religious direction split the movement. Hashim Salamat led a faction that broke away from the MNLF in the late 1970s and, by 1984, formally organized as the Moro Islamic Liberation Front (MILF). Emphasizing an Islamic character to the struggle, the MILF grew over the following decades into the largest Bangsamoro armed movement and, eventually, the main counterpart of the government in peace talks.',
			},
			{
				era: '1989–1990',
				title: 'The first autonomous region',
				description: 'Acting on a mandate in the 1987 Constitution, Congress passed Republic Act 6734 in 1989 to create the Autonomous Region in Muslim Mindanao (ARMM). A plebiscite that year decided which areas would join, and only four provinces initially voted in. Inaugurated in 1990, the ARMM was the first attempt at Moro autonomy under Philippine law — but many saw it as under-powered and under-funded, falling short of the Tripoli terms.',
			},
			{
				era: '1996',
				title: 'MNLF signs a final peace deal',
				description: 'After years of talks, the MNLF and the government signed the Final Peace Agreement in September 1996, meant to fully implement the 1976 Tripoli accord. Nur Misuari became ARMM governor, and a transitional body was created to steer development in conflict-affected areas. The deal ended the MNLF war — but it did not include the MILF, whose separate track and demands remained unresolved.',
			},
			{
				era: '2008',
				title: 'A deal struck down',
				description: 'Negotiations with the MILF produced a Memorandum of Agreement on Ancestral Domain (MOA-AD) in 2008, which would have expanded Moro self-governance and territory. Before it could be signed, the Supreme Court halted it and later ruled it unconstitutional. The collapse set off a wave of violence in parts of Mindanao and displaced hundreds of thousands — but it also pushed both sides to rebuild the process on firmer legal ground.',
			},
			{
				era: '2012',
				title: 'Framework Agreement on the Bangsamoro',
				description: 'In October 2012, the government and the MILF signed the Framework Agreement on the Bangsamoro, a roadmap to replace the ARMM with a new and more autonomous entity to be called the Bangsamoro. It set out the broad architecture — a ministerial form of government, wider powers, and arrangements for sharing wealth and authority — and created a commission to draft the enabling law.',
			},
			{
				era: '2014',
				title: 'The Comprehensive Agreement',
				description: 'On March 27, 2014, the two sides signed the Comprehensive Agreement on the Bangsamoro (CAB), folding the Framework Agreement and its annexes into a single, complete peace accord. The CAB marked the formal end of the decades-long MILF armed struggle and became the political and moral basis for drafting the new organic law that would define the future Bangsamoro.',
			},
			{
				era: '2018',
				title: 'The Bangsamoro Organic Law',
				description: 'After an earlier attempt failed, Congress passed and the President signed Republic Act 11054, the Bangsamoro Organic Law, in July 2018. It replaced the ARMM charter and set the legal framework for a new region: an 80-member Bangsamoro Parliament, a ministerial (parliamentary) form of regional government led by a chief minister, and broader fiscal and political powers than the ARMM ever held.',
			},
			{
				era: '2019',
				title: 'BARMM is ratified',
				description: 'The Organic Law went to the people in a two-part plebiscite in January and February 2019. Voters ratified it, and additional areas — Cotabato City and 63 barangays of Cotabato province, today’s Special Geographic Area — voted to join. The Bangsamoro Autonomous Region in Muslim Mindanao (BARMM) formally replaced the ARMM, and the Bangsamoro Transition Authority (BTA) was inaugurated with MILF chair Ahod "Al Haj Murad" Ebrahim as interim chief minister.',
			},
			{
				era: '2019–2026',
				title: 'Building the institutions',
				description: 'The transition was about turning a peace agreement into a working government. That meant decommissioning thousands of MILF combatants and their weapons, running normalization and development programs in former conflict zones, and building the machinery of a region almost from scratch — ministries, a bureaucracy, budgets, an electoral code, and an administrative code. Because the task was so large, the transition period was extended to 2025, and the first election was then reset more than once, so the appointed Transition Authority governed until October 2026.',
			},
			{
				era: 'September 14, 2026',
				title: 'The first regular election',
				description: 'The transition culminated in the first regular parliamentary elections, held on September 14, 2026. Voters elected the 80-member Bangsamoro Parliament — through party-representative, single-member district, and reserved-sector seats — and that Parliament, at its first sitting on October 30, 2026, chose Abdulraof Macacua as chief minister, 51 votes to 27. It was the moment the Bangsamoro moved from an appointed transition authority to a government its own people elected.',
			},
		],
	},
	{
		slug: 'governance',
		label: 'Governance',
		navTitle: 'Government',
		title: 'How the Bangsamoro government works',
		description: 'How Parliament, the Chief Minister, ministries, and public offices fit together.',
		// No opening prose. What it said — that this is a parliamentary government
		// with a Chief Minister and ministries under it — is what the modules below
		// set out at length, each beside the record it is read from.
		sections: [],
		detailEyebrow: 'At the top',
		detailTitle: 'The offices that lead',
		detailDescription:
			'The legal basis the government stands on, the Parliament that makes the region’s laws, the Office of the Chief Minister, and the senior offices that run the Cabinet. The ministries and the offices beside them follow.',
		detailCards: [
			{
				label: 'Government type',
				value: 'Parliamentary',
				title: 'Autonomous regional government under the Bangsamoro Organic Law',
				description:
					'BARMM has its own regional institutions under Philippine law. Its parliamentary model links lawmaking, cabinet leadership, and executive administration more closely than a presidential local government setup.',
				href: 'https://bangsamoro.gov.ph/about-us/legal-basis-mandate/',
				sourceLabel: 'Legal basis',
			},
			{
				label: 'Executive',
				value: 'OCM',
				title: 'Office of the Chief Minister',
				description:
					'The Chief Minister leads the Bangsamoro Government, sets executive priorities, works with the Cabinet, and oversees the regional administration through ministries and attached offices.',
				href: 'https://bangsamoro.gov.ph/officials/key-officials/',
				sourceLabel: 'Key officials',
			},
			{
				label: 'Legislative',
				value: 'Parliament',
				title: 'Bangsamoro Parliament',
				description:
					'The Parliament deliberates and passes Bangsamoro laws, handles bills and resolutions, reviews public issues through committees, and provides the legislative side of regional self-government.',
				href: 'https://parliament.bangsamoro.gov.ph/',
				sourceLabel: 'Parliament',
			},
			{
				label: 'Cabinet support',
				value: 'Senior offices',
				title: 'Deputy Chief Ministers, Senior Minister, and Cabinet Secretary',
				description:
					'These offices support executive coordination, cabinet work, island and mainland concerns, policy follow-through, and day-to-day government management around the Chief Minister.',
				href: 'https://bangsamoro.gov.ph/officials/key-officials/',
				sourceLabel: 'Key officials',
			},
			{
				label: 'Attached office',
				value: 'BICTO',
				title: 'Bangsamoro Information and Communications Technology Office',
				description:
					'Supports digital government, ICT systems, connectivity, information systems, cybersecurity-related coordination, and technology capacity for ministries and communities.',
				href: 'https://bangsamoro.gov.ph/information-communications-technology-office/',
				sourceLabel: 'BICTO',
			},
			{
				label: 'Attached office',
				value: 'BIO',
				title: 'Bangsamoro Information Office',
				description:
					'Handles government information work, public updates, media coordination, official announcements, and communication support across ministries, agencies, and offices.',
				href: 'https://bangsamoro.gov.ph/officials/key-officials/',
				sourceLabel: 'Key officials',
			},
			{
				label: 'Planning office',
				value: 'BPDA',
				title: 'Bangsamoro Planning and Development Authority',
				description:
					'Leads socioeconomic planning, policy coordination, development programming, monitoring, evaluation, research, statistics, and investment planning for the Bangsamoro Government.',
				href: 'https://bpda.bangsamoro.gov.ph/',
				sourceLabel: 'BPDA',
			},
			{
				label: 'Legal office',
				value: 'BAGO',
				title: "Bangsamoro Attorney General's Office",
				description:
					'Provides legal support to the Bangsamoro Government, including government legal representation, legal opinions, intergovernmental coordination, and justice-related policy work.',
				href: 'https://bago.bangsamoro.gov.ph/',
				sourceLabel: 'BAGO',
			},
			{
				label: 'Cultural heritage',
				value: 'BCPCH',
				title: 'Bangsamoro Commission for the Preservation of Cultural Heritage',
				description:
					'Documents, preserves, conserves, and promotes Bangsamoro history, culture, arts, traditions, cultural properties, shrines, heritage sites, libraries, and museums.',
				href: 'https://bcpch.bangsamoro.gov.ph/mandate/',
				sourceLabel: 'BCPCH',
			},
			{
				label: 'Rights body',
				value: 'BHRC',
				title: 'Bangsamoro Human Rights Commission',
				description:
					'Works on human rights promotion, protection, monitoring, education, and accountability concerns within the autonomous region.',
				href: 'https://bhrc.bangsamoro.gov.ph/',
				sourceLabel: 'BHRC',
			},
			{
				label: 'Sectoral office',
				value: 'BWC',
				title: 'Bangsamoro Women Commission',
				description:
					'Advances gender-responsive governance, women-focused policy, gender and development coordination, and programs that support women across the region.',
				href: 'https://bwc.bangsamoro.gov.ph/',
				sourceLabel: 'BWC',
			},
			{
				label: 'Sectoral office',
				value: 'BYC',
				title: 'Bangsamoro Youth Commission',
				description:
					'Supports youth participation, youth development programs, leadership initiatives, policy coordination, and representation of young Bangsamoro constituents.',
				href: 'https://byc.bangsamoro.gov.ph/',
				sourceLabel: 'BYC',
			},
			{
				label: 'Attached office',
				value: 'BSC',
				title: 'Bangsamoro Sports Commission',
				description:
					'Supports regional sports development, athlete welfare, community sports programs, partnerships, and sports-related initiatives across Bangsamoro communities.',
				href: 'https://bsc.bangsamoro.gov.ph/',
				sourceLabel: 'BSC',
			},
			{
				label: 'Religious authority',
				value: 'BDI',
				title: "Bangsamoro Darul-Ifta'",
				description:
					'Provides Islamic guidance, religious advisory work, and faith-related public reference for the Bangsamoro Government and Muslim communities.',
				href: 'https://bdi.bangsamoro.gov.ph/',
				sourceLabel: 'BDI',
			},
			{
				label: 'Ports authority',
				value: 'BPMA',
				title: 'Bangsamoro Ports Management Authority',
				description:
					'Handles port administration, port development, maritime gateway coordination, and public infrastructure concerns tied to regional trade and mobility.',
				href: 'https://bpma.bangsamoro.gov.ph/',
				sourceLabel: 'BPMA',
			},
			{
				label: 'Public learning',
				value: 'DAB',
				title: 'Development Academy of the Bangsamoro',
				description:
					'Supports capacity building, public-sector learning, leadership development, research, and institutional strengthening for Bangsamoro governance.',
				href: 'https://dab.bangsamoro.gov.ph/',
				sourceLabel: 'DAB',
			},
			{
				label: 'Enterprise office',
				value: 'CSEA',
				title: 'Cooperative and Social Enterprise Authority',
				description:
					'Supports cooperatives, social enterprises, enterprise development, and community-based economic organizations across the region.',
				href: 'https://csea.bangsamoro.gov.ph/',
				sourceLabel: 'CSEA',
			},
			{
				label: 'Pilgrimage office',
				value: 'BPA',
				title: 'Bangsamoro Pilgrimage Authority',
				description:
					'Coordinates pilgrimage-related concerns, support services, and public information for Bangsamoro constituents participating in religious travel.',
				href: 'https://bpa.bangsamoro.gov.ph/',
				sourceLabel: 'BPA',
			},
			{
				label: 'Public finance',
				value: 'MFBM',
				title: 'Ministry of Finance, and Budget and Management',
				description:
					'Handles budget preparation, fiscal management, treasury and financial systems, and the public finance processes that shape how regional funds move.',
				href: 'https://mfbm.bangsamoro.gov.ph/',
				sourceLabel: 'MFBM',
			},
			{
				label: 'Education',
				value: 'MBHTE',
				title: 'Ministry of Basic, Higher and Technical Education',
				description:
					'Leads the regional education portfolio, covering basic education, higher education, technical education, and education systems that serve Bangsamoro learners.',
				href: 'https://mbhte.bangsamoro.gov.ph/',
				sourceLabel: 'MBHTE',
			},
			{
				label: 'Health',
				value: 'MOH',
				title: 'Ministry of Health',
				description:
					'Oversees health policy, public health programs, health facilities coordination, disease response, and service delivery priorities across BARMM communities.',
				href: 'https://moh.bangsamoro.gov.ph/',
				sourceLabel: 'MOH',
			},
			{
				label: 'Housing',
				value: 'MHSD',
				title: 'Ministry of Human Settlements and Development',
				description:
					'Handles human settlements, housing-related policy, shelter programs, and settlement development concerns across Bangsamoro communities.',
				href: 'https://mhsd.bangsamoro.gov.ph/',
				sourceLabel: 'MHSD',
			},
			{
				label: 'Local governance',
				value: 'MILG',
				title: 'Ministry of the Interior and Local Government',
				description:
					'Works with provinces, cities, municipalities, barangays, and public safety partners on local governance, community administration, and local institutional capacity.',
				href: 'https://milg.bangsamoro.gov.ph/',
				sourceLabel: 'MILG',
			},
			{
				label: 'Labor',
				value: 'MOLE',
				title: 'Ministry of Labor and Employment',
				description:
					'Works on labor standards, employment facilitation, worker welfare, livelihood support, and labor-market concerns in the region.',
				href: 'https://mole.bangsamoro.gov.ph/',
				sourceLabel: 'MOLE',
			},
			{
				label: 'Public safety',
				value: 'MPOS',
				title: 'Ministry of Public Order and Safety',
				description:
					'Coordinates public order, safety, peace-and-security programs, risk reduction, and community safety concerns within the Bangsamoro Government.',
				href: 'https://mpos.bangsamoro.gov.ph/',
				sourceLabel: 'MPOS',
			},
			{
				label: 'Infrastructure',
				value: 'MPW',
				title: 'Ministry of Public Works',
				description:
					'Plans and implements regional infrastructure such as roads, bridges, public buildings, flood-control works, and other public construction programs.',
				href: 'https://mpw.bangsamoro.gov.ph/',
				sourceLabel: 'MPW',
			},
			{
				label: 'Science and tech',
				value: 'MOST',
				title: 'Ministry of Science and Technology',
				description:
					'Leads science, technology, innovation, scholarship, research, and applied technical programs that support regional development.',
				href: 'https://most.bangsamoro.gov.ph/',
				sourceLabel: 'MOST',
			},
			{
				label: 'Food and land',
				value: 'MAFAR',
				title: 'Ministry of Agriculture, Fisheries and Agrarian Reform',
				description:
					'Supports farming, fisheries, agrarian reform, food security, rural production, and livelihood systems tied to land and coastal economies.',
				href: 'https://mafar.bangsamoro.gov.ph/',
				sourceLabel: 'MAFAR',
			},
			{
				label: 'Social services',
				value: 'MSSD',
				title: 'Ministry of Social Services and Development',
				description:
					'Leads social welfare, protection programs, emergency assistance, family and community support, and services for vulnerable sectors.',
				href: 'https://mssd.bangsamoro.gov.ph/',
				sourceLabel: 'MSSD',
			},
			{
				label: 'Trade and tourism',
				value: 'MTIT',
				title: 'Ministry of Trade, Investments and Tourism',
				description:
					'Promotes trade, enterprise development, investment, tourism, halal industry opportunities, and market-facing economic programs.',
				href: 'https://mtit.bangsamoro.gov.ph/',
				sourceLabel: 'MTIT',
			},
			{
				label: 'Environment',
				value: 'MENRE',
				title: 'Ministry of Environment, Natural Resources and Energy',
				description:
					'Handles environmental management, natural resources, protected areas, land-related regulatory work, conservation, and energy concerns.',
				href: 'https://menre.bangsamoro.gov.ph/',
				sourceLabel: 'MENRE',
			},
			{
				label: 'Indigenous peoples',
				value: 'MIPA',
				title: "Ministry of Indigenous Peoples' Affairs",
				description:
					'Represents and supports Indigenous peoples concerns in regional governance, including cultural rights, community welfare, and policy coordination.',
				href: 'https://mipa.bangsamoro.gov.ph/',
				sourceLabel: 'MIPA',
			},
			{
				label: 'Transport and comms',
				value: 'MOTC',
				title: 'Ministry of Transportation and Communications',
				description:
					'Handles transportation, communications, mobility systems, sector coordination, and related public-service concerns for the region.',
				href: 'https://motc.bangsamoro.gov.ph/',
				sourceLabel: 'MOTC',
			},
		],
		references: [
			{
				label: 'BARMM legal basis and mandate',
				href: 'https://bangsamoro.gov.ph/about-us/legal-basis-mandate/',
			},
			{
				label: 'BARMM key officials',
				href: 'https://bangsamoro.gov.ph/officials/key-officials/',
			},
			{
				label: 'Chief Minister Macacua assumption report',
				href: 'https://bangsamoro.gov.ph/news/latest-news/cm-macacua-officially-takes-helm-vows-to-continue-ebrahims-moral-governance-agenda/',
			},
			{
				label: 'Bangsamoro Parliament',
				href: 'https://parliament.bangsamoro.gov.ph/',
			},
		],
	},
	{
		slug: 'people',
		label: 'People',
		navTitle: 'People',
		title: 'Peoples and communities of Bangsamoro',
		description: 'Meet the Moro, Indigenous, and settler communities that shape Bangsamoro public life.',
		// No lede. The one paragraph this chapter had said the communities are
		// grouped three ways and to follow the sources — which is what the module
		// directly below it says at greater length, beside the groups themselves.
		sections: [],
		peopleGroups: [
			{
				category: 'Islamized ethnolinguistic groups',
				description:
					'BCPCH lists 13 Moro ethnolinguistic groups under this category. They are connected by Islam and Bangsamoro identity, but each has its own language, homeland, history, and cultural practice.',
				people: [
					{
						name: 'Meranao',
						description:
							'The Meranao are strongly associated with Lake Lanao and Lanao del Sur. BCPCH describes the name as meaning people of the lake, with cultural life tied to Marawi, lake communities, textiles, metalwork, woodcraft, and the torogan.',
						href: 'https://bcpch.bangsamoro.gov.ph/meranao/',
					},
					{
						name: 'Maguindanaon',
						description:
							'The Maguindanaon are associated with the Pulangi River valley, Maguindanao, Cotabato, and nearby provinces. BCPCH notes lower-valley and upper-valley groups linked to the Sultanate of Maguindanao and the Rajahship of Buayan.',
						href: 'https://bcpch.bangsamoro.gov.ph/maguindanaon/',
					},
					{
						name: 'Iranun',
						description:
							'The Iranun are closely related culturally and linguistically to the Meranao and Maguindanaon. BCPCH places many Iranun communities along the Illana Bay coast, Maguindanao, Zamboanga del Sur, and wider maritime routes.',
						href: 'https://bcpch.bangsamoro.gov.ph/iranun/',
					},
					{
						name: 'Yakan',
						description:
							'The Yakan are concentrated in Basilan, including Lamitan, Tipo-Tipo, Sumisip, and Tuburan. BCPCH highlights farming, upland rice cultivation, community religious leadership, weaving, and colorful traditional dress.',
						href: 'https://bcpch.bangsamoro.gov.ph/yakan/',
					},
					{
						name: 'Tausug',
						description:
							'The Tausug are the dominant group of the Sulu archipelago in BCPCH accounts, with communities in Jolo, Indanan, Siasi, Patikul, and beyond. Their name is linked to Jolo, Sulu, coastal and interior dialects, and Sulu political history.',
						href: 'https://bcpch.bangsamoro.gov.ph/tausug/',
					},
					{
						name: 'Sama',
						description:
							'Sama communities form a wide island and coastal ethnolinguistic world across Sulu, Tawi-Tawi, Basilan, Zamboanga, and nearby seas. The name covers many local identities, languages, and maritime or coastal livelihoods.',
					},
					{
						name: 'Sama di Laut',
						description:
							'Sama di Laut communities are often associated with sea-oriented life, navigation, fishing, boat culture, diving, and coastal settlement. BCPCH lists them separately from Sama in its Bangsamoro People page.',
					},
					{
						name: 'Jama Mapun',
						description:
							'The Jama Mapun are native to Mapun, formerly Cagayan de Tawi-Tawi, and Turtle Islands, with communities also found in northern Palawan and nearby islands. BCPCH notes a Sama-Bajau language and Muslim identity.',
						href: 'https://bcpch.bangsamoro.gov.ph/jama-mapun/',
					},
					{
						name: 'Kagan/Kalagan',
						description:
							'The Kagan or Kalagan are Islamized communities in Davao and neighboring areas. BCPCH describes cultural contact and intermarriage with Tausug and Maguindanaon communities, with language links to Tagakaolo, Tausug, and Maguindanaon.',
						href: 'https://bcpch.bangsamoro.gov.ph/kagan-kalagan/',
					},
					{
						name: 'Kolibugan',
						description:
							'BCPCH describes Kolibugan identity as connected to Subanun communities who intermarried with Tausug and Sama communities in western Mindanao. Their culture shares elements with Subanun, Tausug, and Sama traditions.',
						href: 'https://bcpch.bangsamoro.gov.ph/kolibugan/',
					},
					{
						name: 'Sangil',
						description:
							'Sangil communities are found in Balut, Sarangani, and parts of coastal South Cotabato and Davao del Sur. BCPCH links their ancestry to Sangihe in eastern Indonesia and notes an Austronesian language with affinity to Sama.',
						href: 'https://bcpch.bangsamoro.gov.ph/sangil/',
					},
					{
						name: 'Molbog',
						description:
							'The Molbog are associated with Balabac and southern Palawan. BCPCH describes links to North Borneo, contact with Tausug traders, Islamization, subsistence farming, fishing, barter trade, and lexical ties with Sama, Tausug, and Palawano.',
						href: 'https://bcpch.bangsamoro.gov.ph/molbog/',
					},
					{
						name: 'Palawanon',
						description:
							'BCPCH lists Palawanon among the Islamized ethnolinguistic groups and describes Palawan as rich in languages, culture, and archaeological memory, with many Palawanon communities living along upland rivers and some along the coast.',
						href: 'https://bcpch.bangsamoro.gov.ph/palawanon/',
					},
				],
			},
			{
				category: 'Indigenous peoples',
				description:
					'BCPCH lists Teduray, Lambangian, and Manobo Dulangan under Indigenous People. These communities are central to any accurate account of Bangsamoro land, ancestry, customary practice, and cultural governance.',
				people: [
					{
						name: 'Teduray',
						description:
							'BCPCH describes coastal, river, and mountain Teduray clans with distinct dialect variations. Teduray communities are found in Upi, South Upi, Dinaig, Ampatuan, Sultan Kudarat, and North Cotabato, with farming, hunting, fishing, basket weaving, and Indigenous customs.',
						href: 'https://bcpch.bangsamoro.gov.ph/teduray/',
					},
					{
						name: 'Lambangian',
						description:
							'BCPCH lists the Lambangian as an Indigenous people of the Bangsamoro. They are often discussed with Teduray and Dulangan Manobo communities in mainland Mindanao cultural, ancestral domain, and Indigenous governance contexts.',
					},
					{
						name: 'Manobo Dulangan',
						description:
							'BCPCH identifies Manobo Dulangan under Indigenous People and describes Manobo communities in the Cotabato Cordillera, Sultan Kudarat, Maguindanao, South Cotabato, and Sarangani, with Dulangan Manobo linked to mountain communities.',
						href: 'https://bcpch.bangsamoro.gov.ph/manobo/',
					},
				],
			},
			{
				category: 'Settler communities',
				description:
					'BCPCH also names settler communities, recognizing that the region has been shaped by migration, commerce, education, public service, and urban life alongside Moro and Indigenous histories.',
				people: [
					{
						name: 'Visaya',
						description:
							'BCPCH lists Visaya under settler communities. In a BARMM public guide, this points to Visayan migration, settlement, labor, trade, family networks, and everyday civic life in different parts of Mindanao.',
					},
					{
						name: 'Tagalog',
						description:
							"BCPCH lists Tagalog under settler communities and describes Tagalog as one of the country's largest ethnolinguistic groups, with Filipino language and national public life shaped by Tagalog and Manila-based variants.",
						href: 'https://bcpch.bangsamoro.gov.ph/tagalog/',
					},
					{
						name: 'Chinese',
						description:
							'BCPCH lists Chinese under settler communities. Chinese and Chinese-Filipino families and networks have long been part of trade, commerce, town life, and local public economies in Mindanao.',
					},
					{
						name: 'Other settler communities',
						description:
							'BCPCH uses an open-ended "Etc." category. This should be read carefully: local histories include other families and communities whose stories need documentation from municipal, provincial, and community sources.',
					},
				],
			},
		],
		references: [
			{
				label: 'BCPCH Bangsamoro People',
				href: 'https://bcpch.bangsamoro.gov.ph/bangsamoro-people/',
			},
			{
				label: 'BCPCH mandate',
				href: 'https://bcpch.bangsamoro.gov.ph/mandate/',
			},
			{
				label: 'BCPCH digital publications',
				href: 'https://bcpch.bangsamoro.gov.ph/bcpch-bangsamoro-cultural-heritage-digital-publication/',
			},
		],
	},
	{
		slug: 'culture-places',
		label: 'Culture & Places',
		navTitle: 'Culture & Places',
		title: 'Mosques, food, islands, and living heritage',
		description: 'A starting map of mosques, sacred sites, islands, food, textiles, and living heritage.',
		// No opening prose. The modules below carry it: the places and food it
		// summarised are set out card by card, and by people, further down.
		sections: [],
		detailCards: [
			{
				label: 'Faith landmarks',
				value: 'Mosques',
				title: 'Grand Mosque and Sheik Karimul Makhdum Mosque',
				description:
					'Cotabato City is known for the Sultan Haji Hassanal Bolkiah Mosque, while Simunul, Tawi-Tawi is home to the historic Sheik Karimul Makhdum Mosque, founded in 1380 and rebuilt over the centuries; 4 hardwood pillars inside date to the 17th century.',
				href: 'https://bangsamoro.gov.ph/news/latest-news/mtit-explores-tawi-tawis-tourism-spots/',
				sourceLabel: 'BARMM tourism',
			},
			{
				label: 'Cotabato landmarks',
				value: 'City layer',
				title: "Grand Mosque, PC Hill, Tamontaka Church, People's Palace, Timaco Hill",
				description:
					"BARMM's Kutawato Go feature lists well-known Cotabato City landmarks, from the Grand Mosque to Tamontaka Church and Sultan Kudarat Shrine.",
				href: 'https://bangsamoro.gov.ph/lifestyle/kutawato-go-a-virtual-tour-experience-in-cotabato-city/',
				sourceLabel: 'Kutawato Go',
			},
			{
				label: 'Island landscapes',
				value: 'Tawi-Tawi',
				title: 'Bud Bongao, Panampangan Island, Sangay Siapuh, and coastal resorts',
				description:
					"MTIT's Tawi-Tawi tourism inventory highlights Bud Bongao, Panampangan Island, Sangay Siapuh Island Resort, Bihing Tahik Resort, and other island destinations.",
				href: 'https://bangsamoro.gov.ph/news/latest-news/mtit-explores-tawi-tawis-tourism-spots/',
				sourceLabel: 'MTIT tourism',
			},
			{
				label: 'Food culture',
				value: 'Halal cuisine',
				title: 'Tiyula Itum, pastil, palapa, piaparan, kumukunsi, and more',
				description:
					'BARMM showcases Bangsamoro food as heritage: Tausug Tiyula Itum, Maguindanaoan dishes, Maranao piaparan, pastil, palapa, tapay, daral, and other local favorites.',
				href: 'https://bangsamoro.gov.ph/news/latest-news/mtit-flaunts-bangsamoro-halal-gastronomy-in-bacolod-food-expo/',
				sourceLabel: 'Halal gastronomy',
			},
			{
				label: 'Arts and material culture',
				value: 'Living craft',
				title: 'Textiles, weaving, dress, craft, music, and community practice',
				description:
					'BCPCH and MTIT both frame culture as living work: traditional arts, crafts, music, dance, festivals, food, and heritage practices remain part of daily public life.',
				href: 'https://mtit.bangsamoro.gov.ph/kb/is-the-ministry-involved-in-promoting-tourism-in-barmm/',
				sourceLabel: 'MTIT tourism',
			},
		],
		references: [
			{
				label: 'Kutawato Go landmarks',
				href: 'https://bangsamoro.gov.ph/lifestyle/kutawato-go-a-virtual-tour-experience-in-cotabato-city/',
			},
			{
				label: 'Tawi-Tawi tourism spots',
				href: 'https://bangsamoro.gov.ph/news/latest-news/mtit-explores-tawi-tawis-tourism-spots/',
			},
			{
				label: 'Bangsamoro halal gastronomy',
				href: 'https://bangsamoro.gov.ph/news/latest-news/mtit-flaunts-bangsamoro-halal-gastronomy-in-bacolod-food-expo/',
			},
			{
				label: 'MTIT tourism role',
				href: 'https://mtit.bangsamoro.gov.ph/kb/is-the-ministry-involved-in-promoting-tourism-in-barmm/',
			},
		],
	},
	{
		slug: 'local-government',
		label: 'Local Government',
		navTitle: 'Local Government',
		title: 'Who runs your province, town, and barangay',
		description:
			'The levels of local government inside BARMM, what is elected at each level, and where to look up the officials.',
		sections: [
			'BARMM is an autonomous regional government sitting over provinces, cities, municipalities, and barangays that keep their own elected officials. The Bangsamoro Parliament does not replace a governor, a mayor, or a barangay captain — it is a different office on a different ballot, and confusing the two is the single most common mistake readers arrive with.',
			'The Bangsamoro Local Governance Code, enacted in 2023, sets out how local units inside the region are governed. The national Local Government Code of 1991 still defines the offices themselves: the governor and provincial board, the mayor and the council, the punong barangay and the sangguniang barangay.',
			'The Ministry of the Interior and Local Government is the regional ministry that supervises these units. It is the first place to ask about any province, city, municipality, or barangay inside BARMM.',
			'The BetterBARMM Directory lists every unit and its elected officials, down to the barangay. This chapter gives the structure and points at the Directory and the offices that hold the record.',
		],
		references: [
			{
				label: 'Bangsamoro Official Gazette',
				href: 'https://officialgazette.bangsamoro.gov.ph/',
			},
			{
				label: 'Ministry of the Interior and Local Government',
				href: 'https://milg.bangsamoro.gov.ph/',
			},
			{
				label: 'Local Government Code of 1991 (RA 7160)',
				href: 'https://www.officialgazette.gov.ph/1991/10/10/republic-act-no-7160/',
			},
			{
				label: 'PSA — BARMM population, 2024 census',
				href: 'https://psa.gov.ph/content/highlights-bangsamoro-autonomous-region-muslim-mindanao-barmm-population-2024-census',
			},
			{
				label: 'PSA — Philippine Standard Geographic Code',
				href: 'https://psa.gov.ph/classification/psgc',
			},
		],
	},
]

/**
 * The offices of the Bangsamoro Government, by the initials they go by.
 *
 * MILG, MBHTE, BCPCH — this is what the offices are actually called in the
 * region, on their own letterheads and in every news item about them, and the
 * abbreviations are what fit a running band. The full names are two lines each
 * at that size, which turns a texture into a queue.
 *
 * Derived from the Government chapter's own cards rather than typed out again,
 * so the band and the directory on that chapter cannot disagree about what
 * exists. The filter is the abbreviation itself: every office carries one, and
 * the four cards on that chapter that are places or food traditions do not.
 */
export const bangsamoroOffices: string[] = (
	discoverBarmmTopics.find((topic) => topic.slug === 'governance')?.detailCards ?? []
)
	.map((card) => card.value)
	.filter((value): value is string => value != null && /^[A-Z]{2,6}$/.test(value))
