import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
	/* config options here */
	outputFileTracingRoot: '/Users/kevinmeder/prediction-market-dashboard',
	// Configure Turbopack to handle server-only Node.js modules
	turbopack: {
		resolveExtensions: ['.js', '.jsx', '.ts', '.tsx'],
		resolveAlias: {
			// Mark Node.js modules as external for client builds
		},
	},
};

export default nextConfig;
