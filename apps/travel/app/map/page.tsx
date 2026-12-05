import { redirect } from 'next/navigation'

/* The map has no page of its own (user decision): it opens full screen over whatever page is open (map-dialog.tsx, in
   the layout). Old links to /map, and the directory's /map?place= links, land on the home page with the map open. */
export default async function MapPage({ searchParams }: { searchParams: Promise<{ place?: string | string[] }> }) {
	const { place } = await searchParams
	redirect(typeof place === 'string' ? `/?place=${encodeURIComponent(place)}` : '/#map')
}
