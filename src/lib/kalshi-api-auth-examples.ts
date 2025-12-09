/**
 * Kalshi API Authentication Examples
 * Demonstrates various authentication methods including API keys
 */

import {
	createKalshiClient,
	createKalshiClientFromEnv,
	getKalshiConfigFromEnv,
	type KalshiApiError,
} from './kalshi-api-client';

// ===================
// Example 1: API Key Authentication from Environment Variables (RECOMMENDED)
// ===================

/**
 * This is the recommended approach for server-side applications
 * Set KALSHI_API_KEY_ID and KALSHI_PRIVATE_KEY in your .env.local file
 */
export async function authenticateWithEnvApiKey() {
	try {
		// Automatically reads from process.env
		const client = createKalshiClientFromEnv();

		console.log('Authenticated with API key from environment');

		// Test authentication by fetching user info
		const user = await client.getUser();
		console.log('User:', user.email);

		return client;
	} catch (error) {
		const apiError = error as KalshiApiError;
		console.error('API key authentication failed:', apiError.message);
		throw error;
	}
}

// ===================
// Example 2: API Key Authentication (Manual)
// ===================

export function authenticateWithApiKey(apiKeyId: string, privateKey: string) {
	const client = createKalshiClient({
		apiKey: {
			apiKeyId,
			privateKey,
		},
	});

	console.log('Client created with API key authentication');
	return client;
}

// ===================
// Example 3: Server-Side API Route with API Key
// ===================

/**
 * Next.js API route example using API key from environment
 */
export async function getMarketsApiRoute() {
	// This would be in app/api/kalshi/markets/route.ts
	try {
		const client = createKalshiClientFromEnv();

		const markets = await client.getMarkets({
			status: 'active',
			limit: 20,
		});

		return {
			success: true,
			data: markets,
		};
	} catch (error) {
		const apiError = error as KalshiApiError;
		console.error('Failed to fetch markets:', apiError.message);

		return {
			success: false,
			error: apiError.message,
			status: apiError.status,
		};
	}
}

// ===================
// Example 4: Server Action with API Key
// ===================

/**
 * Next.js server action example
 */
export async function createOrderServerAction(orderData: {
	ticker: string;
	side: 'yes' | 'no';
	count: number;
	price: number;
}) {
	'use server';

	try {
		const client = createKalshiClientFromEnv();

		const order = await client.createOrder({
			ticker: orderData.ticker,
			action: 'buy',
			side: orderData.side,
			type: 'limit',
			count: orderData.count,
			yes_price: orderData.side === 'yes' ? orderData.price : undefined,
			no_price: orderData.side === 'no' ? orderData.price : undefined,
		});

		return {
			success: true,
			orderId: order.order.order_id,
		};
	} catch (error) {
		const apiError = error as KalshiApiError;
		return {
			success: false,
			error: apiError.message,
		};
	}
}

// ===================
// Example 5: Fetching Portfolio Data (Server-Side)
// ===================

export async function getPortfolioData() {
	try {
		const client = createKalshiClientFromEnv();

		// Fetch all portfolio data in parallel
		const [balance, positions, fills, orders] = await Promise.all([
			client.getBalance(),
			client.getPositions({ limit: 100 }),
			client.getFills({ limit: 50 }),
			client.getOrders({ status: 'resting' }),
		]);

		return {
			balance: balance.balance / 100, // Convert cents to dollars
			payout: balance.payout / 100,
			positions: positions.positions,
			recentFills: fills.fills,
			activeOrders: orders.orders,
		};
	} catch (error) {
		const apiError = error as KalshiApiError;
		console.error('Failed to fetch portfolio data:', apiError.message);
		throw error;
	}
}

// ===================
// Example 6: Mixing Client Types (Public + Authenticated)
// ===================

/**
 * Use unauthenticated client for public data,
 * authenticated client for portfolio/trading
 */
export async function mixedDataFetch() {
	// Public data - no auth needed
	const publicClient = createKalshiClient();

	const markets = await publicClient.getMarkets({ limit: 10 });
	const exchange = await publicClient.getExchangeStatus();

	console.log('Exchange active:', exchange.exchange_active);
	console.log('Markets fetched:', markets.markets.length);

	// Authenticated data - requires API key
	const authClient = createKalshiClientFromEnv();

	const balance = await authClient.getBalance();
	const positions = await authClient.getPositions();

	console.log('Balance:', balance.balance / 100);
	console.log('Positions:', positions.positions.length);

	return {
		public: { markets, exchange },
		authenticated: { balance, positions },
	};
}

