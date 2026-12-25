import {
	ArrowRightIcon,
	BankIcon,
	BooksIcon,
	CalendarBlankIcon,
	CheckCircleIcon,
	CoinsIcon,
	DownloadSimpleIcon,
	GraduationCapIcon,
	HeartbeatIcon,
	LinkSimpleIcon,
	MagnifyingGlassIcon,
	MapPinIcon,
	MosqueIcon,
	NewspaperIcon,
	ScrollIcon,
	UsersThreeIcon,
	WarningCircleIcon,
	XCircleIcon,
} from '@phosphor-icons/react/ssr'
import { BrandLogo, OkirCorner, OkirRule, RowsSkeleton, TableOfContents } from '@betterbarmm/editorial'
import type { Metadata } from 'next'
import Image from 'next/image'
import { Masthead } from '../_components/masthead'
import { BADGE, CARD, CARD_FOOT, ICON_TILE } from '../_components/page-band'
import { SiteHeader } from '../_components/site-header'
import { pageMeta } from '../_lib/seo'
import { ChipsDemo, Copy, EaseDemo, FieldsDemo, TabsDemo } from './demos'
import { contrast, rule, token } from './tokens'

/* ============================================================
   The design system and branding

   One look for every BetterBARMM site and everything it posts: the
   name, the logo, cards and video, then the colors, type, controls
   and page rules. Open to anyone by its address (user decision):
   no menu, footer, sitemap or site search leads here.

   Nothing on it is a picture of a component. Each sample is the
   class or component the sites use, and each value is read from the
   shared stylesheets (tokens.ts), so it changes when they do.
   ============================================================ */

export const dynamic = 'force-static'

export const metadata: Metadata = pageMeta({
	title: 'Design system and branding',
	description: 'The BetterBARMM name, logo, colors and type, with files to download, and the controls and page rules every site shares.',
	path: '/design-system',
})

const SECTIONS = [
	{ id: 'start', label: 'Start here' },
	{ id: 'brand', label: 'Name and voice' },
	{ id: 'logo', label: 'Logo' },
	{ id: 'social', label: 'Cards and video' },
	{ id: 'color', label: 'Color' },
	{ id: 'grounds', label: 'Grounds' },
	{ id: 'type', label: 'Type' },
	{ id: 'layout', label: 'Layout' },
	{ id: 'icons', label: 'Icons' },
	{ id: 'buttons', label: 'Buttons and links' },
	{ id: 'controls', label: 'Filters and fields' },
	{ id: 'records', label: 'Records' },
	{ id: 'ornament', label: 'Ornament' },
	{ id: 'motion', label: 'Motion' },
	{ id: 'writing', label: 'Writing' },
	{ id: 'access', label: 'Access' },
]

const PRINCIPLES = [
	{ title: 'The record comes first', body: 'White paper, dark ink and thin lines. A page should read like a well-set document, with the figures as the loudest thing on it.' },
	{ title: 'One crimson, spent carefully', body: 'Crimson marks the one thing to press, the tab you are on, or a page’s header. Where everything is crimson, nothing is.' },
	{ title: 'Drawn from here', body: 'Ornament comes from okir carving, the pis siyabit head-cloth, malong weave and Maranao brass. It sits behind the words and never carries meaning.' },
	{ title: 'Every figure can be checked', body: 'A number, name or date links to the document it came from. A gap in the record is stated on the page.' },
]

type Pair = { rule: string; yes: string; no: string }

const NAMING: Pair[] = [
	{ rule: 'One word, two capitals', yes: 'BetterBARMM', no: 'Better BARMM, Betterbarmm, BETTERBARMM' },
	{ rule: 'A site is the name and its subject', yes: 'BetterBARMM Budget', no: 'The BARMM Budget Portal' },
	{ rule: 'Write the address in lowercase', yes: 'budget.betterbarmm.com', no: 'www.Budget.BetterBARMM.com' },
	{ rule: 'Say who runs it', yes: 'BetterBARMM, an independent transparency project', no: 'BetterBARMM, the BARMM government’s website' },
]

const VOICE = [
	{ title: 'Plain', body: 'Short sentences and everyday words. If a legal term has to stay, the next sentence explains it.' },
	{ title: 'Exact', body: 'The figure, the date and the document. Not “billions” when the record says ₱115.62B.' },
	{ title: 'Fair', body: 'It takes no side between parties or officials. An opinion is marked as one.' },
]

const LOGO_FILES: { name: string; href: string; file: string; note: string; ground: string; width: string }[] = [
	{ name: 'For light grounds', href: '/logo.png', file: 'betterbarmm-logo.png', note: 'PNG, 6856 by 1260', ground: '#ffffff', width: 'w-44' },
	{ name: 'For dark grounds', href: '/logo-dark.png', file: 'betterbarmm-logo-dark.png', note: 'PNG, 6856 by 1260', ground: '#161615', width: 'w-44' },
	{ name: 'For crimson grounds', href: '/brand/logo-on-red.png', file: 'betterbarmm-logo-on-crimson.png', note: 'PNG, 6856 by 1260', ground: '#8a2418', width: 'w-44' },
	{ name: 'Symbol', href: '/icon.svg', file: 'betterbarmm-symbol.svg', note: 'SVG, any size', ground: '#e5e5e1', width: 'w-20' },
]

const CARDS = [
	{ src: '/brand/card-news.webp', title: 'News', body: 'A small built scene on dark maroon, one tag, then a headline with its key words in gold. For news only.', alt: 'News card: a gold and crimson model building on dark maroon, with the headline “MBHTE checked its own house. Every office should follow.”' },
	{ src: '/brand/card-series.webp', title: 'Series', body: 'One object on flat crimson and two short lines. Numbered, for posts that are read in order.', alt: 'Series card 1 of 6: a cream cube carrying the crescent symbol on crimson, with the words “One place. Every source.”' },
	{ src: '/brand/card-congratulations.webp', title: 'Congratulations', body: 'The word itself, edge to edge. Faint line drawings behind it and no scene.', alt: 'Congratulations card: the word in large cream type on crimson, to all the new teachers and agricultural and biosystems engineers' },
	{ src: '/brand/card-invitation.webp', title: 'Invitation to a site', body: 'The site’s own header, its address in a search bar, and its real counts.', alt: 'Invitation card for the library: book covers under crimson, the title “A library of the Bangsamoro” and the address library.betterbarmm.com' },
]

const FORMATS: [use: string, size: string, note: string][] = [
	['Post', '1200 × 1200', 'The logo at the top, betterbarmm.com at the foot. Sources go in the post’s text.'],
	['Video', '1920 × 1080', 'Real pages in motion, with a caption that says what each one shows.'],
	['Reel', '1080 × 1920', 'Keep every word between 288 and 1248 down and 120 and 888 across, clear of the apps’ own buttons.'],
	['Link preview', '1200 × 630', 'Each site draws its own.'],
]

