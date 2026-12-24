import type { Metadata } from 'next'

/* ============================================================
   A page's metadata

   Each page names its own canonical address and social card. The
   layout cannot: anything it sets is inherited by every page under
   it, which is how every page once told search engines it was the
   home page. Titles go through the layout's "%s — BetterBARMM".
   ============================================================ */

export const SITE = 'https://betterbarmm.com'

/** The site's card, app/opengraph-image.jpg. A page that sets its own social card drops the
    layout's image, so every page names it again. */
export const CARD = { url: '/opengraph-image.jpg', width: 1200, height: 630, alt: 'BetterBARMM: public records, in one place' }

export function pageMeta({
	title,
	description,
	path,
	index = true,
	image = CARD,
}: {
	/** Without the site name; the layout's template adds it. */
	title: string
	description: string
	/** The page's own path, "/about". */
	path: string
	/** False for pages that should not appear in search results. */
	index?: boolean
	/** The page's own social card, where it has one. */
	image?: typeof CARD
}): Metadata {
	return {
		title,
		description,
		alternates: { canonical: path },
		openGraph: { type: 'website', siteName: 'BetterBARMM', locale: 'en_PH', url: path, title: `${title} — BetterBARMM`, description, images: [image] },
		twitter: { card: 'summary_large_image', title: `${title} — BetterBARMM`, description, images: [image.url] },
		...(index ? {} : { robots: { index: false, follow: true } }),
	}
}