// ===================
// Example 7: Dynamic Configuration
// ===================

/**
 * Create client with dynamic configuration
 * based on environment or runtime conditions
 */
export function createDynamicClient(options?: {
	forceDemo?: boolean;
	customApiKey?: { apiKeyId: string; privateKey: string };
}) {
	if (options?.customApiKey) {
		// Use provided API key
		return createKalshiClient({
			apiKey: options.customApiKey,
			useDemo: options.forceDemo || false,
		});
	}

	// Try to use environment variables
	const envConfig = getKalshiConfigFromEnv();

	if (options?.forceDemo) {
		envConfig.useDemo = true;
	}

	return createKalshiClient(envConfig);
}

// ===================
// Example 8: Handling API Key Rotation
// ===================

/**
 * Update API key without creating a new client
 */
export async function rotateApiKey(
	client: ReturnType<typeof createKalshiClient>,
	newApiKeyId: string,
	newPrivateKey: string
) {
	try {
		// Set new API key
		client.setApiKey({
			apiKeyId: newApiKeyId,
			privateKey: newPrivateKey,
		});

		// Test new key by making a simple request
		await client.getExchangeStatus();

		console.log('API key rotated successfully');
		return true;
	} catch (error) {
		const apiError = error as KalshiApiError;
		console.error('API key rotation failed:', apiError.message);
		return false;
	}
}

// ===================
// Example 9: Background Job with API Key
// ===================

/**
 * Long-running background job example
 * Monitors positions and logs changes
 */
export async function monitorPositionsJob() {
	const client = createKalshiClientFromEnv();

	const checkPositions = async () => {
		try {
			const positions = await client.getPositions();

			positions.positions.forEach((position) => {
				if (position.position !== 0) {
					console.log(
						`[${new Date().toISOString()}] ${position.ticker}: ${
							position.position
						} contracts`
					);
				}
			});
		} catch (error) {
			const apiError = error as KalshiApiError;
			console.error('Error checking positions:', apiError.message);

			// If unauthorized, API key may have expired
			if (apiError.status === 401) {
				console.error('API key expired or invalid. Please update credentials.');
				// Could trigger alert or notification here
			}
		}
	};

	// Check positions every 60 seconds
	setInterval(checkPositions, 60000);

	// Initial check
	await checkPositions();
}

// ===================
// Example 10: Trading Bot with API Key
// ===================

/**
 * Simple trading bot that monitors a market and places orders
 */
export async function simpleTradingBot(ticker: string, targetPrice: number) {
	const client = createKalshiClientFromEnv();

	console.log(
		`Starting trading bot for ${ticker} with target price ${targetPrice}`
	);

	const checkAndTrade = async () => {
		try {
			// Get current orderbook
			const orderbookData = await client.getMarketOrderbook(ticker);
			const bestYesPrice = orderbookData.orderbook.yes[0]?.price || 0;

			console.log(`Current yes price: ${bestYesPrice}¢`);

			// If price is below target, place a buy order
			if (bestYesPrice > 0 && bestYesPrice < targetPrice) {
				console.log(
					`Price ${bestYesPrice}¢ is below target ${targetPrice}¢, placing order...`
				);

				const order = await client.createOrder({
					ticker,
					action: 'buy',
					side: 'yes',
					type: 'limit',
					count: 1,
					yes_price: bestYesPrice,
				});

				console.log(`Order placed: ${order.order.order_id}`);
			}
		} catch (error) {
			const apiError = error as KalshiApiError;
			console.error('Trading bot error:', apiError.message);
		}
	};

	// Check every 30 seconds
	setInterval(checkAndTrade, 30000);

	// Initial check
	await checkAndTrade();
}

// ===================
// Example 11: Fallback Authentication
// ===================

/**
 * Try API key first, fall back to email/password if needed
 */
export async function authenticateWithFallback(
	email?: string,
	password?: string
) {
	// Try API key from environment first
	try {
		const client = createKalshiClientFromEnv();
		await client.getUser(); // Test authentication
		console.log('Authenticated with API key');
		return client;
	} catch {
		console.log('API key not available, trying email/password...');
	}

	// Fall back to email/password
	if (email && password) {
		const client = createKalshiClient();
		await client.login({ email, password });
		console.log('Authenticated with email/password');
		return client;
	}

	throw new Error('No valid authentication method available');
}