/* The brand outside the sites, where a token cannot reach: posts, slides, print. */
const FIXED: [name: string, hex: string, use: string][] = [
	['Crimson', token('accent').light, 'The brand. Full grounds, the logo’s block.'],
	['Maroon', '#22080d', 'The dark ground of a news card, lit from #4f1622.'],
	['Gold', '#f6cf7a', 'The key words of a headline on crimson or maroon.'],
	['Brass', token('brass').light, 'Hairlines and small labels on white.'],
	['Ink', token('ink').light, 'Text on white.'],
	['White', token('paper').light, 'Paper, and headlines on crimson.'],
]

const COLOURS: { title: string; note: string; tokens: [name: string, use: string][]; text?: boolean }[] = [
	{
		title: 'Ink',
		note: 'Five steps of text, darkest for what matters most.',
		text: true,
		tokens: [
			['ink', 'Headings, figures, names'],
			['ink-2', 'Paragraphs'],
			['ink-3', 'Notes, dates, captions'],
			['ink-mute', 'Placeholders, small labels'],
			['ink-display', 'The quiet half of a large headline. Never small text.'],
		],
	},
	{
		title: 'Paper and lines',
		note: 'Structure comes from space first, then a hairline.',
		tokens: [
			['paper', 'The page, and every card on it'],
			['paper-2', 'Hover on a row, the bed under tabs'],
			['paper-3', 'A chosen option in a list'],
			['rule', 'Card edges, section lines'],
			['rule-soft', 'Lines between rows'],
		],
	},
	{
		title: 'Crimson',
		note: 'The brand. It lifts to coral on the dark theme so it stays readable.',
		text: true,
		tokens: [
			['accent', 'The main action, the current tab, links on hover'],
			['accent-fill', 'Behind white text: buttons, the chosen tab, badges'],
			['accent-deep', 'Pressed and hovered crimson'],
			['accent-soft', 'The tile behind an icon, a warning’s ground'],
		],
	},
	{
		title: 'Brass',
		note: 'Ornament and small labels. Never an action.',
		text: true,
		tokens: [
			['brass', 'Labels, okir, the diamond mark'],
			['brass-deep', 'Brass that has to be read as text'],
			['brass-soft', 'A soft gold ground'],
			['brass-line', 'Hairlines and outlined buttons'],
		],
	},
	{
		title: 'Charts',
		note: 'For charts, beside the crimson. Not for buttons or text.',
		tokens: [
			['slate', 'The second series'],
			['ochre', 'The third series'],
			['positive', 'A rise, or money in'],
			['funnel-1', 'An ordered scale, step 1'],
			['funnel-2', 'Step 2'],
			['funnel-3', 'Step 3'],
			['funnel-4', 'Step 4, the most advanced'],
			['funnel-out', 'Left the sequence'],
		],
	},
]

const BADGES: [tone: string, label: string, meaning: string][] = [
	['file', 'Filed', 'Received, nothing has happened yet'],
	['early', 'First reading', 'Read and referred'],
	['committee', 'In committee', 'Being studied'],
	['move', 'Second reading', 'On the floor'],
	['pass', 'Third reading', 'Passed the chamber'],
	['done', 'Signed into law', 'Finished'],
	['idle', 'Archived', 'Stopped'],
]

const GROUNDS = [
	{ className: '', name: 'Paper', code: 'bg-[var(--paper)]', use: 'Nearly everything.' },
	{ className: 'tv-wash', name: 'Wash', code: 'tv-wash', use: 'One section in a long page that needs setting apart.' },
	{ className: 'brand-bg', name: 'Crimson', code: 'brand-bg', use: 'A page’s header, where there is no photograph.' },
	{ className: 'bb-ground', name: 'Night', code: 'bb-ground', use: 'A closing band, or a map’s dialog.' },
]

const TYPE: { group: string; note: string; steps: { name: string; sample: string; use: string }[] }[] = [
	{
		group: 'Headings',
		note: 'Outfit, heavy and tight. One large heading to a screen.',
		steps: [
			{ name: 'bb-display-md', sample: 'Follow the money', use: 'A section that is one statement' },
			{ name: 'bb-display-sm', sample: 'Who sits in Parliament', use: 'A section that opens on a chart' },
			{ name: 'section-title', sample: 'Bills this session', use: 'A section of a register' },
			{ name: 'section-title section-title-sm', sample: 'How this was counted', use: 'A standing note' },
			{ name: 'item-title', sample: 'What this measure does', use: 'A heading over a paragraph' },
		],
	},
	{
		group: 'Reading',
		note: 'DM Sans, for anything read as a sentence.',
		steps: [
			{ name: 'bb-lede', sample: 'What the government decides, spends and promises is public in principle.', use: 'The first paragraph of a long read' },
			{ name: 'bb-body', sample: 'Records are explained for someone who has never read a bill or a budget, without changing what they say.', use: 'Descriptions, everywhere' },
			{ name: 'bb-prose', sample: 'A paragraph read for four hundred words wants more air than a note read for twelve.', use: 'Chapters and explainers' },
		],
	},
	{
		group: 'Labels and figures',
		note: 'Outfit again. Figures are always the same width, so columns line up.',
		steps: [
			{ name: 'bb-label', sample: 'Local government', use: 'The small brass label over a block' },
			{ name: 'label', sample: 'Date filed', use: 'A field’s name, a column’s head' },
			{ name: 'meta', sample: 'Filed 4 December 2026', use: 'Dates and counts beside a title' },
			{ name: 'meta-sm', sample: '12 of 93 acts', use: 'The same, one step quieter' },
			{ name: 'bb-figure', sample: '₱115.62B', use: 'The one figure a page is about' },
			{ name: 'bb-figure-sm', sample: '1,154', use: 'Figures in a row' },
		],
	},
]

const CORNERS: [size: string, radius: string, use: string][] = [
	['rounded-full', '999px', 'Buttons, tabs, badges, portraits'],
	['rounded-[1.25rem]', '1.25rem', 'Cards and menus'],
	['rounded-2xl', '1rem', 'Icon tiles, photographs'],
	['rounded-xl', '0.75rem', 'Small parts inside a card'],
]

const ICONS = [
	['Budget', CoinsIcon],
	['Legislation', ScrollIcon],
	['Offices', BankIcon],
	['People', UsersThreeIcon],
	['Places', MapPinIcon],
	['Culture', MosqueIcon],
	['Education', GraduationCapIcon],
	['Health', HeartbeatIcon],
	['Library', BooksIcon],
	['News', NewspaperIcon],
	['Date', CalendarBlankIcon],
	['Source', LinkSimpleIcon],
	['Search', MagnifyingGlassIcon],
	['Download', DownloadSimpleIcon],
] as const

const EASES: [name: string, use: string][] = [
	['ease', 'Hover: color and borders, 160 to 200 ms'],
	['ease-swift', 'Underlines and buttons, about 300 ms'],
	['ease-editorial', 'Things arriving on the page, 400 to 700 ms'],
]

