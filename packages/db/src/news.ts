/* ============================================================
   Latest news about the Bangsamoro

   Read from outlets' own RSS feeds: the headline, the outlet, the date,
   the link back and the outlet's own teaser. Nothing past what a feed
   publishes to be shared. The government's feeds are about the region
   by definition; a national outlet's item is kept only when its
   headline or teaser names the region.

   The news scripts (`bun news:update`) read them into the news files, five
   times a day from GitHub Actions (fetch-news.yml), or when an editor presses
   Run now in the admin. Nothing here asks a model: what is kept, and what is
   struck, is decided by the rules below.
   ============================================================ */

/** An item as a feed gives it; `image` is the feed's own picture for the story, where it carries one. */
export type FetchedItem = {
	url: string
	title: string
	source: string
	published_at: string | null
	summary: string
	/** Which feed it came from. */
	feed: string
	image?: string | null
	/** Why the rules strike it, where they do (`offTopic`). */
	reason?: string
	/** A story not about the region, from an outlet's own feed: the national paper's section it goes to. */
	section?: Section
}

/** The national pages of the news, after the Bangsamoro's own (user decision, 7 December 2026: "Bangsamoro first, then national"). */
export const SECTIONS = ['Nation', 'Business', 'World', 'Sports', 'Regions'] as const
export type Section = (typeof SECTIONS)[number]

/** `section`: an outlet's own feed, whose stories that are not about the region go to that section of the national pages. */
type Feed = { name: string; url: string; source?: string; regional?: boolean; section?: Section }

const google = (query: string, edition: 'PH' | 'US' = 'PH') =>
	`https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-${edition}&gl=${edition}&ceid=${edition}:en`

const bing = (query: string): Feed => ({
	name: 'Bing News',
	url: `https://www.bing.com/news/search?q=${encodeURIComponent(query)}&format=rss&setmkt=en-PH&qft=interval%3d%228%22`,
})

const ABOUT = '(BARMM OR Bangsamoro OR Cotabato OR Maguindanao OR Marawi OR Basilan OR Tawi-Tawi)'

