import { paper } from '../../_lib/news'

/* The paper the news dialog opens (news-dialog.tsx), built with the site from datasets/news. */
export const dynamic = 'force-static'

export function GET() {
	return Response.json(paper())
}
