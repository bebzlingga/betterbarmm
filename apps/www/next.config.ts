import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
	// Checked by .github/workflows/check-types.yml instead: it was half of each Vercel build. A build anywhere else still checks.
	typescript: { ignoreBuildErrors: Boolean(process.env.VERCEL) },
	transpilePackages: [
		'@betterbarmm/ui',
		'@betterbarmm/editorial',
		'@betterbarmm/lgu-data',
		'@betterbarmm/charts',
		'@betterbarmm/budget-data',
		'@betterbarmm/schemas',
		'@betterbarmm/ai',
		'@betterbarmm/travel-data',
		'@betterbarmm/db',
	],
	experimental: {
		externalDir: true,
	},
	// Places moved to the travel workspace as Travel & Places (user decision); old links follow it there.
	async redirects() {
		return [
			// Incident Watch moved from /accidents to /incidents (user decision); old links follow it.
			{ source: '/accidents', destination: '/incidents', permanent: true },
			// Pagagawan is filed as Datu Montawal, the name its governments use (MMAA 152, 2003); old links follow it.
			{ source: '/directory/lgu/maguindanao-del-sur/pagagawan/:rest*', destination: '/directory/lgu/maguindanao-del-sur/datu-montawal/:rest*', permanent: true },
			{ source: '/services/lgu/maguindanao-del-sur/pagagawan/:rest*', destination: '/services/lgu/maguindanao-del-sur/datu-montawal/:rest*', permanent: true },
			{ source: '/places', destination: 'https://travel.betterbarmm.com', permanent: true },
			// A place's slug only: the photos under /places/ ("…__1.jpg") stay here, and the travel app links to them.
			{ source: '/places/:slug([a-z0-9-]+)', destination: 'https://travel.betterbarmm.com/places/:slug', permanent: true },
		]
	},
	// Pages that read the procurement file from disk on the server.
	outputFileTracingIncludes: {
		'/this-week/**': ['../../datasets/procurement/philgeps.json'],
		'/this-week': ['../../datasets/procurement/philgeps.json'],
		'/api/search': ['../../datasets/procurement/philgeps.json'],
		// The public API's tables, written by scripts/build-open-data.mjs.
		'/api/v1/**': ['./public/data/files/**/*.json'],
		// Explainers written as Markdown in the repo, read from disk.
		'/explainers': ['./app/explainers/articles/**'],
		'/explainers/**': ['./app/explainers/articles/**'],
	},
	/* The assistant reads the explainers and the news weeks through path.join(process.cwd(), …), which the tracer
	   cannot narrow, so it pulled in the whole app folder: public/ alone (maps, data files, photos) took the function
	   past Vercel's 250 MB. Nothing it reads is in public/, which Vercel serves statically anyway. */
	outputFileTracingExcludes: {
		'/api/ask': ['./public/**'],
		'/api/v1/**': ['./public/!(data)/**', './public/data/files/**/*.csv'],
	},
}

export default nextConfig