export const NEWS_FEEDS: Feed[] = [
	// The region's own offices: everything they post is about the region.
	{ name: 'Bangsamoro Government', url: 'https://bangsamoro.gov.ph/feed/', source: 'Bangsamoro Government', regional: true },
	{ name: 'Bangsamoro Parliament', url: 'https://parliament.bangsamoro.gov.ph/feed/', source: 'Bangsamoro Parliament', regional: true },
	// Philippine outlets with feeds of their own. Each feeds the Bangsamoro's pages with what is about the region and
	// its national section with the rest.
	{ name: 'Rappler', url: 'https://www.rappler.com/feed/', source: 'Rappler', section: 'Nation' },
	{ name: 'Rappler Business', url: 'https://www.rappler.com/business/feed/', source: 'Rappler', section: 'Business' },
	{ name: 'Rappler World', url: 'https://www.rappler.com/world/feed/', source: 'Rappler', section: 'World' },
	{ name: 'Rappler Sports', url: 'https://www.rappler.com/sports/feed/', source: 'Rappler', section: 'Sports' },
	{ name: 'Inquirer', url: 'https://newsinfo.inquirer.net/feed', source: 'Inquirer', section: 'Nation' },
	{ name: 'Inquirer Regions', url: 'https://newsinfo.inquirer.net/category/inquirer-headlines/regions/feed', source: 'Inquirer', section: 'Regions' },
	{ name: 'Inquirer Business', url: 'https://business.inquirer.net/feed', source: 'Inquirer', section: 'Business' },
	{ name: 'Inquirer Global Nation', url: 'https://globalnation.inquirer.net/feed', source: 'Inquirer', section: 'World' },
	{ name: 'Inquirer Sports', url: 'https://sports.inquirer.net/feed', source: 'Inquirer', section: 'Sports' },
	{ name: 'Cebu Daily News', url: 'https://cebudailynews.inquirer.net/feed', source: 'Cebu Daily News', section: 'Regions' },
	{ name: 'Philstar', url: 'https://www.philstar.com/rss/nation', source: 'Philstar', section: 'Nation' },
	{ name: 'Philstar Headlines', url: 'https://www.philstar.com/rss/headlines', source: 'Philstar', section: 'Nation' },
	{ name: 'Philstar Business', url: 'https://www.philstar.com/rss/business', source: 'Philstar', section: 'Business' },
	{ name: 'Philstar World', url: 'https://www.philstar.com/rss/world', source: 'Philstar', section: 'World' },
	{ name: 'Philstar Sports', url: 'https://www.philstar.com/rss/sports', source: 'Philstar', section: 'Sports' },
	{ name: 'GMA Nation', url: 'https://data.gmanetwork.com/gno/rss/news/nation/feed.xml', source: 'GMA News', section: 'Nation' },
	{ name: 'GMA Regions', url: 'https://data.gmanetwork.com/gno/rss/news/regions/feed.xml', source: 'GMA News', section: 'Regions' },
	{ name: 'GMA Money', url: 'https://data.gmanetwork.com/gno/rss/money/feed.xml', source: 'GMA News', section: 'Business' },
	{ name: 'GMA World', url: 'https://data.gmanetwork.com/gno/rss/news/world/feed.xml', source: 'GMA News', section: 'World' },
	{ name: 'GMA Sports', url: 'https://data.gmanetwork.com/gno/rss/sports/feed.xml', source: 'GMA News', section: 'Sports' },
	{ name: 'Manila Times', url: 'https://www.manilatimes.net/news/regions/feed', source: 'The Manila Times', section: 'Regions' },
	{ name: 'Manila Times National', url: 'https://www.manilatimes.net/news/national/feed', source: 'The Manila Times', section: 'Nation' },
	{ name: 'Manila Times Business', url: 'https://www.manilatimes.net/business/feed', source: 'The Manila Times', section: 'Business' },
	{ name: 'Manila Times World', url: 'https://www.manilatimes.net/world/feed', source: 'The Manila Times', section: 'World' },
	{ name: 'Manila Times Sports', url: 'https://www.manilatimes.net/sports/feed', source: 'The Manila Times', section: 'Sports' },
	{ name: 'BusinessWorld', url: 'https://www.bworldonline.com/feed/', source: 'BusinessWorld', section: 'Business' },
	{ name: 'Malaya', url: 'https://malaya.com.ph/feed/', source: 'Malaya Business Insight', section: 'Business' },
	// From biasd.news's roster of Philippine outlets (biasd.news/outlet), those whose own feeds answer.
	{ name: 'PTV News', url: 'https://ptvnews.ph/feed/', source: 'PTV News', section: 'Nation' },
	{ name: 'Radyo Pilipinas', url: 'https://radyopilipinas.ph/feed/', source: 'Radyo Pilipinas', section: 'Nation' },
	{ name: 'RMN Networks', url: 'https://rmn.ph/feed/', source: 'RMN Networks', section: 'Nation' },
	{ name: 'PCIJ', url: 'https://pcij.org/feed/', source: 'PCIJ', section: 'Nation' },
	{ name: 'Bulatlat', url: 'https://www.bulatlat.com/feed/', source: 'Bulatlat', section: 'Nation' },
	{ name: 'BusinessWeek Mindanao', url: 'https://www.businessweekmindanao.com/feed/', source: 'BusinessWeek Mindanao', section: 'Business' },
	{ name: 'The Monitor Mindanao Today', url: 'https://themindanaotoday.com/feed/', source: 'The Monitor Mindanao Today', section: 'Regions' },
	{ name: 'Davao Today', url: 'https://davaotoday.com/feed/', source: 'Davao Today', section: 'Regions' },
	{ name: 'Edge Davao', url: 'https://edgedavao.net/feed/', source: 'Edge Davao', section: 'Regions' },
	{ name: 'Mindanao Times', url: 'https://www.mindanaotimes.com.ph/feed/', source: 'Mindanao Times', section: 'Regions' },
	{ name: 'Mindanao Daily News', url: 'https://mindanaodailynews.com/feed/', source: 'Mindanao Daily News', section: 'Regions' },
	{ name: 'Iligan News', url: 'https://iligannews.com/feed/', source: 'Iligan News', section: 'Regions' },
	{ name: 'GenSan News Online', url: 'https://gensantos.com/feed/', source: 'GenSan News Online', section: 'Regions' },
	// Mindanao's own.
	{ name: 'MindaNews', url: 'https://mindanews.com/feed/', source: 'MindaNews', section: 'Regions' },
	{ name: 'NewsLine Philippines', url: 'https://newsline.ph/feed/', source: 'NewsLine Philippines', section: 'Regions' },
	{ name: 'The Mindanao Sentinel', url: 'https://themindanaosentinel.com/feed/', source: 'The Mindanao Sentinel', section: 'Regions' },
	{ name: 'The Chronicle PH', url: 'https://thechronicle.com.ph/feed/', source: 'The Chronicle PH', section: 'Nation' },
	{ name: 'Brigada News', url: 'https://brigadanews.ph/feed/', source: 'Brigada News', section: 'Regions' },
	// Bing's index, past 7 days, 12 stories a search. It gives each outlet's own link and teaser, so it goes before
	// Google's, whose links have to be decoded one by one and whose index carries neither.
	...['BARMM', 'Bangsamoro', '"Cotabato City"', 'Maguindanao', 'Marawi', '"Lanao del Sur"', 'Basilan', 'Tawi-Tawi', 'MILF Bangsamoro'].map(bing),
	// Outlets that turn away feed readers (ABS-CBN, Manila Bulletin, PNA,
	// SunStar, BusinessMirror, Daily Tribune), read through Google News's index of them.
	{
		name: 'Google News (PH outlets)',
		url: google(
			`${ABOUT} (site:news.abs-cbn.com OR site:mb.com.ph OR site:pna.gov.ph OR site:mindanews.com OR site:sunstar.com.ph OR site:businessmirror.com.ph OR site:tribune.net.ph OR site:pia.gov.ph OR site:ptvnews.ph)`,
		),
	},
	{ name: 'Google News', url: google('BARMM OR Bangsamoro') },
	// International coverage.
	{ name: 'Al Jazeera', url: 'https://www.aljazeera.com/xml/rss/all.xml', source: 'Al Jazeera', section: 'World' },
	{ name: 'BBC Asia', url: 'https://feeds.bbci.co.uk/news/world/asia/rss.xml', source: 'BBC News', section: 'World' },
	{ name: 'The Diplomat', url: 'https://thediplomat.com/feed/', source: 'The Diplomat', section: 'World' },
	{ name: 'UCA News', url: 'https://www.ucanews.com/rss/news', source: 'UCA News', section: 'World' },
	{ name: 'Google News (international)', url: google('Bangsamoro OR BARMM OR "Mindanao autonomy"', 'US') },
]

