import fs from 'node:fs'
import path from 'node:path'
import type { NextRequest } from 'next/server'
import { query, QueryError, type Row } from '../../../_lib/api-query'
import { catalogue, datasetBySlug } from '../../../_lib/open-data'

/* The public API: read-only, no key, any origin.

     /api/v1                          every table, its columns and where to read it
     /api/v1/<dataset>/<table>?…      its rows, filtered, sorted and paged (see _lib/api-query.ts)

   It serves the same tables /data publishes, from the JSON files scripts/build-open-data.mjs writes before
   every build, so a table added there is in the API with nothing to do here. */

const HEADERS = {
	'Access-Control-Allow-Origin': '*',
	// Data only changes with a deploy, which empties Vercel's cache; a phone asks again after 5 minutes.
	'Cache-Control': 'public, max-age=300, s-maxage=86400',
}
const fail = (status: number, error: string) =>
	Response.json({ error }, { status, headers: { ...HEADERS, 'Cache-Control': 'no-store' } })

/* ponytail: a table is parsed whole and kept in memory, and each query scans it. Fine at 100,000 rows (procurement,
   the largest, is 40 MB of JSON); past a few times that, move the rows to Supabase. */
const loaded = new Map<string, Row[]>()
function rowsOf(dataset: string, table: string) {
	const key = `${dataset}/${table}`
	let rows = loaded.get(key)
	if (!rows) {
		rows = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public/data/files', dataset, `${table}.json`), 'utf8')).rows as Row[]
		loaded.set(key, rows)
	}
	return rows
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ path?: string[] }> }) {
	const { path: parts = [] } = await params
	const { origin, pathname, searchParams } = request.nextUrl

	if (!parts.length)
		return Response.json(
			{
				generatedAt: catalogue.generatedAt,
				documentation: `${origin}/data#api`,
				datasets: catalogue.datasets.map((d) => ({
					slug: d.slug,
					title: d.title,
					summary: d.summary,
					source: d.source,
					licence: d.licence,
					coverage: d.coverage,
					caveats: d.caveats,
					tables: d.tables.map((t) => ({
						slug: t.slug,
						title: t.title,
						description: t.description,
						rowCount: t.rowCount,
						columns: t.columns,
						url: `${origin}/api/v1/${d.slug}/${t.slug}`,
					})),
				})),
			},
			{ headers: HEADERS },
		)

	// Only names in the catalogue ever reach the disk.
	const dataset = datasetBySlug(parts[0])
	const table = dataset?.tables.find((t) => t.slug === parts[1])
	if (!dataset || !table || parts.length !== 2) return fail(404, `No such table. ${origin}/api/v1 lists them all.`)

	try {
		const page = query(rowsOf(dataset.slug, table.slug), table.columns, searchParams)
		const end = page.offset + page.limit
		const next = new URLSearchParams(searchParams)
		next.set('offset', String(end))
		return Response.json(
			{
				dataset: dataset.slug,
				table: table.slug,
				source: dataset.source,
				licence: dataset.licence,
				generatedAt: catalogue.generatedAt,
				total: page.total,
				limit: page.limit,
				offset: page.offset,
				next: end < page.total ? `${origin}${pathname}?${next}` : null,
				rows: page.rows,
			},
			{ headers: HEADERS },
		)
	} catch (error) {
		if (error instanceof QueryError) return fail(400, error.message)
		throw error
	}
}

/** The preflight a browser sends when a caller adds headers of its own. */
export const OPTIONS = () =>
	new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Access-Control-Allow-Headers': '*' } })
