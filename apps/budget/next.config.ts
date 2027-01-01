import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
	// Checked by .github/workflows/check-types.yml instead: it was half of each Vercel build. A build anywhere else still checks.
	typescript: { ignoreBuildErrors: Boolean(process.env.VERCEL) },
	transpilePackages: [
		'@betterbarmm/ui',
		'@betterbarmm/editorial',
		'@betterbarmm/budget-data',
		'@betterbarmm/schemas',
		'@betterbarmm/ai',
		'@betterbarmm/lgu-data',
		'@betterbarmm/travel-data',
	],
	experimental: {
		externalDir: true,
	},
}

export default nextConfig