/** Not news outlets: posts and reposts that Google News sometimes lists. */
const NOT_OUTLETS = /^(facebook|youtube|x|twitter|instagram|tiktok|linkedin|pressreader|msn|yahoo|scribd)\b/i

/** Outlet names as readers know them. */
const OUTLET_NAMES: Record<string, string> = {
	'SunStar Publishing Inc.': 'SunStar',
	'Inquirer.net': 'Inquirer',
	'Philstar.com': 'Philstar',
	'GMA Network': 'GMA News',
	'ABS-CBN News': 'ABS-CBN',
	'BARMM Official Website': 'Bangsamoro Government',
	'ptvnews.ph': 'PTV News',
	'Philippine News Agency': 'PNA',
	'BusinessWorld Online': 'BusinessWorld',
	bangsamoro: 'Bangsamoro Government',
	'The Diplomat – Asia-Pacific Current Affairs Magazine': 'The Diplomat',
}

/** The region named in a headline or teaser. Sulu left the region in 2024 and is not on the list; Al-Marawi'ah is in Yemen,
    and Ahli Marawi is a football club in Sudan. */
const ABOUT_THE_REGION =
	/\b(BARMM|Bangsamoro|Cotabato City|Maguindanao|Lanao del Sur|(?<!Ahli )Marawi(?!['’]ah)|Basilan|Lamitan|Tawi-?Tawi|Special Geographic Area|MNLF)\b/i
/* "MILF" alone also names a genre of spam, and Google News indexes it: a bare MILF counts only beside a word of the
   peace process. */
const MILF = /\bMILF\b/
const MILF_CONTEXT = /Moro|combatant|decommission|peace|Murad|OPAPRU|UBJP|rebel|camp|commander|stronghold|Mindanao/i
export const aboutTheRegion = (text: string) => ABOUT_THE_REGION.test(text) || (MILF.test(text) && MILF_CONTEXT.test(text))

/* ---- What the rules strike ----
   Drawn from the stories struck by hand in the record's first six weeks, and tried on the 1,117 it kept: 15 more would
   have gone, 13 of them Region 12's police news. A struck story is kept in the index's `dropped` list with the reason, and an editor
   can put it back from the admin. */

/** "COTABATO CITY – " says where the reporter filed from, and half of Region 12's news is filed from there. */
const DATELINE = /^[A-Z][A-Z .,'’/-]{3,60}?(?:\s*\([^)]*\))?\s*(?:[–—-]|\/\/)+\s*/
/** A headline set in Region 12. Under one, a dateline that names the province too ("DATU ODIN SINSUAT, Maguindanao del Norte – ") is put aside as well. */
const REGION_12 = /\b(North Cotabato|South Cotabato|Cotabato province|Kidapawan|Soccsksargen|Tacurong|Koronadal|General Santos|GenSan|Sarangani)\b/i
const LONG_DATELINE = /^[A-Z]{3}[^–—.]{3,60}?\s*(?:[–—]|\s-)+\s*/
/** "Lanao del Sur 1st District Rep. Adiong" says who is speaking, on whatever subject. */
const DISTRICT =
	/\b(?:Lanao del Sur|Maguindanao del (?:Norte|Sur)(?: (?:with|and) Cotabato City)?|Basilan|Tawi-?Tawi)(?:['’]s)?\s+(?:(?:\d|first|second|third|lone)\w*\s+)?(?:district\s+)?(?:Reps?\b\.?|representatives?\b|congress(?:man|woman)\b|lawmakers?\b|solons?\b)/gi

/** Why a story that names the region is not news about it, or null when it is. */
export function offTopic(title: string, description: string) {
	if (/^(weak|minor|light|moderate|strong) mag\. ?\d/i.test(title)) return 'not a news report: an automated earthquake listing'
	if (/^google map of\b/i.test(title)) return 'not a news report: the caption of a map'
	if (/\| [^|]+ - newspaper$/i.test(title)) return 'a copy of the newspaper’s own story'
	const said = description.replace(REGION_12.test(title) ? LONG_DATELINE : DATELINE, '').replace(DISTRICT, '')
	if (!aboutTheRegion(title) && !aboutTheRegion(said)) return 'not about the region: named only in the dateline or a representative’s title'
	return null
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“' }

function text(raw: string) {
	return raw
		.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
		.replace(/<[^>]+>/g, ' ')
		.replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
		.replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
		.replace(/&([a-z]+);/gi, (m, name: string) => ENTITIES[name.toLowerCase()] ?? m)
		// Some feeds encode twice ("&amp;nbsp;"): the first pass leaves "&nbsp;", so a second one finishes it.
		.replace(/&([a-z]+);/gi, (m, name: string) => ENTITIES[name.toLowerCase()] ?? m)
		.replace(/\s+/g, ' ')
		.trim()
}

const tag = (item: string, name: string) => item.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, 'i'))?.[1] ?? ''

/** Without what a site's feed wraps around every teaser: "The post … appeared first on …", and NewsLine's motto. */
const unwrap = (s: string) => s.replace(/\s*The post .{0,300}? appeared first on .*$/, '').replace(/^.{0,250}Building Information Highway for the Community\s*/, '')

/** A teaser cut at a word, never the article. */
function teaser(s: string, max = 240) {
	if (s.length <= max) return s
	return `${s.slice(0, s.lastIndexOf(' ', max))}…`
}

/** The story's picture as the feed carries it: media:content or media:thumbnail, an image enclosure, or the first image in its body. */
function feedImage(item: string) {
	const attr = (re: RegExp) => item.match(re)?.[1]?.replace(/&amp;/g, '&')
	const url =
		attr(/<media:content[^>]*\burl="([^"]+)"[^>]*>/i) ??
		attr(/<media:thumbnail[^>]*\burl="([^"]+)"/i) ??
		attr(/<enclosure[^>]*\burl="([^"]+)"[^>]*type="image\//i) ??
		attr(/<img[^>]+src="([^"]+)"/i) ??
		attr(/&lt;img[^&]+src=&quot;([^&]+)&quot;/i)
	// The Manila Times writes its host twice ("https://www.manilatimes.nethttps://www.manilatimes.net/…"): the last address stands.
	const last = url?.slice(url.lastIndexOf('http'))
	return last && /^https?:\/\//.test(last) && !/\.(svg|gif)(\?|$)/i.test(last) ? last : null
}

/** One feed's items about the region, and from an outlet's own feed the rest too, marked with its national section. */
export async function readFeed(feed: Feed): Promise<FetchedItem[]> {
	const res = await fetch(feed.url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; BetterBARMM news reader)' }, signal: AbortSignal.timeout(30_000) })
	if (!res.ok) throw new Error(`${feed.name}: HTTP ${res.status}`)
	const xml = await res.text()
	const out: FetchedItem[] = []
	for (const item of xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? []) {
		let title = text(tag(item, 'title'))
		let url = text(tag(item, 'link')) || text(tag(item, 'guid'))
		// Bing wraps the outlet's address in its own.
		if (url.includes('bing.com/news/apiclick')) url = new URL(url).searchParams.get('url') ?? ''
		if (!title || !/^https?:\/\//.test(url)) continue
		// Google News names the outlet in <source> and appends it to the headline; Bing names it in <News:Source>.
		const named = text(tag(item, 'source') || tag(item, 'News:Source'))
		if (named && NOT_OUTLETS.test(named)) continue
		if (/(^|\.)msn\.com$/.test(new URL(url).hostname)) continue // a repost of the outlet's own story
		const source = feed.source ?? (OUTLET_NAMES[named] ?? (named || feed.name))
		if (named && title.endsWith(` - ${named}`)) title = title.slice(0, -(named.length + 3))
		const description = feed.name.startsWith('Google News') ? '' : unwrap(text(tag(item, 'description')))
		const summary = teaser(description)
		const date = new Date(text(tag(item, 'pubDate')) || text(tag(item, 'dc:date')))
		const story = { url, title, source, summary, feed: feed.name, published_at: Number.isNaN(date.getTime()) ? null : date.toISOString(), image: feedImage(item) }
		if (!feed.regional && !aboutTheRegion(`${title} ${summary}`)) {
			if (feed.section) out.push({ ...story, section: feed.section })
			continue
		}
		const reason = feed.regional ? null : offTopic(title, description)
		out.push({ ...story, ...(reason ? { reason } : {}) })
	}
	return out
}

// `bun packages/db/src/news.ts`: the rules, on headlines they were drawn from and ones they must keep.
if (import.meta.main) {
	const strike: [string, string][] = [
		['Cops arrest 2 men with unlicensed pistols in Soccsksargen', 'COTABATO CITY – Police authorities arrested two men with unlicensed pistols in Midsayap town, Cotabato.'],
		['Adiong confident Congress can resolve budget row, avert reenactment', 'MANILA, Philippines – Lanao del Sur 1st District Rep. Zia Alonto Adiong said Congress can settle the national budget.'],
		['Quarry worker, villager find live mortar shells in North Cotabato', 'DATU ODIN SINSUAT, Maguindanao del Norte – Army bomb experts safely disposed of two mortar shells in Libungan.'],
		['Weak mag. 2.1 earthquake - Cotabato City, 5.3 km west of Cotabato, Philippines', ''],
		['Pursuit of justice for Maguindanao massacre victims continues | Manila Bulletin - newspaper', ''],
	]
	const keep: [string, string][] = [
		['Multimillion hospital expansion launched', 'COTABATO CITY — Officials launched a hospital expansion project in Barangay Nituan in Parang, Maguindanao del Norte.'],
		['Police captain shot dead inside Kidapawan boarding house', 'COTABATO CITY — A police officer assigned in Lanao del Sur was shot dead.'],
		['Lanao del Sur solon seeks more funds for Marawi', ''],
		['BARMM to open 2027 on a reenacted budget', 'COTABATO CITY – The Parliament has 2 session days left.'],
	]
	if (aboutTheRegion('Tribal rallies in Al-Marawi’ah, Hodeidah')) throw new Error('kept: Yemen')
	if (aboutTheRegion('Al Rabita Al Saleem Dongla 0 - 1 Ahli Marawi (05/12) - Match Report')) throw new Error('kept: Sudan')
	for (const [t, d] of strike) if (!offTopic(t, d)) throw new Error(`kept: ${t}`)
	for (const [t, d] of keep) if (offTopic(t, d)) throw new Error(`struck: ${t}`)
	console.log('ok: the rules')
}
