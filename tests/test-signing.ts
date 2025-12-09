/**
 * Test RSA-PSS signing directly
 */

import * as crypto from 'crypto';
import { config } from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';
import { resolve } from 'path';

config({ path: resolve(process.cwd(), '.env.local') });
config({ path: resolve(process.cwd(), '.env') });

console.log('🔍 Testing RSA-PSS Signing\n');

const apiKeyId = process.env.KALSHI_API_KEY_ID;
const privateKeyPath = process.env.KALSHI_PRIVATE_KEY_PATH;

if (!apiKeyId || !privateKeyPath) {
	console.error('❌ Missing environment variables');
	process.exit(1);
}

// Load private key
const keyPath = path.resolve(process.cwd(), privateKeyPath);
const privateKeyPem = fs.readFileSync(keyPath, 'utf8');

console.log('✅ Private key loaded');
console.log('   Length:', privateKeyPem.length, 'characters');
console.log('');

// Test signing
const timestamp = Date.now();
const method = 'GET';
const pathToSign = '/trade-api/v2/exchange/status';
const message = `${timestamp}${method}${pathToSign}`;

console.log('📝 Message to sign:');
console.log('   Timestamp:', timestamp);
console.log('   Method:', method);
console.log('   Path:', pathToSign);
console.log('   Full message:', message);
console.log('');

try {
	// Sign using RSA-PSS
	const sign = crypto.createSign('RSA-SHA256');
	sign.update(message);
	sign.end();

	const signature = sign.sign(
		{
			key: privateKeyPem,
			padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
			saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST,
		},
		'base64'
	);

	console.log('✅ Signature generated successfully');
	console.log('   Length:', signature.length, 'characters');
	console.log('   Preview:', signature.substring(0, 50) + '...');
	console.log('');

	// Try making a request
	console.log('🌐 Testing API request...');
	console.log('');

	const baseUrl = 'https://api.elections.kalshi.com';
	const fullUrl = `${baseUrl}${pathToSign}`;

	const headers = {
		'KALSHI-ACCESS-KEY': apiKeyId,
		'KALSHI-ACCESS-SIGNATURE': signature,
		'KALSHI-ACCESS-TIMESTAMP': timestamp.toString(),
	};

	console.log('📤 Request details:');
	console.log('   URL:', fullUrl);
	console.log('   Headers:', JSON.stringify(headers, null, 2));
	console.log('');

	fetch(fullUrl, { headers })
		.then(async (response) => {
			console.log('📥 Response received:');
			console.log('   Status:', response.status, response.statusText);
			console.log('');

			const text = await response.text();

			if (response.ok) {
				console.log('✅ SUCCESS! Authentication works!');
				console.log('');
				console.log('Response:', JSON.parse(text));
			} else {
				console.log('❌ Request failed');
				console.log('');
				console.log('Response body:', text);
				console.log('');
				console.log('💡 Debugging tips:');
				console.log('   1. Verify your API Key ID is correct');
				console.log('   2. Make sure this private key matches the API Key ID');
				console.log(
					'   3. Check if you need to use demo environment (KALSHI_USE_DEMO=true)'
				);
				console.log('   4. Try generating a new API key pair on Kalshi');
			}
		})
		.catch((error) => {
			console.log('❌ Network error:', error.message);
		});
} catch (error) {
	console.log('❌ Signing failed:', (error as Error).message);
	console.log('');
	console.log('Stack trace:');
	console.log((error as Error).stack);
	process.exit(1);
}
