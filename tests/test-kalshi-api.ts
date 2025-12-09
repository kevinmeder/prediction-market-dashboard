/**
 * Test script to verify Kalshi API setup
 *
 * Run with: npx tsx tests/test-kalshi-api.ts
 * Or add to package.json: "test:kalshi": "tsx tests/test-kalshi-api.ts"
 */

// Load environment variables from .env or .env.local
import { config } from 'dotenv';
import { resolve } from 'path';

// Try to load .env.local first, then fall back to .env
config({ path: resolve(process.cwd(), '.env.local') });
config({ path: resolve(process.cwd(), '.env') });

import { createKalshiClientFromEnv } from '../src/lib/kalshi-api-client';

async function testKalshiAPI() {
	console.log('🔍 Testing Kalshi API Connection...\n');

	try {
		// Create client from environment variables
		console.log('📝 Creating client from environment variables...');
		const client = createKalshiClientFromEnv();
		console.log('✅ Client created successfully\n');

		// Test 1: Exchange Status (Public endpoint)
		console.log('1️⃣  Testing public endpoint (Exchange Status)...');
		const status = await client.getExchangeStatus();
		console.log('✅ Exchange Status:');
		console.log(`   - Exchange Active: ${status.exchange_active}`);
		console.log(`   - Trading Active: ${status.trading_active}\n`);

		// Test 2: Balance (Authenticated endpoint)
		console.log('2️⃣  Testing authenticated endpoint (Balance)...');
		const balance = await client.getBalance();
		console.log('✅ Balance:');
		console.log(`   - Balance: $${(balance.balance / 100).toFixed(2)}`);
		console.log(`   - Payout: $${(balance.payout / 100).toFixed(2)}\n`);

		// Test 3: Markets
		console.log('3️⃣  Testing markets endpoint...');
		const markets = await client.getMarkets({ limit: 5 });
		console.log('✅ Markets:');
		console.log(`   - Found ${markets.markets.length} markets`);
		if (markets.markets.length > 0) {
			console.log(`   - Example: ${markets.markets[0].title}`);
			console.log(`   - Ticker: ${markets.markets[0].ticker}\n`);
		}

		// Test 4: Positions
		console.log('4️⃣  Testing positions endpoint...');
		const positions = await client.getPositions();
		console.log('✅ Positions:');
		const positionsList = positions.positions || [];
		console.log(`   - Total Positions: ${positionsList.length}`);
		if (positionsList.length > 0) {
			console.log('   - Active positions:');
			positionsList.slice(0, 3).forEach((pos) => {
				console.log(`     • ${pos.ticker}: ${pos.position} contracts`);
			});
		}
		console.log();

		// Summary
		console.log('🎉 All tests passed successfully!');
		console.log('\n✨ Your Kalshi API integration is working correctly!');
		console.log('\n📖 Next steps:');
		console.log('   1. Read KALSHI_SETUP.md for detailed setup');
		console.log('   2. Check src/lib/kalshi-api-auth-examples.ts for examples');
		console.log('   3. Start building your dashboard!\n');
	} catch (error: unknown) {
		console.error('\n❌ Error testing Kalshi API:');

		if (error instanceof Error) {
			console.error(`   ${error.message}\n`);

			if (error.message.includes('environment variables')) {
				console.log('💡 Fix:');
				console.log('   1. Create .env.local file in project root');
				console.log('   2. Add your Kalshi API credentials:');
				console.log('      KALSHI_API_KEY_ID=your-api-key-id');
				console.log('      KALSHI_PRIVATE_KEY=your-private-key');
				console.log('   3. Get keys from: https://kalshi.com/account/api\n');
			}
		} else {
			console.error(error);
		}

		console.log('📖 For help, see: KALSHI_SETUP.md\n');
		process.exit(1);
	}
}

// Run the test
testKalshiAPI();
