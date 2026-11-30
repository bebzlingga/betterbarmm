import scorecard from '../../../../datasets/development-plan/scorecard.json'

/* ============================================================
   Health against the plan

   The 2nd Bangsamoro Development Plan's health targets, and the
   water and sanitation ones beside them, each next to the latest
   figure published for it (datasets/development-plan/scorecard.json,
   the same record as betterbarmm.com/development-plan). Nothing is
   computed but the reading, made as that page makes it: the latest
   figure against the target for its own year where the plan set one,
   else the last target; a figure that measures something other than
   its target is not read at all.
   ============================================================ */

type Point = { value: number; year: number; source?: string; note?: string | null }
type Target = { low: number; high: number; text: string | null; year: number; source?: string }
type Goal = { low: number; high: number; year: number }
type Indicator = { id: string; area: string; name: string; explain?: string; unit: string; direction: 'up' | 'down'; comparable: boolean; baseline: Point | null; target: Target | null; interim?: Goal[]; latest: Point | null }

const AREAS = new Set(['Health', 'Water, sanitation and electricity'])
const SKIP = new Set(['household-electrification'])

export type Reading = 'past' | 'short' | 'none' | 'not-compared'

export const indicators = (scorecard.indicators as unknown as Indicator[])
	.filter((i) => AREAS.has(i.area) && !SKIP.has(i.id))
	.map((i) => {
		const t = i.target
		const v = i.latest?.value
		// The target the figure is read against: its own year's where the plan set one, else the last, whose printed text goes with it.
		const own = t && i.comparable ? i.interim?.find((g) => g.year === i.latest?.year && g.year !== t.year) : undefined
		const against: (Goal & { text: string | null }) | null = own ? { ...own, text: null } : t ? { low: t.low, high: t.high, year: t.year, text: t.text } : null
		const reading: Reading =
			!against || v == null ? 'none' : !i.comparable ? 'not-compared' : i.direction === 'up' ? (v >= against.low ? 'past' : 'short') : v <= against.high ? 'past' : 'short'
		return { ...i, explain: i.explain ?? null, against, reading }
	})

export type PlanIndicator = (typeof indicators)[number]

export const plan = scorecard.plan as { title: string; url: string; midterm_update: { title: string; url: string }; progress_reports: { title: string; url: string }[] }

/** The report whose results matrix (Table 16) reprints the plan's yearly health targets. */
export const bdr2024 = plan.progress_reports.find((r) => /2024/.test(r.title)) ?? null

/** "41.06" with its unit, as a reader says it. */
export function fmt(i: Pick<Indicator, 'unit'>, v: number) {
	const n = v.toLocaleString('en-PH', { maximumFractionDigits: 2 })
	return i.unit === '%' ? `${n}%` : n
}

/** The unit after the figure, where it is not a percentage. */
export const per = (i: Pick<Indicator, 'unit'>) => (i.unit === '%' ? '' : i.unit)

/** The first link in a source line. */
export const linkOf = (s?: string) => s?.match(/https?:\/\/\S+/)?.[0]?.replace(/[),.]+$/, '') ?? null
