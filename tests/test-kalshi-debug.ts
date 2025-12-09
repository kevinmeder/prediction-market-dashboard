/**
 * Debug script for Kalshi API authentication
 */

// Load environment variables
import { createKalshiClientFromEnv } from '@/lib/kalshi-api-client';
import { config } from 'dotenv';
import * as fs from 'fs';
import { resolve } from 'path';

config({ path: resolve(process.cwd(), '.env.local') });
config({ path: resolve(process.cwd(), '.env') });

console.log('🔍 Debugging Kalshi API Authentication\n');

// Check environment variables
console.log('📋 Environment Variables:');
console.log(
	'  KALSHI_API_KEY_ID:',
	process.env.KALSHI_API_KEY_ID ? '✅ Set' : '❌ Not set'
);
console.log(
	'  KALSHI_PRIVATE_KEY_PATH:',
	process.env.KALSHI_PRIVATE_KEY_PATH || '❌ Not set'
);
console.log(
	'  KALSHI_USE_DEMO:',
	process.env.KALSHI_USE_DEMO || 'false (default)'
);
console.log('');

// Check if private key file exists
if (process.env.KALSHI_PRIVATE_KEY_PATH) {
	const keyPath = resolve(process.cwd(), process.env.KALSHI_PRIVATE_KEY_PATH);

	console.log('🔑 Private Key File:');
	console.log('  Path:', keyPath);

	try {
		const stats = fs.statSync(keyPath);
		console.log('  Exists: ✅ Yes');
		console.log('  Size:', stats.size, 'bytes');
		console.log('  Permissions:', stats.mode.toString(8).slice(-3));

		const keyContent = fs.readFileSync(keyPath, 'utf8');
		const firstLine = keyContent.split('\n')[0];
		const lastLine = keyContent
			.split('\n')
			.filter((l: string) => l.trim())
			.pop();

		console.log('  Format:');
		console.log('    First line:', firstLine);
		console.log('    Last line:', lastLine);
		console.log('    Lines:', keyContent.split('\n').length);

		if (
			firstLine.includes('BEGIN RSA PRIVATE KEY') &&
			lastLine &&
			lastLine.includes('END RSA PRIVATE KEY')
		) {
			console.log('  ✅ Format looks correct (RSA PEM)');
		} else {
			console.log('  ⚠️  Format might be incorrect');
		}
	} catch (error) {
		console.log('  ❌ Error reading file:', (error as Error).message);
	}
	console.log('');
}

// Test creating the client
console.log('🔧 Creating API Client...');
try {
	const client = createKalshiClientFromEnv();
	console.log('✅ Client created successfully');
	console.log(
		'  Base URL:',
		(client as unknown as { baseUrl: string }).baseUrl
	);
	console.log(
		'  Has API Key:',
		(client as unknown as { apiKey: string | undefined }).apiKey
			? '✅ Yes'
			: '❌ No'
	);
	console.log('');

	// Test authentication with a simple public endpoint first
	console.log('🌐 Testing Public Endpoint (Exchange Status)...');
	client
		.getExchangeStatus()
		.then((status: { exchange_active: boolean; trading_active: boolean }) => {
			console.log('✅ Public endpoint works');
			console.log('  Exchange Active:', status.exchange_active);
			console.log('  Trading Active:', status.trading_active);
			console.log('');

			// Now test authenticated endpoint
			console.log('🔐 Testing Authenticated Endpoint (Balance)...');
			return client.getBalance();
		})
		.then((balance: { balance: number }) => {
			console.log('✅ Authentication successful!');
			console.log('  Balance:', `$${(balance.balance / 100).toFixed(2)}`);
			console.log('');
			console.log('🎉 All checks passed! Your API setup is correct.');
		})
		.catch((error: Error) => {
			console.log('❌ Authentication failed:', error.message);
			console.log('');
			console.log('Error details:', error.message);
			console.log('');
			console.log('💡 Common causes:');
			console.log('  1. API Key ID is incorrect');
			console.log("  2. Private key doesn't match the API Key ID");
			console.log(
				'  3. Using production key with demo environment (or vice versa)'
			);
			console.log('  4. API key has been revoked on Kalshi dashboard');
			console.log('');
			console.log('🔧 Troubleshooting steps:');
			console.log(
				'  1. Double-check your KALSHI_API_KEY_ID in .env or .env.local'
			);
			console.log(
				'  2. Verify you downloaded the correct private key for this API Key ID'
			);
			console.log(
				'  3. Check KALSHI_USE_DEMO matches your key type (demo vs production)'
			);
			console.log(
				'  4. Generate a new API key on https://kalshi.com/account/profile'
			);
			process.exit(1);
		});
} catch (error) {
	console.log('❌ Error:', (error as Error).message);
	console.log('');
	console.log('Stack trace:');
	console.log((error as Error).stack);
	process.exit(1);
}
