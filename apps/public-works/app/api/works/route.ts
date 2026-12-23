import type { NextRequest } from 'next/server'
import { mpwByAct } from '../../_lib/mpw'
import { searchWorks, worksQuery } from '../../_lib/works'

/* A page of projects for the explorer. */
export function GET(request: NextRequest) {
	const p = request.nextUrl.searchParams
	const found = searchWorks({ ...worksQuery(p), page: Math.max(1, Number(p.get('page')) || 1) })
	// The ministry's tracker's record of each, where it has one.
	const rows = found.rows.map((w) => {
		const t = mpwByAct.get(w.id)
		return { ...w, tracker: t ? { id: t.id, status: t.status, cost: t.cost } : null }
	})
	return Response.json({ ...found, rows })
}