const WRITING: Pair[] = [
	{ rule: 'Write figures as numerals', yes: 'The fund gets 20% within 15 days.', no: 'The fund gets twenty per cent within fifteen days.' },
	{ rule: 'Say municipality', yes: 'Every municipality in Basilan', no: 'Every town in Basilan' },
	{ rule: 'Write guidance as a condition', yes: 'If your LGU has a solid waste office, you can replicate this by…', no: 'Your LGU can do this too.' },
	{ rule: 'Say what is missing', yes: 'Not stated in the report.', no: 'N/A' },
	{ rule: 'Name the thing a link opens', yes: 'All 93 acts', no: 'Click here' },
]

const ACCESS = [
	{ title: 'Contrast', body: 'Text should reach 4.5 to 1 on its ground, and large headings 3 to 1, in both themes. White words go on accent-fill, never on accent, which turns coral on the dark theme.' },
	{ title: 'Keyboard', body: 'Everything that can be pressed can be reached with Tab and shows a crimson ring. Dialogs close with Escape.' },
	{ title: 'Pointer', body: 'Anything that can be clicked shows the hand. Targets on a phone are at least 40 pixels tall.' },
	{ title: 'Color is never alone', body: 'A state has a word beside its color, and a chart has its figures in text or in a table.' },
	{ title: 'Less motion', body: 'A reader who asks their device for less motion gets none. Nothing is hidden until it has moved.' },
	{ title: 'Pictures', body: 'A photograph has a credit and a description. Ornament is hidden from screen readers.' },
]

const SETUP = `@import "tailwindcss";
@import "@betterbarmm/ui/styles.css";
@import "@betterbarmm/editorial/styles.css";
@source "../../../packages/editorial/src";`

/* ---- The page's own parts ---- */

function Section({ id, title, lead, children }: { id: string; title: string; lead?: string; children: React.ReactNode }) {
	return (
		<section id={id} aria-labelledby={`${id}-title`} className='scroll-mt-8 border-t border-[var(--rule)] py-14 first:border-t-0 first:pt-0 lg:py-20'>
			<h2 id={`${id}-title`} className='text-[1.75rem] font-extrabold leading-tight tracking-[-0.03em] text-[var(--ink)] lg:text-[2.125rem]'>
				{title}
			</h2>
			{lead ? <p className='mt-3 max-w-3xl bb-body text-[var(--ink-2)]'>{lead}</p> : null}
			<div className='mt-8 space-y-10'>{children}</div>
		</section>
	)
}

function Sub({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
	return (
		<div>
			<h3 className='font-title text-[1.0625rem] font-extrabold tracking-[-0.02em] text-[var(--ink)]'>{title}</h3>
			{note ? <p className='mt-1 text-[0.875rem] leading-[1.6] text-[var(--ink-3)]'>{note}</p> : null}
			<div className='mt-4'>{children}</div>
		</div>
	)
}

/** A rule with the way to write it and the way not to. */
function Pairs({ items }: { items: Pair[] }) {
	return (
		<div className='border-t border-[var(--rule)]'>
			{items.map((w) => (
				<div key={w.rule} className='grid gap-x-8 gap-y-3 border-b border-[var(--rule)] py-5 md:grid-cols-[14rem_minmax(0,1fr)_minmax(0,1fr)]'>
					<h3 className='font-title text-[0.9375rem] font-extrabold tracking-[-0.01em]'>{w.rule}</h3>
					<p className='flex gap-2.5 text-[0.875rem] leading-[1.6] text-[var(--ink)]'>
						<CheckCircleIcon size={18} weight='fill' className='mt-0.5 shrink-0 text-[var(--tone-done-fg)]' aria-hidden='true' />
						<span>
							<span className='sr-only'>Write: </span>
							{w.yes}
						</span>
					</p>
					<p className='flex gap-2.5 text-[0.875rem] leading-[1.6] text-[var(--ink-3)]'>
						<XCircleIcon size={18} weight='fill' className='mt-0.5 shrink-0 text-[var(--accent)]' aria-hidden='true' />
						<span>
							<span className='sr-only'>Not: </span>
							{w.no}
						</span>
					</p>
				</div>
			))}
		</div>
	)
}

/** A live sample over the code that makes it. */
function Sample({ code, note, className = '', children }: { code: string; note?: string; className?: string; children: React.ReactNode }) {
	return (
		<figure className='flex min-w-0 flex-col overflow-hidden rounded-[1.25rem] border border-[var(--rule)] bg-[var(--paper)]'>
			<div className={`flex flex-1 flex-wrap items-center gap-3 p-6 ${className}`}>{children}</div>
			<figcaption className='border-t border-[var(--rule)] bg-[var(--paper-2)] px-5 py-3'>
				{note ? <p className='mb-1 text-[0.8125rem] leading-[1.5] text-[var(--ink-3)]'>{note}</p> : null}
				<Copy text={code} />
			</figcaption>
		</figure>
	)
}

/** Both themes of one color, whichever the reader is in. */
function Swatch({ name, use, text }: { name: string; use: string; text?: boolean }) {
	const t = token(name)
	const paper = token('paper')
	const sides = [
		{ theme: 'Light', value: t.light, on: paper.light },
		{ theme: 'Dark', value: t.dark, on: paper.dark },
	]
	// A ground is never text, so it has no contrast figure.
	const ratio = text && !name.endsWith('-soft') && !name.endsWith('-line') && !name.endsWith('-fill')
	return (
		<li className='flex min-w-0 flex-col overflow-hidden rounded-[1.25rem] border border-[var(--rule)]'>
			<div className='grid grid-cols-2' aria-hidden='true'>
				{sides.map((s) => (
					<span key={s.theme} style={{ background: s.on }}>
						<span className='block h-20' style={{ background: s.value }} />
					</span>
				))}
			</div>
			<div className='flex flex-1 flex-col border-t border-[var(--rule)] p-4'>
				<Copy text={`var(--${name})`} className='font-semibold' />
				<p className='mt-1 text-[0.8125rem] leading-[1.5] text-[var(--ink-2)]'>{use}</p>
				<dl className='mt-auto grid grid-cols-2 gap-3 pt-3'>
					{sides.map((s) => {
						const c = ratio ? contrast(s.value, s.on) : null
						return (
							<div key={s.theme} className='min-w-0'>
								<dt className='label'>{s.theme}</dt>
								<dd className='num mt-1 break-words text-[0.75rem] leading-[1.45] text-[var(--ink-3)]'>
									{s.value}
									{c ? <span className='block'>{c.toFixed(1)} to 1</span> : null}
								</dd>
							</div>
						)
					})}
				</dl>
			</div>
		</li>
	)
}

/** What a type class sets, in words: "0.9375rem · 1.5". */
function spec(name: string) {
	const r = rule(name)
	const value = (v?: string) => v?.replace(/var\((--[a-z-]+)(?:, [^)]*)?\)/, (_, t: string) => token(t.slice(2)).light)
	return [
		['Size', value(r['font-size'])],
		['Weight', r['font-weight']],
		['Leading', value(r['line-height'])],
		['Tracking', r['letter-spacing']],
	].filter((x): x is [string, string] => Boolean(x[1]))
}

