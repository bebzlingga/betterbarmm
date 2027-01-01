import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
	// Checked by .github/workflows/check-types.yml instead: it was half of each Vercel build. A build anywhere else still checks.
	typescript: { ignoreBuildErrors: Boolean(process.env.VERCEL) },
	transpilePackages: ['@betterbarmm/ui', '@betterbarmm/editorial', '@betterbarmm/ai', '@betterbarmm/lgu-data', '@betterbarmm/travel-data', '@betterbarmm/budget-data', '@betterbarmm/schemas'],
	experimental: {
		externalDir: true,
	},
	// The bid notices and the facilities are read from disk on the server rather than
	// bundled, so the files are traced into the deployment by hand.
	outputFileTracingIncludes: {
		'/**': ['../../datasets/procurement/philgeps.json', '../../datasets/health/facilities.json', '../../datasets/preparedness/facilities.json'],
	},
	// The facility counts moved town by town, beside each town's people and barangays.
	async redirects() {
		return [
			{ source: '/facilities', destination: '/towns', permanent: true },
			// Pagagawan is filed as Datu Montawal, the name its governments use (MMAA 152, 2003); old links follow it.
			{ source: '/towns/maguindanao-del-sur/pagagawan/:rest*', destination: '/towns/maguindanao-del-sur/datu-montawal/:rest*', permanent: true },
		]
	},
}

export default nextConfig
