import { createPublicClient } from './index'

/* The estate's own analytics, as the Analytics page reads them: counts only, from
   the `analytics_report` function in migrations/0008_analytics.sql. */

export type Tally = { name: string; views: number; visitors: number }

export type AnalyticsReport = {
	days: number
	/** When counting began. */
	since: string | null
	totals: { views: number; visitors: number; sessions: number; seconds: number | null; pages: number }
	previous: { views: number; visitors: number; sessions: number }
	sessionStats: { bounced: number; multiWorkspace: number; perSession: number | null }
	now: { sessions: number; views: number }
	daily: { day: string; views: number; visitors: number }[]
	workspaces: { workspace: string; views: number; visitors: number; sessions: number; seconds: number | null; pages: number }[]
	pages: { workspace: string; path: string; title: string; views: number; visitors: number; seconds: number | null }[]
	entries: { workspace: string; path: string; sessions: number; bounced: number }[]
	exits: { workspace: string; path: string; sessions: number }[]
	sources: { host: string; sessions: number }[]
	moves: { from: string; to: string; views: number }[]
	countries: { country: string; views: number; visitors: number }[]
	cities: { city: string; region: string; country: string; views: number; visitors: number }[]
	devices: Tally[]
	browsers: Tally[]
	systems: Tally[]
	languages: Tally[]
	screens: { min: number; views: number }[]
	hours: { hour: number; views: number }[]
	weekdays: { day: number; views: number }[]
}

/**
 * The report for the last `days` days, the whole estate or one workspace. Null while
 * the project's keys are not configured or the migration has not been run, so the
 * page can say counting has not started instead of failing.
 */
export async function getAnalytics(days: number, workspace?: string): Promise<AnalyticsReport | null> {
	const db = createPublicClient()
	if (!db) return null
	const { data, error } = await db.rpc('analytics_report', { p_days: days, p_workspace: workspace ?? null })
	if (error || !data) return null
	return data as AnalyticsReport
}
