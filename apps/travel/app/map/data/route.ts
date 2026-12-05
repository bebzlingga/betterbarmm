import { mapData } from '../map-data'

/** The map's places and landmark models, fetched by the map dialog the first time it opens: built once, at build time. */
export const dynamic = 'force-static'

export function GET() {
	return Response.json(mapData())
}
