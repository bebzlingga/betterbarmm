import type { NextRequest } from 'next/server'
import { searchBudget } from '@betterbarmm/budget-data'

/** The search box's answers (budget-finder.tsx): the newest Act, eight rows at most, the same for everyone until the next deploy. */
export function GET(request: NextRequest) {
	const query = (request.nextUrl.searchParams.get('q') ?? '').slice(0, 80)
	return Response.json(searchBudget(query), { headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400' } })
}
