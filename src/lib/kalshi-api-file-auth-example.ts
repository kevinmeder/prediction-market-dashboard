/**
 * Kalshi API File-Based Authentication Examples
 *
 * Demonstrates how to use private key files with the Kalshi API client
 * Reference: https://docs.kalshi.com/getting_started/api_keys
 */

import {
	createKalshiClient,
	createKalshiClientFromEnv,
	createKalshiClientFromFile,
	createKalshiClientFromFileAsync,
	loadPrivateKeyFromFile,
	loadPrivateKeyFromFileSync,
} from './kalshi-api-client';

// ===================
// Example 1: Using Environment Variable with File Path (RECOMMENDED)
// ===================

/**
 * This is the recommended approach - store your private key in a file
 * and reference it via environment variable
 *
 * In .env.local:
 * KALSHI_API_KEY_ID=your-api-key-id
 * KALSHI_PRIVATE_KEY_PATH=secrets/private-key.pem
 */
export async function authenticateWithFileFromEnv() {
	try {
		// Automatically loads private key from file path in env
		const client = createKalshiClientFromEnv();

		console.log('✅ Authenticated with private key from file');

		// Test authentication
		const user = await client.getUser();
		console.log('User:', user.email);

		return client;
	} catch (error) {
		console.error('Authentication failed:', error);
		throw error;
	}
}

// ===================
// Example 2: Direct File Path (Manual)
// ===================

/**
 * Create client directly with file path
 * No environment variables needed
 */
export function authenticateWithFileManual() {
	const apiKeyId = 'your-api-key-id';
	const privateKeyPath = 'secrets/private-key.pem';

	const client = createKalshiClientFromFile(apiKeyId, privateKeyPath);

	console.log('✅ Client created with private key from file');
	return client;
}

// ===================
// Example 3: Async File Loading
// ===================

/**
 * Load private key asynchronously
 */
export async function authenticateWithFileAsync() {
	const apiKeyId = 'your-api-key-id';
	const privateKeyPath = 'secrets/private-key.pem';

	// Async loading (useful for initialization)
	const client = await createKalshiClientFromFileAsync(
		apiKeyId,
		privateKeyPath
	);

	console.log('✅ Client created asynchronously');
	return client;
}

// ===================
// Example 4: Load Key Then Create Client
// ===================

/**
 * Load the key separately, then create client
 * Useful if you need to process or validate the key first
 */
export async function loadKeyThenAuthenticate() {
	const apiKeyId = 'your-api-key-id';

	// Load key from file
	const privateKey = await loadPrivateKeyFromFile('secrets/private-key.pem');

	// Verify key format (optional)
	if (!privateKey.includes('BEGIN RSA PRIVATE KEY')) {
		throw new Error('Invalid private key format');
	}

	// Create client with loaded key
	const client = createKalshiClient({
		apiKey: {
			apiKeyId,
			privateKey,
		},
	});

	console.log('✅ Client created with pre-loaded key');
	return client;
}

// ===================
// Example 5: Synchronous File Loading
// ===================

/**
 * Load key synchronously (useful in initialization code)
 */
export function loadKeySynchronously() {
	const apiKeyId = 'your-api-key-id';

	// Sync loading - blocks until file is read
	const privateKey = loadPrivateKeyFromFileSync('secrets/private-key.pem');

	const client = createKalshiClient({
		apiKey: {
			apiKeyId,
			privateKey,
		},
	});

	console.log('✅ Client created with synchronously loaded key');
	return client;
}

// ===================
// Example 6: Multiple Environments with Different Keys
// ===================

/**
 * Load different keys for dev/staging/production
 */
export function authenticateByEnvironment() {
	const apiKeyId = process.env.KALSHI_API_KEY_ID!;
	const environment = process.env.NODE_ENV || 'development';

	let privateKeyPath: string;

	switch (environment) {
		case 'production':
			privateKeyPath = 'secrets/production-key.pem';
			break;
		case 'staging':
			privateKeyPath = 'secrets/staging-key.pem';
			break;
		default:
			privateKeyPath = 'secrets/development-key.pem';
	}

	const client = createKalshiClientFromFile(apiKeyId, privateKeyPath);

	console.log(`✅ Authenticated for ${environment} environment`);
	return client;
}

// ===================
// Example 7: Server Component with File-Based Auth
// ===================

