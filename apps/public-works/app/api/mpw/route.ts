import type { NextRequest } from 'next/server'
import { mpwQuery, searchMpw } from '../../_lib/mpw'

/* A page of the ministry's projects for the explorer. */
export function GET(request: NextRequest) {
	const p = request.nextUrl.searchParams
	return Response.json(searchMpw({ ...mpwQuery(p), page: Math.max(1, Number(p.get('page')) || 1) }))
}
