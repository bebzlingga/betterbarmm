import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
	// Checked by .github/workflows/check-types.yml instead: it was half of each Vercel build. A build anywhere else still checks.
	typescript: { ignoreBuildErrors: Boolean(process.env.VERCEL) },
	transpilePackages: [
		'@betterbarmm/ui',
		'@betterbarmm/editorial',
		'@betterbarmm/lgu-data',
		'@betterbarmm/ai',
		'@betterbarmm/travel-data',
		'@betterbarmm/budget-data',
		'@betterbarmm/schemas',
	],
	experimental: {
		externalDir: true,
	},
	// Old addresses of renamed pages: "The two codes" became the Governance
	// Code page, and the URLs now say what is on them.
	async redirects() {
		return [
			{ source: '/two-codes', destination: '/governance-code', permanent: true },
			// Pagagawan is filed as Datu Montawal, the name its governments use (MMAA 152, 2003); old links follow it.
			{ source: '/maguindanao-del-sur/pagagawan/:rest*', destination: '/maguindanao-del-sur/datu-montawal/:rest*', permanent: true },
			{ source: '/stats', destination: '/finances', permanent: true },
			{ source: '/spending', destination: '/regional-budget', permanent: true },
			{ source: '/how-it-works', destination: '/what-each-level-does', permanent: true },
		]
	},
	/* The ordinance PDFs (170 MB and growing) are served as static files. The assistant's disk reads made the tracer
	   copy them into its function, close to Vercel's 250 MB; the ordinance pages look for a PDF only while building. */
	outputFileTracingExcludes: {
		'/api/ask': ['./public/**'],
		'/ordinances/*': ['./public/**'],
	},
}

export default nextConfig
