import fs from 'node:fs'
import path from 'node:path'

/* ============================================================
   The news as a newspaper (user decision, 7 December 2026: "like a
   newspaper, where categorized", "Bangsamoro first, then national").

   The Bangsamoro's stories are datasets/news/weeks/<Monday>.json, kept for
   good; the national pages are datasets/news/national.json, a rolling week of
   what the outlets' own feeds carried that is not about the region, by the
   section of the feed. Both are grouped into stories here (one story, every
   outlet that ran it) and the region's are put on a desk by the words of
   their headline and teaser: rules, not a model.
   ============================================================ */

type Item = { url: string; title: string; source: string; published_at: string | null; summary: string; image?: string | null; section?: string }

export type Story = {
	key: string
	title: string
	summary: string
	url: string
	source: string
	/** The outlet's own picture for the story, or null. */
	image: string | null
	/** ISO time of the report whose headline the story shows. */
	at: string
	/** Manila day and time of it, formatted here so the server and the browser agree. */
	day: string
	time: string | null
	/** "7:14 PM" on the newest story's day, else "Sat 5 Dec". */
	when: string
	also: { source: string; url: string }[]
	/** The Bangsamoro desk, or the national section. */
	desk: string
}

export type Paper = { generatedAt: string; bangsamoro: Story[]; national: Story[] }

/** The Bangsamoro's desks, in the order the paper prints them. */
export const DESKS = ['Government', 'Peace & order', 'Economy', 'Health & education', 'Disasters', 'Communities'] as const
/** The national pages, as the fetch files them (packages/db/src/news.ts, SECTIONS). */
export const SECTIONS = ['Nation', 'Business', 'World', 'Sports', 'Regions'] as const

/* A desk by the words of the headline and teaser, tried in this order: a fire is Disasters even when the police
   respond, a shooting Peace & order even when a ministry gives aid after it. What none claims is Communities. */
const RULES: [string, RegExp][] = [
	// Sport first: a cup in Marawi is not a security story because the police kept order at it.
	['Communities', /\b(pickleball|basketball|volleyball|football|boxing|athletes?|tournament|sports? (meet|fest)|palaro|BIMP-EAGA Games|medals?)\b/i],
	['Disasters', /\b((?<!open(?:ed|s)? )fires?|blaze|razed|gutted|floods?|flooding|flash flood|landslides?|drown\w*|capsiz\w*|sank|sea rescue|rescued at sea|typhoons?|storms?|tropical depression|earthquakes?|quakes?|tsunami|evacuat\w*|disasters?|DRRM\w*|READI|weather|rains?|lightning|sunog|nasunog|baha|lumubog|nalunod)\b/i],
	['Peace & order', /\b(MILF|MNLF|BIAF|decommission\w*|normali[sz]ation|ceasefire|combatants?|peace process|army|soldiers?|troops?|military|marines?|infantry|police|PNP|PRO-?BAR|cops?|shoot\w*|shot|gun\w*|firearms?|ambush\w*|clash\w*|rido|feud|killed|slain|murder\w*|arrest\w*|nabbed|drugs?|shabu|marijuana|grenade|bomb\w*|explosi\w*|terror\w*|Dawlah|Abu Sayyaf|security|encounter|bakbakan|binaril|pamamaril|patay|nasawi|pulis|militar|sundalo|pagsabog|granada|tensyon|tension|suspects?|crime|jail|PDLs?|navy|smuggl\w*)\b/i],
	['Government', /\b(Parliament|parliamentary|BTA|MPs?|bills?|Autonomy Act|Cabinet|Chief Minister|Macacua|elections?|polls?|COMELEC|governors?|mayors?|vice mayor|appoint\w*|oath|sworn|Organic Law|BOL|budget|appropriations?|GAA|audit|COA|ordinances?|resolution|Senate|Congress|Malaca[ñn]ang|Marcos|Ombudsman|SALN|governance|bureaucracy)\b/i],
	// Building is the economy's, even when it is a school's road.
	['Economy', /\b(roads?|bridges?|infrastructure|ports?|airports?|kalsada|tulay|kuryente|power (crisis|supply|outage)|electric cooperative)\b/i],
	['Health & education', /\b(health|hospitals?|medical|medicine|doctors?|nurses?|patients?|vaccin\w*|disease|dengue|measles|polio|nutrition|malnutrition|feeding|PhilHealth|AMBaG|TABANG|schools?|learners?|students?|teachers?|education|MBHTE|TESD|scholar\w*|universit\w*|MSU|college|classrooms?|literacy|madaris|madrasah)\b/i],
	['Economy', /\b(econom\w*|invest\w*|business\w*|trade|MSMEs?|livelihood|farmers?|farm\w*|agri\w*|fisher\w*|fish|rice|corn|coconut|banana|seaweed|power|electric\w*|Lasureco|Maguindanao Electric|energy|solar|roads?|bridges?|infrastructure|ports?|airports?|tourism|tourists?|halal|bank\w*|loans?|jobs?|employment|workers?|labor|MOLE|MTIT|MAFAR|capital|startup|enterprises?|market|prices?|inflation|revenue|tax\w*|P\d[\d.,]*\s*-?\s*(M|B|million|billion)|₱)/i],
]
/* A national story about sport is Sports whatever feed it came in: Malaya's and The Chronicle's feeds carry their
   whole paper, and their tennis would otherwise be Business. */
