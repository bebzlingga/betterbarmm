import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
	// Checked by .github/workflows/check-types.yml instead: it was half of each Vercel build. A build anywhere else still checks.
	typescript: { ignoreBuildErrors: Boolean(process.env.VERCEL) },
	transpilePackages: [
		'@betterbarmm/ui',
		'@betterbarmm/editorial',
		'@betterbarmm/ai',
		'@betterbarmm/lgu-data',
		'@betterbarmm/travel-data',
		'@betterbarmm/budget-data',
		'@betterbarmm/schemas',
	],
	experimental: {
		externalDir: true,
	},
	async redirects() {
		return [
			// What this is, how it was compiled, what each dataset holds, and
			// where it falls short used to be three pages that mostly
			// cross-referenced each other. They are one page now; the old paths
			// are kept so existing links still land.
			{ source: '/data', destination: '/about', permanent: true },
			{ source: '/methodology', destination: '/about', permanent: true },
			// The rulebook and the page on powers and limits restated each other
			// — Question Hour, arrest immunity, the conflict-of-interest bar, the
			// Journal's nominal-voting rule and more appeared on both. They are
			// one page now.
			{ source: '/rules', destination: '/how-parliament-works', permanent: true },
			// And the same again for the two pages beside it. How a bill moves,
			// and what the job of a member is, are questions about the same
			// chamber — asked by the same reader, in the same sitting. Splitting
			// them across three pages meant the calendar, the conflict-of-interest
			// bar and the committee stage were each written out twice.
			{
				source: '/legislative-process',
				destination: '/how-parliament-works#the-bill-path',
				permanent: true,
			},
			{ source: '/what-members-do', destination: '/how-parliament-works#the-job', permanent: true },
			// Two Members' names were misspelt in the election result the roster was first built from; their profile
			// slugs follow the corrected roster names, and the old ones keep landing.
			{ source: '/members/abbas-sulfry/:path*', destination: '/members/abbas-sulffy/:path*', permanent: true },
			{ source: '/members/jover-joe-ganna/:path*', destination: '/members/jover-jo-genna/:path*', permanent: true },
		]
	},
}

export default nextConfig