/**
 * Next.js Server Component example
 */
export async function ServerDashboard() {
	// Load from environment (which points to file)
	const client = createKalshiClientFromEnv();

	const [balance, positions, markets] = await Promise.all([
		client.getBalance(),
		client.getPositions(),
		client.getMarkets({ limit: 10 }),
	]);

	return {
		balance: balance.balance / 100,
		positions: positions.positions,
		markets: markets.markets,
	};
}

// ===================
// Example 8: Server Action with File-Based Auth
// ===================

/**
 * Next.js Server Action example
 */
export async function placeOrderServerAction(orderData: {
	ticker: string;
	side: 'yes' | 'no';
	count: number;
	price: number;
}) {
	'use server';

	// Load from file via environment
	const client = createKalshiClientFromEnv();

	try {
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
			status: order.order.status,
		};
	} catch (error) {
		console.error('Order placement failed:', error);
		return {
			success: false,
			error: 'Failed to place order',
		};
	}
}

// ===================
// Example 9: API Route with File-Based Auth
// ===================

/**
 * Next.js API Route example
 * File: app/api/kalshi/portfolio/route.ts
 */
export async function portfolioApiRoute() {
	try {
		const client = createKalshiClientFromEnv();

		const [balance, positions, orders] = await Promise.all([
			client.getBalance(),
			client.getPositions({ limit: 100 }),
			client.getOrders({ status: 'resting' }),
		]);

		return {
			success: true,
			data: {
				balance: balance.balance / 100,
				positions: positions.positions,
				activeOrders: orders.orders,
			},
		};
	} catch (error) {
		console.error('Portfolio fetch failed:', error);
		return {
			success: false,
			error: 'Failed to fetch portfolio data',
		};
	}
}

// ===================
// Example 10: Key Rotation with Files
// ===================

/**
 * Rotate to a new key file
 */
export async function rotateKeyFile(apiKeyId: string, newKeyFilePath: string) {
	try {
		// Load new key from file
		const newPrivateKey = await loadPrivateKeyFromFile(newKeyFilePath);

		// Create client with new key
		const client = createKalshiClient({
			apiKey: {
				apiKeyId,
				privateKey: newPrivateKey,
			},
		});

		// Test new key
		await client.getExchangeStatus();

		console.log('✅ Key rotation successful');
		return client;
	} catch (error) {
		console.error('❌ Key rotation failed:', error);
		throw error;
	}
}

// ===================
// Example 11: Error Handling for File Operations
// ===================

/**
 * Robust error handling for file-based authentication
 */
export async function authenticateWithErrorHandling() {
	const apiKeyId = process.env.KALSHI_API_KEY_ID;
	const privateKeyPath = process.env.KALSHI_PRIVATE_KEY_PATH;

	if (!apiKeyId) {
		throw new Error('KALSHI_API_KEY_ID environment variable is not set');
	}

	if (!privateKeyPath) {
		throw new Error('KALSHI_PRIVATE_KEY_PATH environment variable is not set');
	}

	try {
		// Try to load the private key
		const privateKey = await loadPrivateKeyFromFile(privateKeyPath);

		// Validate key format
		if (
			!privateKey.includes('BEGIN RSA PRIVATE KEY') &&
			!privateKey.includes('BEGIN PRIVATE KEY')
		) {
			throw new Error('Invalid private key format. Key must be in PEM format.');
		}

		// Create client
		const client = createKalshiClient({
			apiKey: {
				apiKeyId,
				privateKey,
			},
		});

		// Test authentication
		await client.getExchangeStatus();

		console.log('✅ Authentication successful');
		return client;
	} catch (error) {
		if (error instanceof Error) {
			if (error.message.includes('ENOENT')) {
				console.error(`❌ Private key file not found: ${privateKeyPath}`);
				console.log('   Make sure the file exists at the specified path');
			} else if (error.message.includes('EACCES')) {
				console.error(
					`❌ Permission denied reading private key file: ${privateKeyPath}`
				);
				console.log('   Check file permissions (should be readable)');
			} else if (error.message.includes('Invalid private key')) {
				console.error('❌ Private key format is invalid');
				console.log(
					'   Ensure the key is in RSA PEM format (-----BEGIN RSA PRIVATE KEY-----)'
				);
			} else {
				console.error('❌ Authentication error:', error.message);
			}
		}
		throw error;
	}
}