const SPORT = /\b(NCAA|UAAP|PBA|NBA|FIBA|PVL|MPBL|SEA Games|Olympics?|Asian Games|LA Games|Palarong|basketball|volleyball|football|baseball|tennis|boxing|boxer|golf|chess|pickleball|athletes?|tournament|semifinals?|finals|playoffs?|exhibition match|MVP|Gilas|Alas Pilipinas|coach|Eala|Pacquiao|Obiena)\b/i
export const sectionOf = (i: { title: string; section?: string }) => (SPORT.test(i.title) ? 'Sports' : (i.section ?? 'Nation'))

export function desk(text: string) {
	for (const [name, re] of RULES) if (re.test(text)) return name
	return 'Communities'
}

const day = (iso: string) => new Date(iso).toLocaleDateString('en-PH', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Manila' })
const time = (iso: string) => new Date(iso).toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Manila' })
const shortDay = (iso: string) => new Date(iso).toLocaleDateString('en-PH', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Manila' })
const manilaDate = (iso: string) => new Date(Date.parse(iso) + 8 * 3600_000).toISOString().slice(0, 10)

/* One story, many outlets. Two headlines are the same story when, within two days of each other, they share at
   least three words and a quarter of their words, leaving out places and filler: every story here is about
   Maguindanao or Marawi, so a shared place says nothing, and since October nearly every one names the Chief Minister,
   so his title says nothing either: left in, it chained his election, the search for a cabinet and the cabinet itself into
   one story. Tried on a week of headlines, this joined 13 stories
   and no two different ones; lower, it began joining a killing with the alert that followed it. */
const FILLER = new Set(
	('the of in on at to for and with from by as is are was were be after over into its his her their new says said amid will not than ' +
		'this that about out barmm bangsamoro philippines region regional gov govt government del norte sur city maguindanao cotabato ' +
		'lanao marawi basilan tawi sulu mindanao province town chief minister ministers cm').split(' '),
)
const NUMBER: Record<string, string> = { one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10' }
function words(title: string) {
	const out = new Set<string>()
	for (let w of title.toLowerCase().replace(/-/g, '').match(/[a-z0-9]+/g) ?? []) {
		w = NUMBER[w] ?? w
		if (FILLER.has(w) || (w.length < 3 && !/^\d+$/.test(w))) continue
		out.add(w.length > 5 ? w.replace(/(ings?|ed|ers?|es|s)$/, '') : w)
	}
	return out
}
function group(items: Item[], deskOf: (lead: Item) => string, newestDay: string): Story[] {
	const ws = items.map((i) => words(i.title))
	const at = items.map((i) => (i.published_at ? Date.parse(i.published_at) : null))
	const parent = items.map((_, i) => i)
	const root = (i: number): number => (parent[i] === i ? i : (parent[i] = root(parent[i]!)))
	for (let a = 0; a < items.length; a++)
		for (let b = a + 1; b < items.length; b++) {
			if (at[a] && at[b] && Math.abs(at[a]! - at[b]!) > 2 * 86_400_000) continue
			const shared = [...ws[a]!].filter((w) => ws[b]!.has(w)).length
			if (shared >= 3 && shared / new Set([...ws[a]!, ...ws[b]!]).size >= 0.25) parent[root(a)] = root(b)
		}
	const groups = new Map<number, Item[]>()
	items.forEach((item, i) => groups.set(root(i), [...(groups.get(root(i)) ?? []), item]))
	return [...groups.values()]
		.map((g) => {
			// The headline is the one an outlet's own feed carries with its teaser; else the earliest report.
			const byTime = [...g].sort((x, y) => (x.published_at ?? '').localeCompare(y.published_at ?? ''))
			const lead = byTime.find((i) => i.summary) ?? byTime[0]!
			// The day and the time are the lead report's, so a story says when it broke.
			const when = lead.published_at ?? ''
			const seen = new Set([lead.source])
			return {
				key: lead.url,
				title: lead.title,
				image: lead.image ?? byTime.find((i) => i.image)?.image ?? null,
				summary: lead.summary,
				url: lead.url,
				source: lead.source,
				at: when,
				day: when ? day(when) : 'Undated',
				time: when ? time(when) : null,
				when: !when ? '' : manilaDate(when) === newestDay ? time(when) : shortDay(when),
				// One link per other outlet: an outlet with two takes on the story is still one more source.
				also: byTime.filter((i) => i !== lead && !seen.has(i.source) && seen.add(i.source)).map((i) => ({ source: i.source, url: i.url })),
				desk: deskOf(lead),
			}
		})
		.sort((x, y) => y.at.localeCompare(x.at))
}

const NEWS = path.join(process.cwd(), '../../datasets/news')
const read = <T>(file: string): T => JSON.parse(fs.readFileSync(path.join(NEWS, file), 'utf8')) as T

/* The Bangsamoro's news is kept a week to a file and none of it is deleted (user decision); the paper shows the
   7 days up to the newest story. Read from the two newest files, since 7 days back from a Monday reaches into the
   week before. The national pages show their 2 newest days, up to 40 stories a section: enough for a front page and
   a section's page without sending the browser the whole week. */
export function paper(): Paper {
	const index = read<{ weeks: string[]; generatedAt: string }>('index.json')
	const items = index.weeks.slice(0, 2).flatMap((w) => read<{ items: Item[] }>(`weeks/${w}.json`).items)
	const newest = Math.max(...items.map((i) => (i.published_at ? Date.parse(i.published_at) : 0)))
	const week = items.filter((i) => i.published_at && Date.parse(i.published_at) > newest - 7 * 86_400_000)
	const newestDay = manilaDate(new Date(newest).toISOString())
	const bangsamoro = group(week, (lead) => desk(`${lead.title} ${lead.summary}`), newestDay)

	let national: Story[] = []
	if (fs.existsSync(path.join(NEWS, 'national.json'))) {
		const all = read<{ items: Item[] }>('national.json').items
		const top = Math.max(...all.map((i) => Date.parse(i.published_at!)))
		const recent = all.filter((i) => Date.parse(i.published_at!) > top - 2 * 86_400_000)
		national = SECTIONS.flatMap((s) => group(recent.filter((i) => sectionOf(i) === s), () => s, manilaDate(new Date(top).toISOString())).slice(0, 40))
	}
	return { generatedAt: index.generatedAt, bangsamoro, national }
}

// `bun apps/www/app/_lib/news.ts` from apps/www: the desks on headlines they must file right.
if ((import.meta as { main?: boolean }).main) {
	const cases: [string, string][] = [
		['3 dead as fire razes houses in Marawi', 'Disasters'],
		['Soldier shot dead in Datu Piang', 'Peace & order'],
		['Parliament passes the 2027 budget', 'Government'],
		['MBHTE opens 40 new classrooms in Basilan', 'Health & education'],
		['MAFAR hands rice seeds to 200 Maguindanao farmers', 'Economy'],
		['Bangsamoro youth celebrate Shariah Day with a cultural show', 'Communities'],
		['BASELCO lineman killed after gunmen opened fire in Lamitan', 'Peace & order'],
		['Marawi city wins over pickleball star, police secure the cup', 'Communities'],
		['Quirino Bridge ready before the next school year', 'Economy'],
		['PINAGHAHANAP ng mga pulis ang nasa likod ng pagsabog', 'Peace & order'],
	]
	for (const [t, want] of cases) if (desk(t) !== want) throw new Error(`${t}: ${desk(t)}, not ${want}`)
	if (sectionOf({ title: 'Eala, Tjen tangle in star-studded exhibition match', section: 'Business' }) !== 'Sports') throw new Error('Eala in Business')
	if (sectionOf({ title: 'Senate approves P7.2-trillion 2027 budget', section: 'Business' }) !== 'Business') throw new Error('the budget in Sports')
	const p = paper()
	const count = (s: Story[]) => Object.entries(Object.groupBy(s, (x) => x.desk)).map(([k, v]) => `${k} ${v!.length}`).join(', ')
	console.log('ok: the desks.', p.bangsamoro.length, 'Bangsamoro stories:', count(p.bangsamoro))
	console.log(p.national.length, 'national:', count(p.national))
	for (const d of DESKS) console.log(`\n${d}:\n  ` + p.bangsamoro.filter((s) => s.desk === d).slice(0, 7).map((s) => s.title.slice(0, 100)).join('\n  '))
}
