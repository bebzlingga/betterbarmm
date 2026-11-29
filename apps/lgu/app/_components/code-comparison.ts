/* The Bangsamoro Local Governance Code (BAA 49) against the Local Government Code of 1991 (RA 7160), one question a
   row. Read by /codes-compared, side by side, and by the last section of /governance-code. `national: null` is a
   row RA 7160 has nothing on: what only the Bangsamoro code has. Where this and the Acts differ, the Acts are right. */

/** `analysis`: what the difference means, and how it sits with national law and policy. */
export type CodeRow = { subject: string; national: string | null; bangsamoro: string; basis?: string; analysis?: string }

/** Both codes answer the question, differently. */
export const DIFFERENT: CodeRow[] = [
	{
		subject: 'Who supervises the unit',
		national: 'The President supervises local government units through the DILG. A complaint against a governor or a highly urbanised city mayor goes to the Office of the President, and the President or the DILG Secretary approves their leave.',
		bangsamoro: 'The Chief Minister supervises provinces and independent cities directly, and component cities and municipalities through the province. A complaint against a provincial or highly urbanised city official is filed with the Office of the Chief Minister, and a governor’s leave is approved there, not in Manila.',
		basis: 'Code ss. 29, 55, 71 · IRR arts. 190, 261',
		analysis: 'Not a break from the national chain but a link in it. The Constitution gives the President general supervision over autonomous regions (Art. X, Sec. 16), and the Organic Law has the region regulate its own local governments. Manila supervises the region; the region supervises its local governments.',
	},
	{
		subject: 'How powers are handed down',
		national: 'In one stroke: the basic services listed in Sec. 17 passed to local governments within six months of the Code taking effect in 1992.',
		bangsamoro: 'Gradually, from the region down, framed as powers and functions rather than services. Ministries hand them over within five years, after each unit’s financial viability and technical capacity is assessed. Basilan, Marawi and Cotabato City keep the full devolution they already have.',
		basis: 'Code ss. 2, 17–19, 592',
		analysis: 'This is where national policy has since gone too. The Mandanas-Garcia ruling widened local shares of national taxes from 2022, and EO 138 (2021) had agencies devolve by transition plan and capacity assessment, not overnight. The Bangsamoro code builds that pace in from the start.',
	},
	{
		subject: 'What a barangay captain is paid',
		national: 'An honorarium of not less than ₱1,000 a month for the punong barangay and ₱600 for a council member, figures set in 1991 and never raised.',
		bangsamoro: 'Not less than ₱5,000 a month for the punong barangay, up to the first step of salary grade 14; not less than ₱3,000 for council members, the secretary, the treasurer and the SK chairperson. Tanods, purok leaders, child development teachers and barangay health workers get at least ₱1,000. Where a barangay cannot afford it, the region subsidises the difference through MILG.',
		basis: 'Code s. 424 · IRR art. 45',
		analysis: 'Bills in Congress to put barangay officials on proper pay have been filed for years without passing. The Bangsamoro code does it regionally, and backs it with a regional subsidy, so a poor barangay is not left to break the law it cannot afford.',
	},
	{
		subject: 'Who fills a vacant council seat',
		national: 'The President appoints to a provincial board or the council of a highly urbanised or independent component city; the governor to a component city or municipal council.',
		bangsamoro: 'The Chief Minister appoints to a sangguniang panlalawigan or the council of a highly urbanised or independent component city. Below that the chain is the same.',
		basis: 'Code s. 50 · IRR art. 193',
		analysis: 'The same rule as RA 7160 with the Chief Minister in the President’s place, as the Organic Law’s autonomy over local governments implies.',
	},
	{
		subject: 'Seats for indigenous peoples and settlers',
		national: 'Three sectoral seats on each council: women, workers, and one from the urban poor, indigenous communities or persons with disabilities.',
		bangsamoro: 'The same three, but where indigenous peoples are at least 5% of the population and no more than half the elected officials, or hold a recognised native title, the third sectoral seat must go to them. Settler communities get a seat of their own on the same thresholds.',
		analysis: 'IPRA (RA 8371, Sec. 16) already requires indigenous representation in local councils, and national guidelines set out how. The Bangsamoro code writes it into the local code with clear thresholds. A seat for settler communities has no national counterpart; it answers the region’s own mix of peoples.',
	},
	{
		subject: 'Late taxes',
		national: 'A surcharge of up to 25% and interest of 2% a month on unpaid taxes, for up to 36 months.',
		bangsamoro: 'The same surcharge and interest by default, but a sanggunian may adopt Shari’ah-compliant rules for unpaid or late taxes, fees and charges in their place, to avoid riba.',
		basis: 'Code s. 153 · IRR arts. 426, 463, 553',
		analysis: 'National law already makes room for riba-free finance: the Islamic Banking Act (RA 11439, 2019) lets banks operate on Shari’ah principles. The code carries the same idea to local taxes, and it is optional for each sanggunian.',
	},
	{
		subject: 'Tax amounts',
		national: 'Professional tax up to ₱300; the annual fixed tax on a delivery truck or van up to ₱500; a community tax base of ₱5 for a person and ₱500 for a corporation.',
		bangsamoro: 'Professional tax ₱1,300; delivery trucks and vans ₱2,200 to ₱6,600; a community tax base of ₱20 for a person and ₱1,000 for a corporation.',
		basis: 'IRR arts. 435, 437, 452, 453',
		analysis: 'RA 7160 lets a unit raise its rates by no more than 10% once every five years (Sec. 191), so 1991 ceilings still bind most of the country while prices have risen several times over. The Bangsamoro code resets these at once. It also stops them going stale again: the professional tax and the delivery-truck tax may rise with the consumer price index every three years (IRR arts. 435, 437), where other rates keep RA 7160’s 10%-in-five-years rule (IRR art. 488). The graduated tax on businesses keeps RA 7160’s brackets unchanged (IRR art. 439).',
	},
	{
		subject: 'Who reviews a local budget',
		national: 'The Department of Budget and Management reviews the budgets of provinces and highly urbanised and independent component cities; the provincial board reviews those of component cities and municipalities.',
		bangsamoro: 'The Ministry of Finance, and Budget and Management reviews them instead of DBM, copying MILG, and has 90 days; silence means the budget stands. The provincial board still reviews component cities and municipalities.',
		basis: 'IRR arts. 621, 622',
		analysis: 'The region’s finance ministry takes DBM’s seat, which is the fiscal autonomy the Organic Law gives the region. The rules a budget is checked against, the caps on personnel and debt and the 20% development fund, are the national ones, so a budget that passes in Cotabato would pass in Davao.',
	},
	{
		subject: 'Local tax on banks',
		national: 'Banks and other financial institutions pay a local business tax of up to 0.5% of gross receipts.',
		bangsamoro: 'The same, except that duly registered Islamic banks are left out.',
		basis: 'IRR art. 439',
		analysis: 'The Islamic Banking Act (RA 11439, 2019) set out to let Islamic banks operate on equal terms with conventional ones. The Bangsamoro rules go a step further for local tax and leave them out, an incentive for Islamic finance in the one region built around it.',
	},
	{
		subject: 'Real property tax exemptions',
		national: 'Government property, and churches, mosques, cemeteries and land used for religious, charitable or educational purposes, among others.',
		bangsamoro: 'Those, with orphanages, madaris and Tahfidz Al-Qur’an institutions named, plus certified ancestral domains, land the Chief Minister or the sanggunian declares inaccessible because of force majeure, civil disturbance or armed conflict (a year at a time), and property displaced persons left behind.',
		basis: 'IRR arts. 531, 532',
		analysis: 'The ancestral domain exemption is IPRA’s own (RA 8371, Sec. 60), down to its carve-out for land used for large-scale commerce or titled privately; the Bangsamoro rules write it into the local code, where a treasurer will see it. The conflict and displacement exemptions answer the region’s own history: no one is taxed on land they cannot reach or were forced to leave.',
	},
	{
		subject: 'Natural resources',
		national: '40% of what the national government collects from the use of national wealth goes to the local governments where it is.',
		bangsamoro: '70% of the Bangsamoro Government’s share goes to local governments: half shared by every unit, half to the province, city or municipality and barangay where the resource is.',
		analysis: 'Under the Organic Law the region keeps a larger share of national wealth than local governments get elsewhere. The code’s job is to pass most of it down, and it does: 70% to local governments, with the place where the resource is favoured.',
	},
	{
		subject: 'Making ordinances public',
		national: 'Posted in conspicuous places; the gist of an ordinance with a penalty is also published in a newspaper.',
		bangsamoro: 'Also posted on the unit’s website or official social media where practicable, and every ordinance filed is listed in MILG’s public, online Bangsamoro Register of Ordinances. Local budgets are to be made known under the Bangsamoro Government’s own full disclosure policy.',
		basis: 'IRR arts. 168–170, 601',
		analysis: 'In step with the national push for open government: Executive Order 2 (2016) on freedom of information and DILG’s Full Disclosure Policy for local finances. No national register of ordinances exists; the Bangsamoro one is the first for a whole region.',
	},
	{
		subject: 'What a violation costs',
		national: 'An official with a prohibited business interest faces six months and a day to six years in prison, or a fine of ₱3,000 to ₱10,000. A tax ordinance may carry a fine of ₱1,000 to ₱5,000 and up to six months in prison. Figures set in 1991.',
		bangsamoro: 'The same prison terms, with fines of ₱40,000 to ₱1,200,000 for both. A barangay tax ordinance may fine ₱1,000 to ₱10,000.',
		basis: 'Code ss. 574, 576 · IRR art. 671',
		analysis: 'RA 10951 (2017) brought the Revised Penal Code’s fines up to present-day values. RA 7160’s own fines were never raised, so a fine of a few thousand pesos no longer deters; the Bangsamoro code sets its fines at today’s scale.',
	},
	{
		subject: 'Reviewing the code',
		national: 'Congress reviews it every five years.',
		bangsamoro: 'Reviewed ten years after enactment and at least every three years after, and amended only on the results of that review.',
		analysis: 'RA 7160 has been amended piece by piece, never reviewed as a whole as its own rule asks. Tying amendment to a scheduled review is meant to keep the Bangsamoro code from the same drift.',
	},
]

