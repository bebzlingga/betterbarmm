import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
	transpilePackages: ['@betterbarmm/ui', '@betterbarmm/editorial', '@betterbarmm/ai', '@betterbarmm/lgu-data', '@betterbarmm/travel-data', '@betterbarmm/budget-data', '@betterbarmm/schemas', '@betterbarmm/db'],
	experimental: {
		externalDir: true,
		// A grievance carries up to 3 photos through the filing action; the default is 1 MB.
		serverActions: { bodySizeLimit: '16mb' },
	},
}

export default nextConfig
