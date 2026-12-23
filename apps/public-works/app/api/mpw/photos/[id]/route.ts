import { mpwById } from '../../../../_lib/mpw'

/* A project's newest photos from E-BARMM. Its links are signed for 10 minutes, so they are fetched when a card opens,
   never stored, and kept for 5 minutes at most. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
	const p = mpwById.get((await params).id)
	if (!p?.photos) return Response.json([])
	try {
		const r = await fetch(`https://e-barmm.com/api/v1/public/projects/${p.uuid}/media?limit=200`, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; betterbarmm)' }, next: { revalidate: 300 } })
		const items = ((await r.json()).items ?? []) as { media_type: string; thumbnail_url?: string; download_url?: string; captured_at?: string; phase?: string }[]
		const n = Math.min(48, Math.max(1, Number(new URL(request.url).searchParams.get('n')) || 8))
		const photos = items
			.filter((i) => i.media_type === 'photo' && i.thumbnail_url)
			.sort((a, b) => (b.captured_at ?? '').localeCompare(a.captured_at ?? ''))
			.slice(0, n)
			.map((i) => ({ src: i.thumbnail_url!, full: i.download_url ?? i.thumbnail_url!, at: i.captured_at?.slice(0, 10) ?? null, phase: i.phase ?? null }))
		return Response.json(photos, { headers: { 'cache-control': 'public, max-age=300' } })
	} catch {
		return Response.json([])
	}
}