/* Small drawings of a layout rule: the right way, in crimson, on a page of grey. */
const bar = 'block rounded-[3px] bg-[var(--rule)]'
const hot = 'block rounded-[3px] bg-[var(--accent)]'
const LAYOUT_RULES: { title: string; body: string; art: React.ReactNode }[] = [
	{
		title: 'The way on sits right',
		body: 'A link that closes a section, such as “All 93 acts”, is ranged right.',
		art: (
			<span className='flex w-full flex-col gap-2'>
				<span className={`${bar} h-2`} />
				<span className={`${bar} h-2`} />
				<span className={`${bar} h-2`} />
				<span className={`${hot} ml-auto mt-1 h-2 w-12`} />
			</span>
		),
	},
	{
		title: 'Lists run down, then across',
		body: 'An ordered list in columns fills the first column before the second. Use byColumns().',
		art: (
			<span className='grid w-full grid-flow-col grid-cols-2 grid-rows-3 gap-2'>
				{[1, 2, 3, 4, 5, 6].map((i) => (
					<span key={i} className={`num grid h-6 place-items-center rounded-[4px] text-[0.6875rem] font-bold ${i < 4 ? 'bg-[var(--accent)] text-[var(--paper)]' : 'bg-[var(--rule)] text-[var(--ink-2)]'}`}>
						{i}
					</span>
				))}
			</span>
		),
	},
	{
		title: 'Pictures sit at the top',
		body: 'A cover or portrait lines up with the first line beside it, never the middle or the foot.',
		art: (
			<span className='flex w-full items-start gap-3'>
				<span className={`${hot} h-12 w-9 shrink-0`} />
				<span className='flex flex-1 flex-col gap-2'>
					<span className={`${bar} h-2.5`} />
					<span className={`${bar} h-2`} />
					<span className={`${bar} h-2`} />
					<span className={`${bar} h-2 w-2/3`} />
					<span className={`${bar} h-2 w-1/2`} />
				</span>
			</span>
		),
	},
	{
		title: 'Notes run the full width',
		body: 'Sources and caveats at the foot of a section span the page. They have no narrower measure.',
		art: (
			<span className='flex w-full flex-col gap-2'>
				<span className='grid grid-cols-3 gap-2'>
					<span className={`${bar} h-8`} />
					<span className={`${bar} h-8`} />
					<span className={`${bar} h-8`} />
				</span>
				<span className={`${hot} h-1.5`} />
				<span className={`${hot} h-1.5 w-4/5`} />
			</span>
		),
	},
	{
		title: 'Footers have three columns',
		body: 'Short lists stack in one column. A footer short of links gets more of them.',
		art: (
			<span className='grid w-full grid-cols-3 gap-3'>
				{[0, 1, 2].map((i) => (
					<span key={i} className='flex flex-col gap-1.5'>
						<span className={`${hot} h-2 w-2/3`} />
						<span className={`${bar} h-1.5`} />
						<span className={`${bar} h-1.5`} />
						<span className={`${bar} h-1.5 w-3/4`} />
					</span>
				))}
			</span>
		),
	},
	{
		title: 'One width, one rhythm',
		body: 'bb-container sets the page’s width and bb-section the space between sections.',
		art: (
			<span className='flex w-full justify-center border-x border-dashed border-[var(--rule)] px-4'>
				<span className='flex w-full flex-col gap-4'>
					<span className={`${hot} h-4`} />
					<span className={`${hot} h-4`} />
				</span>
			</span>
		),
	},
]