/** What only the Bangsamoro code has. */
export const ONLY_BANGSAMORO: CodeRow[] = [
	{
		subject: 'Political dynasties',
		national: null,
		bangsamoro: 'A candidate related within the second civil degree to an incumbent official of the same unit running for office is disqualified. It does not bite until the May 2028 elections.',
		basis: 'Code ss. 45(g), 595 · IRR arts. 183, 690',
		analysis: 'The Constitution bans political dynasties “as may be defined by law” (Art. II, Sec. 26), and Congress has never defined them except for the SK (RA 10742, 2016). The Bangsamoro code is the first to carry the ban to local elective office.',
	},
	{
		subject: 'Training as a condition of office',
		national: null,
		bangsamoro: 'Eight hours of onboarding on taking office and 32 hours of continuing training within two years. Deliberately skipping it is a ground for discipline and disqualifies the official from the next election. Also from May 2028.',
		basis: 'Code ss. 43, 595 · IRR arts. 173, 690',
		analysis: 'Nationally only SK officials must train before they serve (RA 10742). For everyone else the Local Government Academy’s onboarding for newly elected officials is voluntary. The code makes it binding for every elected official.',
	},
	{
		subject: 'Tribal municipalities',
		national: null,
		bangsamoro: 'The Parliament may create a municipality for non-Moro indigenous peoples who are a minority in their province, with at least 20,000 people, funded by the region until it qualifies for the NTA. Tribal barangays may be created by the Parliament or the provincial board.',
		analysis: 'In line with IPRA’s right to self-governance and the Organic Law’s protection of non-Moro indigenous peoples. RA 7160 lets Congress create barangays in indigenous communities; the Bangsamoro code goes up to the municipality.',
	},
	{
		subject: 'Checking every barangay',
		national: null,
		bangsamoro: 'MILG revalidates every barangay, starting with those created under the ARMM code below RA 7160’s standards. Those that meet them get the NTA; those that do not are merged with another.',
		analysis: 'Brings the region’s barangays up to the national standard. The ARMM code let barangays be created below RA 7160’s requisites, and the national tax allotment follows the national standard.',
	},
	{
		subject: 'Settling rido',
		national: null,
		bangsamoro: 'Peace and order councils may form ad hoc bodies of traditional and religious leaders, women and others to settle disputes and clan feuds. Settling rido is written into what a municipality does, with alternative dispute resolution under the Ministry of Public Order and Safety’s guidelines and rehabilitation of the communities a feud has hit.',
		basis: 'IRR art. 118',
		analysis: 'Works alongside the katarungang pambarangay, which national law already has, for clan feuds that run past one barangay and past what a lupon can settle.',
	},
	{
		subject: 'Women on local bodies',
		national: null,
		bangsamoro: 'Development councils and disaster risk reduction councils should be at least 40% women, as far as practicable.',
		basis: 'IRR arts. 273, 294',
		analysis: 'National law already asks this of development councils: the Magna Carta of Women (RA 9710) wants 40% women in their membership. RA 7160 itself says nothing. The Bangsamoro rules put the target in the local code and carry it to disaster councils too, where women are often among the hardest hit.',
	},
	{
		subject: 'Madaris on the school board',
		national: null,
		bangsamoro: 'The Madaris division superintendent sits on provincial and city school boards, and madaris education is represented on every local school board.',
		basis: 'IRR art. 268',
		analysis: 'Under RA 7160 the school board deals with public schools alone. The Bangsamoro Education Code (BAA 18) makes madaris part of the region’s education system, and this gives them a voice where the Special Education Fund is spent.',
	},
	{
		subject: 'Halal',
		national: null,
		bangsamoro: 'Municipalities support the region’s halal industry programs and help train and accredit local halal certifiers and halal-certified businesses.',
		basis: 'IRR art. 118',
		analysis: 'Fits the national Halal Export Development and Promotion Act (RA 10817, 2016), which makes halal a national industry push. Here the municipality does the groundwork: the certifiers and businesses an export market needs.',
	},
	{
		subject: 'Displaced people',
		national: null,
		bangsamoro: 'A council for internally displaced persons, alongside those for children, youth, women, the elderly and persons with disabilities.',
		analysis: 'There is no national law on internally displaced persons; a bill on their rights passed Congress in 2013 and was vetoed. The region, where displacement from conflict and disaster is common, sets up a council of its own.',
	},
	{
		subject: 'Spending close to home',
		national: null,
		bangsamoro: 'Meetings and conferences a local government pays for are held in its own territory or the nearest place in BARMM, and outside the region only with MILG approval.',
		analysis: 'National rules limit what local governments spend on travel and conferences but not where. This one keeps the money in the region’s economy.',
	},
	{
		subject: 'The Special Geographic Area',
		national: null,
		bangsamoro: 'The 63 barangays that voted to join in 2019 are provided for directly. Until a province is constituted for them, their eight municipalities may levy the real property tax and the professional tax, which ordinarily belong to a province.',
		basis: 'Code ss. 600, 601 · IRR arts. 691–693',
		analysis: 'The 2019 plebiscite under the Organic Law brought the area in without a province. Until a law constitutes one, the code fills the gap so the area’s municipalities are not left without the taxes a province would collect.',
	},
]

