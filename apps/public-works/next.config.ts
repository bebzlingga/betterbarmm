import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
	// Checked by .github/workflows/check-types.yml instead: it was half of each Vercel build. A build anywhere else still checks.
	typescript: { ignoreBuildErrors: Boolean(process.env.VERCEL) },
	transpilePackages: ['@betterbarmm/ui', '@betterbarmm/editorial', '@betterbarmm/ai', '@betterbarmm/lgu-data', '@betterbarmm/travel-data', '@betterbarmm/budget-data', '@betterbarmm/schemas', '@betterbarmm/map'],
	experimental: {
		externalDir: true,
	},
	// The Acts and the PhilGEPS notices are read from disk on the server rather
	// than bundled, so the files are traced into the deployment by hand.
	// The Acts' lists became a view of the projects page; the query (area, q) carries over.
	async redirects() {
		return [{ source: '/budget', destination: '/?view=acts', permanent: true }]
	},
	outputFileTracingIncludes: {
		'/**': ['../../datasets/procurement/philgeps.json', '../../datasets/budget/BAA*_budget.json', '../../datasets/public-works/*.json'],
	},
}

export default nextConfig
