import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
	// Checked by .github/workflows/check-types.yml instead: it was half of each Vercel build. A build anywhere else still checks.
	typescript: { ignoreBuildErrors: Boolean(process.env.VERCEL) },
	transpilePackages: ['@betterbarmm/ui', '@betterbarmm/db'],
	experimental: {
		externalDir: true,
		// Social posts carry a photo through a server action; the default is 1 MB.
		serverActions: { bodySizeLimit: '10mb' },
	},
}

export default nextConfig