/** What did not change. */
export const SAME = [
	'A three-year term and a three-term limit for provincial, city and municipal officials. Barangay and SK terms follow whatever national law sets for the rest of the country (IRR art. 186).',
	'The amusement tax: up to 10% of admission receipts, shared equally with the municipality (RA 7160 as amended by RA 9640; IRR art. 436).',
	'Where no law or jurisprudence applies, local custom and tradition may be resorted to (RA 7160 Sec. 5(e); IRR art. 8).',
	'The levels themselves: province, city or municipality, barangay.',
	'Doubt about a power is resolved in favour of the unit, and a tax ordinance against the unit that wrote it.',
	'Automatic succession: the vice takes over, then the highest-ranking council member.',
	'Recall on loss of confidence, on the same thresholds and once per term.',
	'The katarungang pambarangay, its lupon of 10 to 20, and the certificate to file action.',
	'Civil service coverage for appointive staff, and the Commission on Audit over the money.',
	'Creating a province is still for Congress, under RA 7160’s requirements (IRR art. 141); a municipality still needs ₱2.5 million in income, 25,000 people and 50 square kilometres (IRR art. 109).',
	'The same budget rules: personnel spending capped at 45% or 55% of regular income, debt service at 20%, and at least 20% of the national tax allotment to development (IRR arts. 619, 620).',
	'The sangguniang kabataan follows the national SK Reform Act (RA 10742, as amended by RA 11768).',
	'Disaster councils keep the composition and functions RA 10121 gives them.',
	'At least 80% of a unit’s share from geothermal, hydrothermal and other energy sources goes to lowering electricity costs where the source is.',
]
