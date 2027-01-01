import type { NextConfig } from "next";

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
  // The ballot page became the candidates page. Anything already linking to the
  // old address — a post, a message, someone's bookmark — still lands.
  async redirects() {
    return [
      { source: "/ballot", destination: "/candidates", permanent: true },
      { source: "/about", destination: "/", permanent: false },
    ];
  },
};

export default nextConfig;
