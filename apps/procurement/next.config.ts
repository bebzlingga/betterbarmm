import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
	// Checked by .github/workflows/check-types.yml instead: it was half of each Vercel build. A build anywhere else still checks.
	typescript: { ignoreBuildErrors: Boolean(process.env.VERCEL) },
	transpilePackages: ['@betterbarmm/ui', '@betterbarmm/editorial', '@betterbarmm/ai', '@betterbarmm/lgu-data', '@betterbarmm/travel-data', '@betterbarmm/budget-data', '@betterbarmm/schemas'],
	experimental: {
		externalDir: true,
	},
	// The notices are read from disk on the server rather than bundled, so the
	// file has to be traced into the deployment by hand.
	outputFileTracingIncludes: {
		'/**': ['../../datasets/procurement/philgeps.json', '../../datasets/budget/BAA*_budget.json', '../../datasets/procurement/gppb-blacklist.json'],
	},
}

export default nextConfig
