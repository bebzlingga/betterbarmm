/* ============================================================
   How a figure is written, and nothing about any budget

   Its own file so a browser component can write a figure without
   carrying the Acts along (see server.ts).
   ============================================================ */

export { FISCAL_YEARS, LATEST_YEAR, isFiscalYear, yearFrom } from './years'

/* ---- Reading the figures ----------------------------------------------- */

/** The full peso amount, for a table cell or a source line. */
/**
 * A peso figure, to the centavo.
 *
 * Two decimals always, including `.00`. It used to round, which was wrong in
 * the one place it mattered most: the Act appropriates ₱114,077,644,141.90 in
 * total and the rounded figure read ₱114,077,644,142 — ten centavos the Act
 * does not say, printed as the headline of a workspace whose whole claim is
 * that a figure can be checked against the page it came from.
 *
 * Only two amounts in FY 2026 carry centavos, so the cost of this is `.00` on
 * every other figure. That is the right trade: a trailing `.00` tells a reader
 * the figure is exact, where a rounded one silently is not.
 */
export const peso = (amount: number): string =>
	`₱${amount.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

/**
 * The amount as somebody would say it out loud — "₱26.5 billion".
 *
 * Spelled rather than suffixed: "26.5B" is a spreadsheet's way of putting it,
 * and the reader this workspace is for has never had to read one.
 */
export function pesoShort(amount: number): string {
	const [figure, unit] = scaled(amount)
	return unit ? `₱${figure} ${unit}` : peso(amount)
}

/** The same, short enough for an axis or a chip: "₱ 26.5B".
 *
 * The space after the sign is a non-breaking one (user decision): it is there
 * to separate the mark from the figure, and a chart label or a stat tile that
 * wrapped a lone ₱ onto its own line would be worse than no space at all. */
export function pesoTight(amount: number): string {
	const [figure, unit] = scaled(amount)
	return unit ? `₱ ${figure}${unit[0]!.toUpperCase()}` : `₱ ${Math.round(amount)}`
}

/**
 * The figure and the unit to say it in.
 *
 * A tenth of a billion is ₱100 million, so billions always keep their decimal
 * — "₱114.1 billion" and never "₱114 billion". A tenth of a million is ₱100,000
 * and stops mattering once the figure is in the hundreds, so millions drop it
 * there: "₱958 million", not "₱958.4 million". Precision follows the unit
 * rather than the size of the number, which is what stops the same amount
 * reading two different ways in two places on one page.
 */
function scaled(amount: number): [string, '' | 'billion' | 'million' | 'thousand'] {
	const abs = Math.abs(amount)
	if (abs >= 1_000_000_000) return [fixed(amount / 1_000_000_000, 1), 'billion']
	if (abs >= 1_000_000) return [fixed(amount / 1_000_000, abs >= 100_000_000 ? 0 : 1), 'million']
	if (abs >= 1_000) return [fixed(amount / 1_000, 0), 'thousand']
	return ['', '']
}

const fixed = (value: number, digits: number) => value.toFixed(digits).replace(/\.0$/, '')

/**
 * A rule's text, split so its amounts can be set apart from its words.
 *
 * The Act writes every amount twice — "Four Hundred Eighty Million Pesos
 * (₱480,000,000.00)" — and a reader scanning a page of provisions is looking
 * for the second one. Only the numeral is marked: bolding the spelled-out half
 * as well would leave most of the sentence bold and mark nothing.
 *
 * Amounts only (user decision), which is a peso mark and the digits behind it.
 * A percentage, a deadline in days and a section number are all numbers too,
 * and marking those put weight on half the sentence and lost the money in it.
 *
 * The mark is not always ₱. Across the seven Acts the provisions write it ₱ 709
 * times, as a bare P 521 times and as PhP 21 — the earlier Acts mostly use the
 * letter — so matching the sign alone left two fifths of the money unmarked.
 *
 * The digits are not always grouped cleanly either: the Act prints figures like
 * "P 4, 238, 704, 833.54" with a space after each comma, and a pattern that
 * stopped at the first space bolded "P 4," and left the rest as prose. Groups
 * may carry that space; a bare P must start at a word boundary, so a code or a
 * word ending in P is not mistaken for money.
 */
const AMOUNT = /((?:₱|\bP(?:[Hh][Pp])?)\s?\d+(?:,\s?\d{3})*(?:\.\d+)?)/
const AMOUNT_ONLY = new RegExp(`^${AMOUNT.source}$`)

export const splitAmounts = (text: string): { text: string; amount: boolean }[] =>
	text
		.split(new RegExp(AMOUNT.source, 'g'))
		.filter((part) => part !== '')
		.map((part) => ({ text: part, amount: AMOUNT_ONLY.test(part) }))

export const formatNumber = (value: number): string => value.toLocaleString('en-PH')

/** A share of the whole. One decimal, because a tenth of this budget is ₱114M. */
export const percent = (value: number, digits = 1): string =>
	`${value.toFixed(digits).replace(/\.0$/, '')}%`

/** The three expense classes, in the order the Act prints them. */
export const EXPENSE_CLASSES = [
	{
		key: 'personnel_services' as const,
		short: 'PS',
		label: 'Personnel Services',
		plain: 'Salaries and benefits of the people who work for the region.',
		tone: 'var(--exp-ps)',
	},
	{
		key: 'mooe' as const,
		short: 'MOOE',
		label: 'Maintenance and Other Operating Expenses',
		plain: 'Running everything day to day — supplies, fuel, utilities, training, grants.',
		tone: 'var(--exp-mooe)',
	},
	{
		key: 'capital_outlays' as const,
		short: 'CO',
		label: 'Capital Outlays',
		plain: 'Things that outlast the year — roads, buildings, equipment, vehicles.',
		tone: 'var(--exp-co)',
	},
]