export default function DesignSystemPage() {
	return (
		<main className='min-h-screen bg-[var(--paper)] text-[var(--ink)]'>
			<SiteHeader />
			<Masthead
				size='short'
				label='Design system and branding'
				lines={['One look for everything BetterBARMM']}
				standfirst='The name, the logo and the files to download, then the colors, type, controls and page rules every site shares.'
				photos={[]}
			/>

			<div className='bb-container grid gap-x-16 py-14 lg:grid-cols-[12rem_minmax(0,1fr)] lg:py-20'>
				<details className='mb-12 rounded-[1.25rem] border border-[var(--rule)] lg:hidden'>
					<summary className='px-5 py-4 font-title text-[0.9375rem] font-bold'>On this page</summary>
					<ul className='columns-2 gap-6 border-t border-[var(--rule)] px-5 py-3'>
						{SECTIONS.map((x) => (
							<li key={x.id}>
								<a href={`#${x.id}`} className='flex min-h-10 items-center text-[0.875rem] text-[var(--ink-2)] hover:text-[var(--accent)]'>
									{x.label}
								</a>
							</li>
						))}
					</ul>
				</details>
				<div className='hidden lg:block'>
					{/* The index pins at 8rem, which a short laptop screen cannot hold 16 lines under. */}
					<div className='sticky top-8 [&>nav]:static'>
						<TableOfContents items={SECTIONS} />
					</div>
				</div>

				<div className='min-w-0'>
					<Section id='start' title='Start here' lead='Four ideas decide most questions before a color or a class does.'>
						<ul className='grid gap-4 sm:grid-cols-2'>
							{PRINCIPLES.map((p) => (
								<li key={p.title} className='rounded-[1.25rem] border border-[var(--rule)] p-6'>
									<h3 className='font-title text-[1.0625rem] font-extrabold tracking-[-0.02em]'>{p.title}</h3>
									<p className='mt-2 text-[0.875rem] leading-[1.65] text-[var(--ink-2)]'>{p.body}</p>
								</li>
							))}
						</ul>
						<Sub title='In a new site' note='These lines at the top of globals.css bring in every color and class on this page. Components come from @betterbarmm/editorial.'>
							<div className='rounded-[1.25rem] border border-[var(--rule)] bg-[var(--paper-2)] p-5'>
								<Copy text={SETUP} />
							</div>
							<p className='mt-4 text-[0.8125rem] leading-[1.6] text-[var(--ink-3)]'>
								Three things are not in the shared files yet. The rounded buttons and fields, the wash ground and the page header are copied into each site’s own
								globals.css. Take them from apps/www, or the controls come out square.
							</p>
						</Sub>
					</Section>

					<Section id='brand' title='Name and voice' lead='BetterBARMM is an independent transparency project for the Bangsamoro. It takes the region’s own public record, puts it in one place, explains it in plain language, and keeps it one click from the document it came from.'>
						<Sub title='The name' note='Use the sentence above as it stands when you need to say what BetterBARMM is.'>
							<Pairs items={NAMING} />
						</Sub>
						<Sub title='The voice'>
							<ul className='grid gap-4 md:grid-cols-3'>
								{VOICE.map((v) => (
									<li key={v.title} className='rounded-[1.25rem] border border-[var(--rule)] p-6'>
										<h4 className='font-title text-[1.0625rem] font-extrabold tracking-[-0.02em]'>{v.title}</h4>
										<p className='mt-2 text-[0.875rem] leading-[1.65] text-[var(--ink-2)]'>{v.body}</p>
									</li>
								))}
							</ul>
						</Sub>
						<Sub title='If you are writing about BetterBARMM'>
							<p className='text-[0.875rem] leading-[1.65] text-[var(--ink-2)]'>
								Use the name and logo to credit it or link to it. Please do not use them to suggest that it backs a candidate, a party, a product or an office, or set
								them beside a government seal as if the two were one. Questions go to{' '}
								<a href='mailto:support@betterbarmm.com' className='font-semibold text-[var(--accent)] underline underline-offset-4'>
									support@betterbarmm.com
								</a>
								.
							</p>
						</Sub>
					</Section>

					<Section id='logo' title='Logo' lead='“Better” on a crimson block, then “BARMM” in the color of the text around it. It is set in type, so it stays sharp at any size.'>
						<div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-3'>
							<Sample code='<BrandLogo />' note='On paper, in either theme' className='min-h-40 justify-center'>
								<BrandLogo className='text-[var(--ink)]' size={52} />
							</Sample>
							<Sample code='<BrandLogo className="text-white" />' note='On night, or over a dark photograph' className='min-h-40 justify-center bg-[#161615]'>
								<BrandLogo className='text-white' size={52} />
							</Sample>
							<Sample code='<BrandLogo inverse />' note='On crimson, where the block turns white' className='min-h-40 justify-center bg-[#8a2418]'>
								<BrandLogo inverse className='text-white' size={52} />
							</Sample>
						</div>
						<ul className='grid gap-x-8 gap-y-2 text-[0.875rem] leading-[1.6] text-[var(--ink-2)] sm:grid-cols-2'>
							<li>Keep clear space around it as tall as the block.</li>
							<li>Set it no smaller than 20 in size, about 12 pixels of type.</li>
							<li>Do not put the crimson block on a crimson ground. It disappears.</li>
							<li>Do not recolor it, outline it or put a shadow under it.</li>
						</ul>
						<Sub title='Files' note='For posts, slides and print. On a site, use the component above. The symbol is for browser tabs and app icons, where the name is already beside it.'>
							<ul className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
								{LOGO_FILES.map((f) => (
									<li key={f.href}>
										<a href={f.href} download={f.file} className='group flex h-full flex-col overflow-hidden rounded-[1.25rem] border border-[var(--rule)] transition hover:border-[var(--accent)]'>
											<span className='grid h-36 place-items-center' style={{ background: f.ground }}>
												{/* eslint-disable-next-line @next/next/no-img-element -- the file itself, as it downloads */}
												<img src={f.href} alt='' loading='lazy' className={`${f.width} h-auto`} />
											</span>
											<span className='flex flex-1 items-start justify-between gap-3 border-t border-[var(--rule)] px-5 py-4'>
												<span>
													<span className='block font-title text-[0.9375rem] font-bold group-hover:text-[var(--accent)]'>{f.name}</span>
													<span className='meta-sm mt-0.5 block'>{f.note}</span>
												</span>
												<DownloadSimpleIcon size={18} className='mt-0.5 shrink-0' aria-hidden='true' />
												<span className='sr-only'>Download</span>
											</span>
										</a>
									</li>
								))}
							</ul>
						</Sub>
					</Section>

					<Section id='social' title='Cards and video' lead='Each kind of post has its own look, so a reader can tell news from a greeting before reading a word.'>
						<ul className='grid gap-x-4 gap-y-8 sm:grid-cols-2 xl:grid-cols-4'>
							{CARDS.map((c) => (
								<li key={c.src}>
									<Image src={c.src} alt={c.alt} width={800} height={800} sizes='(min-width: 1280px) 16rem, (min-width: 640px) 45vw, 92vw' className='h-auto w-full rounded-2xl' />
									<h3 className='mt-4 font-title text-[1rem] font-extrabold tracking-[-0.02em]'>{c.title}</h3>
									<p className='mt-1 text-[0.875rem] leading-[1.6] text-[var(--ink-2)]'>{c.body}</p>
								</li>
							))}
						</ul>
						<Sub title='Sizes' note='In pixels, width first.'>
							<ul className='border-t border-[var(--rule)]'>
								{FORMATS.map(([use, size, note]) => (
									<li key={use} className='grid gap-x-8 gap-y-1 border-b border-[var(--rule)] py-4 sm:grid-cols-[8rem_8rem_minmax(0,1fr)]'>
										<span className='font-title text-[0.9375rem] font-bold'>{use}</span>
										<span className='num text-[0.875rem] text-[var(--ink)]'>{size}</span>
										<span className='text-[0.875rem] leading-[1.6] text-[var(--ink-2)]'>{note}</span>
									</li>
								))}
							</ul>
						</Sub>
						<Sub title='Colors outside the sites' note='Fixed values for posts, slides and print. On a site, use the names in the next section instead.'>
							<ul className='grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6'>
								{FIXED.map(([name, hex, use]) => (
									<li key={name} className='overflow-hidden rounded-[1.25rem] border border-[var(--rule)]'>
										<span className='block h-20 border-b border-[var(--rule)]' style={{ background: hex }} aria-hidden='true' />
										<div className='p-4'>
											<p className='font-title text-[0.9375rem] font-bold'>{name}</p>
											<Copy text={hex} className='mt-1' />
											<p className='num text-[0.75rem] leading-[1.6] text-[var(--ink-3)]'>RGB {[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')}</p>
											<p className='mt-2 text-[0.8125rem] leading-[1.5] text-[var(--ink-2)]'>{use}</p>
										</div>
									</li>
								))}
							</ul>
						</Sub>
					</Section>

					<Section
						id='color'
						title='Color'
						lead='Use a color by its name and the dark theme follows on its own. Each swatch shows the light theme on the left and the dark on the right. Ratios are the contrast against the page.'
					>
						{COLOURS.map((group) => (
							<Sub key={group.title} title={group.title} note={group.note}>
								<ul className={`grid gap-4 min-[30rem]:grid-cols-2 ${group.tokens.length === 5 ? 'lg:grid-cols-3 xl:grid-cols-5' : group.tokens.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'}`}>
									{group.tokens.map(([name, use]) => (
										<Swatch key={name} name={name} use={use} text={group.text} />
									))}
								</ul>
							</Sub>
						))}
						<Sub title='Status' note='One color for each stage of a measure, in the order it travels. A badge always carries its word.'>
							<ul className='overflow-hidden rounded-[1.25rem] border border-[var(--rule)]'>
								{BADGES.map(([tone, label, meaning]) => (
									<li key={tone} className='grid items-center gap-x-6 gap-y-2 border-b border-[var(--rule-soft)] px-5 py-3.5 last:border-b-0 sm:grid-cols-[10rem_minmax(0,1fr)_auto]'>
										<span>
											<span className={`badge badge-${tone}`}>{label}</span>
										</span>
										<span className='text-[0.875rem] text-[var(--ink-2)]'>{meaning}</span>
										<Copy text={`badge badge-${tone}`} />
									</li>
								))}
							</ul>
						</Sub>
					</Section>

					<Section
						id='grounds'
						title='Grounds'
						lead='A ground changes what the color names mean inside it. The same heading, paragraph and buttons sit in all four below, and nothing in them was restyled.'
					>
						<div className='grid gap-4 md:grid-cols-2'>
							{GROUNDS.map((g) => (
								<figure key={g.name} className='flex flex-col overflow-hidden rounded-[1.25rem] border border-[var(--rule)]'>
									<div className={`flex-1 p-7 ${g.className}`}>
										<p className='bb-label'>{g.name}</p>
										<p className='mt-4 font-title text-[1.5rem] font-extrabold leading-tight tracking-[-0.03em] text-[var(--ink)]'>The region’s budget, line by line</p>
										<p className='mt-2 text-[0.875rem] leading-[1.6] text-[var(--ink-2)]'>What each ministry asked for, what it got, and where the document says so.</p>
										<div className='mt-5 flex flex-wrap gap-3'>
											<span className='bb-btn bb-btn-solid'>Open</span>
											<span className='bb-btn bb-btn-ghost'>Source</span>
										</div>
									</div>
									<figcaption className='border-t border-[var(--rule)] bg-[var(--paper-2)] px-5 py-3'>
										<p className='mb-1 text-[0.8125rem] text-[var(--ink-3)]'>{g.use}</p>
										<Copy text={g.code} />
									</figcaption>
								</figure>
							))}
						</div>
					</Section>

					<Section id='type' title='Type' lead='Two families. Outfit is for what you look at: headings, labels, buttons and figures. DM Sans is for what you read.'>
						<div className='grid gap-4 sm:grid-cols-2'>
							<div className='rounded-[1.25rem] border border-[var(--rule)] p-6'>
								<p className='font-title text-[4.5rem] font-extrabold leading-none tracking-[-0.04em]'>Aa</p>
								<p className='mt-4 font-title text-[1.0625rem] font-extrabold'>Outfit</p>
								<p className='mt-1 font-title text-[0.9375rem] leading-[1.6] text-[var(--ink-3)]'>ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz ₱0123456789</p>
								<div className='mt-4'>
									<Copy text='font-family: var(--font-display)' />
								</div>
							</div>
							<div className='rounded-[1.25rem] border border-[var(--rule)] p-6'>
								<p className='text-[4.5rem] leading-none tracking-[-0.03em]'>Aa</p>
								<p className='mt-4 text-[1.0625rem] font-bold'>DM Sans</p>
								<p className='mt-1 text-[0.9375rem] leading-[1.6] text-[var(--ink-3)]'>ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz ₱0123456789</p>
								<div className='mt-4'>
									<Copy text='font-family: var(--font-body)' />
								</div>
							</div>
						</div>
						{TYPE.map((group) => (
							<Sub key={group.group} title={group.group} note={group.note}>
								<ul className='border-t border-[var(--rule)]'>
									{group.steps.map((step) => (
										<li key={step.name} className='grid gap-x-10 gap-y-4 border-b border-[var(--rule)] py-6 xl:grid-cols-[minmax(0,1fr)_19rem] xl:items-start'>
											<div className={`${step.name} min-w-0 break-words ${group.group === 'Reading' ? '[font-family:var(--font-body)]' : ''}`}>{step.sample}</div>
											<div className='min-w-0'>
												<Copy text={step.name} className='font-semibold' />
												<p className='mt-1 text-[0.8125rem] leading-[1.5] text-[var(--ink-2)]'>{step.use}</p>
												<dl className='mt-2 flex flex-wrap gap-x-4 gap-y-0.5 text-[0.75rem] leading-[1.5] text-[var(--ink-3)]'>
													{spec(step.name).map(([k, v]) => (
														<div key={k} className='flex gap-1.5'>
															<dt>{k}</dt>
															<dd className='num min-w-0 break-words text-[var(--ink-2)]'>{v}</dd>
														</div>
													))}
												</dl>
											</div>
										</li>
									))}
								</ul>
							</Sub>
						))}
						<p className='text-[0.8125rem] leading-[1.6] text-[var(--ink-3)]'>
							Sizes are in rem, and a wide screen sets the root at 93.75%, so type and spacing step down together. These classes outrank Tailwind’s: text-sm will not
							resize a label. To vary one, add a modifier to the shared stylesheet.
						</p>
					</Section>

					<Section id='layout' title='Layout' lead='One page width, one beat between sections, and six habits that hold on every page.'>
						<ul className='grid gap-4 sm:grid-cols-2 xl:grid-cols-3'>
							{LAYOUT_RULES.map((r) => (
								<li key={r.title} className='flex flex-col overflow-hidden rounded-[1.25rem] border border-[var(--rule)]'>
									<span aria-hidden='true' className='flex h-36 items-center bg-[var(--paper-2)] px-8'>
										{r.art}
									</span>
									<div className='border-t border-[var(--rule)] p-5'>
										<h3 className='font-title text-[1rem] font-extrabold tracking-[-0.02em]'>{r.title}</h3>
										<p className='mt-1.5 text-[0.84375rem] leading-[1.6] text-[var(--ink-2)]'>{r.body}</p>
									</div>
								</li>
							))}
						</ul>
						<div className='grid gap-10 xl:grid-cols-2'>
							<Sub title='Measures'>
								<dl className='border-t border-[var(--rule)]'>
									{[
										['bb-container', `${token('bb-page-width').light} wide, 96rem on screens past 1,440 pixels`],
										['bb-section', `${rule('bb-section')['padding-block']} above and below`],
										['bb-measure', `${rule('bb-measure')['max-width']} for running text, about 68 letters a line`],
										['bb-head-gap', `${rule('bb-head-gap')['margin-bottom']} from a heading to its block`],
									].map(([name, value]) => (
										<div key={name} className='grid gap-x-6 gap-y-1 border-b border-[var(--rule)] py-3 sm:grid-cols-[9rem_minmax(0,1fr)]'>
											<dt>
												<Copy text={name!} className='font-semibold' />
											</dt>
											<dd className='text-[0.8125rem] leading-[1.6] text-[var(--ink-2)]'>{value}</dd>
										</div>
									))}
								</dl>
							</Sub>
							<Sub title='Corners'>
								<ul className='grid grid-cols-2 gap-4 sm:grid-cols-4 xl:grid-cols-2 2xl:grid-cols-4'>
									{CORNERS.map(([name, radius, use]) => (
										<li key={name}>
											<span aria-hidden='true' className='block h-16 border border-[var(--ink-mute)] bg-[var(--paper-2)]' style={{ borderRadius: radius }} />
											<Copy text={name} className='mt-3 font-semibold' />
											<p className='mt-0.5 text-[0.78125rem] leading-[1.5] text-[var(--ink-3)]'>{use}</p>
										</li>
									))}
								</ul>
							</Sub>
						</div>
					</Section>

					<Section id='icons' title='Icons' lead='Phosphor, and only Phosphor. An icon stands beside a word. It does not replace one, except for search, close and menu.'>
						<ul className='grid grid-cols-3 gap-px overflow-hidden rounded-[1.25rem] border border-[var(--rule)] bg-[var(--rule)] sm:grid-cols-5 xl:grid-cols-7'>
							{ICONS.map(([label, Glyph]) => (
								<li key={label} className='flex flex-col items-center gap-3 bg-[var(--paper)] px-2 py-6 text-center'>
									<Glyph size={28} weight='duotone' className='text-[var(--accent)]' aria-hidden='true' />
									<span className='text-[0.78125rem] text-[var(--ink-2)]'>{label}</span>
								</li>
							))}
						</ul>
						<div className='grid gap-4 sm:grid-cols-3'>
							<Sample code="size={14} weight='bold'" note='Small, inside buttons and links' className='justify-center'>
								<ArrowRightIcon size={14} weight='bold' aria-hidden='true' />
								<DownloadSimpleIcon size={14} weight='bold' aria-hidden='true' />
								<MagnifyingGlassIcon size={14} weight='bold' aria-hidden='true' />
							</Sample>
							<Sample code="size={24} weight='duotone'" note='On a soft tile, naming a subject' className='justify-center'>
								<span className={ICON_TILE}>
									<ScrollIcon size={24} weight='duotone' aria-hidden='true' />
								</span>
								<span className={ICON_TILE}>
									<CoinsIcon size={24} weight='duotone' aria-hidden='true' />
								</span>
							</Sample>
							<Sample code="size={22} weight='fill'" note='White on a solid disc' className='justify-center'>
								{[UsersThreeIcon, MapPinIcon].map((Glyph, i) => (
									<span key={i} className='grid size-11 place-items-center rounded-full bg-[#8a2418] text-white'>
										<Glyph size={22} weight='fill' aria-hidden='true' />
									</span>
								))}
							</Sample>
						</div>
					</Section>

					<Section id='buttons' title='Buttons and links' lead='One crimson button to a screen. Everything else is dark, outlined or a plain link.'>
						<div className='grid gap-4 sm:grid-cols-2'>
							<Sample code='bb-btn bb-btn-accent' note='The one thing most wanted from the reader'>
								<button type='button' className='bb-btn bb-btn-accent'>
									Contribute
								</button>
							</Sample>
							<Sample code='bb-btn bb-btn-solid' note='The main action of a section'>
								<button type='button' className='bb-btn bb-btn-solid'>
									Read the act <ArrowRightIcon size={13} weight='bold' aria-hidden='true' />
								</button>
							</Sample>
							<Sample code='bb-btn bb-btn-ghost' note='The second choice beside it'>
								<button type='button' className='bb-btn bb-btn-ghost'>
									<DownloadSimpleIcon size={13} weight='bold' aria-hidden='true' /> Download
								</button>
							</Sample>
							<Sample code='bb-btn bb-btn-brass' note='On a crimson or night ground only' className='bb-ground'>
								<button type='button' className='bb-btn bb-btn-brass'>
									Send a correction
								</button>
							</Sample>
							<Sample code='rule-link' note='A link inside a sentence or a table'>
								<p className='text-[0.9375rem] leading-[1.6] text-[var(--ink-2)]'>
									Set out in the{' '}
									<a href='#buttons' className='rule-link'>
										Bangsamoro Organic Law
									</a>
									, signed in 2018.
								</p>
							</Sample>
							<Sample code='ml-auto flex w-fit items-center gap-1.5' note='The link that closes a section, ranged right'>
								<a href='#buttons' className='ml-auto flex w-fit items-center gap-1.5 text-[0.875rem] font-semibold text-[var(--ink-2)] transition hover:text-[var(--accent)]'>
									All 93 acts <ArrowRightIcon size={14} weight='bold' aria-hidden='true' />
								</a>
							</Sample>
						</div>
						<Sub title='In dense tools' note='The admin and the legislation register use a quieter set, sized for rows of controls.'>
							<Sample code='btn btn-solid · btn btn-quiet · btn btn-accent'>
								<button type='button' className='btn btn-solid'>
									Save
								</button>
								<button type='button' className='btn btn-quiet'>
									Cancel
								</button>
								<button type='button' className='btn btn-accent'>
									Publish
								</button>
							</Sample>
						</Sub>
					</Section>

					<Section id='controls' title='Filters and fields' lead='Every list filters with the same few controls, in the same order: search first, then selects, then chips.'>
						<div className='grid gap-4'>
							<Sample code='<SearchField /> <Select />' note='From @betterbarmm/editorial. The list is drawn by the site, so it keeps the page’s colors. Every item is semibold; the picked one has a check.'>
								<FieldsDemo />
							</Sample>
							<Sample code='seg · seg-tab · seg-count' note='Tabs: views of one thing, exactly one at a time'>
								<TabsDemo />
							</Sample>
							<Sample code='chip !rounded-full !px-3.5 aria-pressed:!border-[#8a2418] aria-pressed:!bg-[#8a2418] aria-pressed:!text-white' note='Chips: narrowing one list. Say which are on with aria-pressed.'>
								<ChipsDemo />
							</Sample>
							<Sample code='field' note='A form’s own inputs'>
								<label className='block w-full max-w-md'>
									<span className='label'>Your email</span>
									<input type='email' className='field mt-2' placeholder='name@example.com' autoComplete='off' />
								</label>
							</Sample>
						</div>
					</Section>

					<Section id='records' title='Records' lead='The same record reads as a card when there are a few, and as a row when there are many.'>
						<div className='grid gap-4 xl:grid-cols-[20rem_minmax(0,1fr)]'>
							<div className='min-w-0'>
								<a href='#records' className={CARD}>
									<span className='flex flex-1 flex-col p-6'>
										<span className='flex items-start justify-between'>
											<span className={ICON_TILE}>
												<ScrollIcon size={24} weight='duotone' aria-hidden='true' />
											</span>
											<span className={BADGE}>93 acts</span>
										</span>
										<span className='mt-6 text-[1.0625rem] font-extrabold leading-snug tracking-[-0.02em]'>Legislation</span>
										<span className='mt-2 text-[0.875rem] leading-[1.65] text-[var(--ink-2)]'>Every bill, resolution and act of the Bangsamoro Parliament, and where each one stands.</span>
									</span>
									<span className={CARD_FOOT}>
										Open <ArrowRightIcon size={14} weight='bold' aria-hidden='true' />
									</span>
								</a>
								<p className='mt-3 text-[0.8125rem] leading-[1.5] text-[var(--ink-3)]'>A card: thin edge, lifts a little on hover, and its foot says where it goes.</p>
								<Copy text='CARD, CARD_FOOT, ICON_TILE, BADGE' className='mt-1' />
							</div>
							<div className='min-w-0'>
								<ul className='overflow-hidden rounded-[1.25rem] border border-[var(--rule)]'>
									{(
										[
											['An act naming the bridge at the river mouth', 'Bill 12 · 4 December 2026', 'file', 'Filed'],
											['An act setting library hours in every municipality', 'Bill 9 · 24 November 2026', 'committee', 'In committee'],
											['An act on lighting for public markets', 'Bill 2 · 3 November 2026', 'done', 'Signed into law'],
										] as const
									).map(([title, meta, tone, status]) => (
										<li key={title}>
											<a href='#records' className='row grid gap-x-6 gap-y-2 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start'>
												<span className='min-w-0'>
													<span className='item-title font-title block'>{title}</span>
													<span className='meta mt-1 block'>{meta}</span>
												</span>
												<span>
													<span className={`badge badge-${tone}`}>{status}</span>
												</span>
											</a>
										</li>
									))}
								</ul>
								<p className='mt-3 text-[0.8125rem] leading-[1.5] text-[var(--ink-3)]'>A row: one hairline between records and a tint on hover. These bills are made up.</p>
								<Copy text='row · item-title font-title · meta · badge' className='mt-1' />
							</div>
						</div>
						<div className='grid gap-4 xl:grid-cols-2'>
							<Sub title='Tables' note='Names on the left and figures on the right, in digits of one width. These offices and figures are made up.'>
								<div className='overflow-x-auto'>
									<table className='w-full min-w-[20rem] border-t border-[var(--rule)] text-[0.875rem]'>
										<thead>
											<tr className='border-b border-[var(--rule)]'>
												<th scope='col' className='label py-3 text-left'>
													Office
												</th>
												<th scope='col' className='label py-3 text-right'>
													Budget
												</th>
												<th scope='col' className='label py-3 text-right'>
													Share
												</th>
											</tr>
										</thead>
										<tbody>
											{[
												['First office', '₱32,480,000', '74%'],
												['Second office', '₱9,750,000', '22%'],
												['Third office', '₱1,810,500', '4%'],
											].map(([office, budget, share]) => (
												<tr key={office} className='border-b border-[var(--rule-soft)]'>
													<th scope='row' className='py-3 text-left font-semibold'>
														{office}
													</th>
													<td className='num py-3 text-right'>{budget}</td>
													<td className='num py-3 text-right text-[var(--ink-3)]'>{share}</td>
												</tr>
											))}
										</tbody>
									</table>
								</div>
							</Sub>
							<Sub title='Waiting' note='Grey blocks the size of what is coming, so nothing jumps when it arrives. Never the word “Loading”.'>
								<div className='border-t border-[var(--rule)]'>
									<RowsSkeleton rows={3} />
								</div>
								<Copy text='<RowsSkeleton rows={3} />' className='mt-3' />
							</Sub>
						</div>
						<Sub title='A caveat' note='For the one thing a reader must know before trusting the page.'>
							<div className='flex flex-col gap-4 border-l-4 border-[var(--accent)] bg-[var(--accent-soft)] p-6 sm:flex-row'>
								<WarningCircleIcon size={28} weight='duotone' className='shrink-0 text-[var(--accent)]' aria-hidden='true' />
								<div>
									<p className='font-title text-[1.0625rem] font-extrabold tracking-[-0.02em]'>Independent, not an official source.</p>
									<p className='mt-1 text-[0.875rem] leading-[1.65] text-[var(--ink-2)]'>Where a page and the document it came from differ, the document is right.</p>
								</div>
							</div>
						</Sub>
					</Section>

					<Section id='ornament' title='Ornament' lead='Four motifs, all from the region’s carving and cloth. Use one to a page, behind the words, and keep it faint.'>
						<div className='grid gap-4 md:grid-cols-2'>
							<Sample code='<OkirRule />' note='Okir: a carved line between two sections that both matter' className='min-h-44'>
								<OkirRule className='w-full' />
							</Sample>
							<Sample code='<OkirCorner position="top-left" />' note='Okir corners: on the one panel that carries weight' className='relative min-h-44'>
								<OkirCorner position='top-left' className='m-3' />
								<OkirCorner position='top-right' className='m-3' />
								<OkirCorner position='bottom-right' className='m-3' />
								<OkirCorner position='bottom-left' className='m-3' />
							</Sample>
							<Sample code='bb-lattice' note='Pis siyabit, the Tausug head-cloth: woven into a ground' className='bb-lattice min-h-44'>
								<span className='sr-only'>Nested diamonds</span>
							</Sample>
							<Sample code='bb-weave' note='Malong weave: a seam along a header’s edge' className='min-h-44'>
								<span className='bb-weave block w-full' />
							</Sample>
						</div>
					</Section>

					<Section id='motion' title='Motion' lead='Motion answers the reader or shows that something arrived. Press play to see each curve.'>
						<ul className='grid gap-4 md:grid-cols-3'>
							{EASES.map(([name, use]) => {
								const curve = token(name).light
								return (
									<li key={name} className='rounded-[1.25rem] border border-[var(--rule)] p-5'>
										<EaseDemo curve={curve} name={name} />
										<Copy text={`var(--${name})`} className='mt-5 font-semibold' />
										<p className='mt-1 text-[0.8125rem] leading-[1.5] text-[var(--ink-2)]'>{use}</p>
										<p className='num mt-1 text-[0.75rem] leading-[1.5] text-[var(--ink-3)]'>{curve}</p>
									</li>
								)
							})}
						</ul>
						<ul className='grid gap-x-8 gap-y-2 text-[0.875rem] leading-[1.6] text-[var(--ink-2)] sm:grid-cols-2'>
							<li>Sections and pages fade in. They do not slide, and on a phone they do not move at all.</li>
							<li>No endless movement on large photographs on a phone. It has crashed Safari.</li>
							<li>No blur behind anything repeated down a page.</li>
							<li>A hover changes color, or lifts a card by 2 pixels.</li>
						</ul>
					</Section>

					<Section id='writing' title='Writing' lead='Plain words, short sentences, and the record’s own figures. Write for someone who has never read a bill.'>
						<Pairs items={WRITING} />
					</Section>

					<Section id='access' title='Access' lead='These pages are public records. They have to work for everyone, on any phone.'>
						<ul className='grid gap-x-10 gap-y-7 sm:grid-cols-2 xl:grid-cols-3'>
							{ACCESS.map((a) => (
								<li key={a.title}>
									<h3 className='font-title text-[1rem] font-extrabold tracking-[-0.02em]'>{a.title}</h3>
									<p className='mt-1.5 text-[0.875rem] leading-[1.65] text-[var(--ink-2)]'>{a.body}</p>
								</li>
							))}
						</ul>
					</Section>
				</div>
			</div>
		</main>
	)
}
