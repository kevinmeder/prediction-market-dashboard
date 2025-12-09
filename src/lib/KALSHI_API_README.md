# Kalshi API Client

A fully-typed TypeScript client for the Kalshi prediction market API with built-in authentication and error handling.

## Files

- **`kalshi-api-endpoints.ts`** - Complete endpoint definitions and constants
- **`kalshi-api-client.ts`** - Main API client with authenticated requests
- **`kalshi-api-example.ts`** - Usage examples and patterns
- **`kalshi-api-auth-examples.ts`** - API key authentication examples

## Quick Start

### 1. Setup Environment Variables (Recommended)

Create a `.env.local` file in your project root:

```env
KALSHI_API_KEY_ID=your-api-key-id-here
KALSHI_PRIVATE_KEY=your-private-key-here
KALSHI_USE_DEMO=false
```

**Get Your API Keys:**

1. Go to [kalshi.com/account/api](https://kalshi.com/account/api)
2. Generate a new API key pair
3. Copy the API Key ID and Private Key
4. Store them securely in `.env.local`

### 2. Basic Setup with API Key (Server-Side Only)

```typescript
import { createKalshiClientFromEnv } from '@/lib/kalshi-api-client';

// Automatically uses KALSHI_API_KEY_ID and KALSHI_PRIVATE_KEY from environment
const client = createKalshiClientFromEnv();

// Ready to make authenticated requests!
const balance = await client.getBalance();
```

### 3. Alternative: Email/Password Authentication

```typescript
import { createKalshiClient } from '@/lib/kalshi-api-client';

// Create client
const client = createKalshiClient();

// Login
await client.login({
	email: 'your-email@example.com',
	password: 'your-password',
});
```

### 2. Fetch Market Data (No Auth Required)

```typescript
// Get all active markets
const markets = await client.getMarkets({
	status: 'active',
	limit: 10,
});

// Get specific market
const market = await client.getMarket('INXD-24NOV30-T4750');

// Get orderbook
const orderbook = await client.getMarketOrderbook('INXD-24NOV30-T4750');
```

### 3. Portfolio Operations (Auth Required)

```typescript
// Get balance
const balance = await client.getBalance();
console.log(`Balance: $${balance.balance / 100}`);

// Get positions
const positions = await client.getPositions();

// Get fills
const fills = await client.getFills({ limit: 10 });
```

### 4. Trading Operations (Auth Required)

```typescript
// Create an order
const order = await client.createOrder({
	ticker: 'INXD-24NOV30-T4750',
	action: 'buy',
	side: 'yes',
	type: 'limit',
	count: 10,
	yes_price: 50, // 50 cents
});

// Get all orders
const orders = await client.getOrders({ status: 'resting' });

// Cancel an order
await client.cancelOrder(orderId);
```

## Configuration

### Authentication Methods

#### 1. API Key (Recommended for Server-Side)

```typescript
import { createKalshiClientFromEnv } from '@/lib/kalshi-api-client';

// From environment variables (most secure)
const client = createKalshiClientFromEnv();

// Or manually
import { createKalshiClient } from '@/lib/kalshi-api-client';
const client = createKalshiClient({
	apiKey: {
		apiKeyId: 'your-api-key-id',
		privateKey: 'your-private-key',
	},
});
```

#### 2. Email/Password (Session-based)

```typescript
const client = createKalshiClient();
await client.login({
	email: 'your-email@example.com',
	password: 'your-password',
});
```

#### 3. Existing Token

```typescript
const client = createKalshiClient({
	token: 'your-existing-token',
	onTokenExpired: () => {
		console.log('Token expired, please login again');
	},
});
```

### Production vs Demo

```typescript
// Production with API key
const client = createKalshiClientFromEnv();

// Demo environment
import { createDemoKalshiClient } from '@/lib/kalshi-api-client';
const demoClient = createDemoKalshiClient({
	apiKey: {
		apiKeyId: 'demo-key-id',
		privateKey: 'demo-private-key',
	},
});

// Or set via environment
KALSHI_USE_DEMO = true;
```

### API Key Management

```typescript
// Set API key after client creation
client.setApiKey({
	apiKeyId: 'new-key-id',
	privateKey: 'new-private-key',
});

// Get current API key
const apiKey = client.getApiKey();

// Check if authenticated (token OR API key)
if (client.isAuthenticated()) {
	// Make authenticated requests
}

// Rotate API key
client.setApiKey({
	apiKeyId: 'rotated-key-id',
	privateKey: 'rotated-private-key',
});
```

## API Methods

### Authentication

- `login(credentials)` - Login and receive token
- `logout()` - Logout and invalidate token
- `setToken(token)` - Set token manually
- `getToken()` - Get current token
- `isAuthenticated()` - Check auth status

### Exchange

- `getExchangeStatus()` - Get exchange status
- `getExchangeSchedule()` - Get trading schedule

### Markets

- `getMarkets(params?)` - List markets
- `getMarket(ticker)` - Get market details
- `getMarketHistory(ticker, params?)` - Get price history
- `getMarketOrderbook(ticker, params?)` - Get orderbook
- `getTrades(params?)` - Get all trades
- `getMarketTrades(ticker, params?)` - Get market trades

### Events & Series

- `getEvents(params?)` - List events
- `getEvent(eventTicker)` - Get event details
- `getSeries(params?)` - List series
- `getSeriesByTicker(seriesTicker)` - Get series details

### Portfolio

- `getBalance()` - Get account balance
- `getPositions(params?)` - Get positions
- `getSettlements(params?)` - Get settlements
- `getFills(params?)` - Get fill history

### Orders

- `getOrders(params?)` - List orders
- `createOrder(order)` - Create order
- `getOrder(orderId)` - Get order details
- `cancelOrder(orderId)` - Cancel order
- `decreaseOrder(orderId, amount)` - Decrease order size
- `batchCreateOrders(orders)` - Create multiple orders
- `batchCancelOrders(orderIds)` - Cancel multiple orders

### User

- `getUser()` - Get user info
- `getWatchlist()` - Get watchlist

## Type Definitions

All API responses are fully typed. Import types as needed:

```typescript
import type {
	Market,
	Order,
	Position,
	Fill,
	Balance,
	KalshiApiError,
} from '@/lib/kalshi-api-client';
```

## Error Handling

```typescript
import type { KalshiApiError } from '@/lib/kalshi-api-client';

try {
  await client.createOrder({...});
} catch (error) {
  const apiError = error as KalshiApiError;

  console.error('Error:', apiError.message);
  console.error('Status:', apiError.status);

  // Handle specific error codes
  if (apiError.status === 401) {
    // Unauthorized - redirect to login
  } else if (apiError.status === 429) {
    // Rate limited - wait and retry
  }
}
```

## Common Patterns

### Pagination

```typescript
let cursor: string | undefined;
const allMarkets = [];

do {
	const response = await client.getMarkets({
		limit: 100,
		cursor,
	});

	allMarkets.push(...response.markets);
	cursor = response.cursor;
} while (cursor);
```

### Real-time Price Monitoring

```typescript
async function monitorPrice(ticker: string) {
	setInterval(async () => {
		const orderbook = await client.getMarketOrderbook(ticker);
		const bestYesPrice = orderbook.orderbook.yes[0]?.price;
		console.log(`Current yes price: ${bestYesPrice} cents`);
	}, 5000); // Every 5 seconds
}
```

### Batch Trading

```typescript
// Create multiple orders at once
const orders = await client.batchCreateOrders([
	{
		ticker: 'MARKET-1',
		action: 'buy',
		side: 'yes',
		type: 'limit',
		count: 10,
		yes_price: 45,
	},
	{
		ticker: 'MARKET-2',
		action: 'sell',
		side: 'no',
		type: 'limit',
		count: 5,
		no_price: 55,
	},
]);

// Later cancel all at once
const orderIds = orders.orders.map((o) => o.order_id);
await client.batchCancelOrders(orderIds);
```

## Server-Side Usage (Next.js)

### API Route Example with API Key

```typescript
// app/api/kalshi/markets/route.ts
import { createKalshiClientFromEnv } from '@/lib/kalshi-api-client';
import { NextResponse } from 'next/server';

export async function GET() {
	try {
		// Automatically uses API key from environment
		const client = createKalshiClientFromEnv();

		const markets = await client.getMarkets({
			status: 'active',
			limit: 20,
		});

		return NextResponse.json(markets);
	} catch (error) {
		return NextResponse.json(
			{ error: 'Failed to fetch markets' },
			{ status: 500 }
		);
	}
}
```

### Server Action Example with API Key

```typescript
// app/actions/kalshi.ts
'use server';

import { createKalshiClientFromEnv } from '@/lib/kalshi-api-client';

export async function getBalance() {
	const client = createKalshiClientFromEnv();
	const balance = await client.getBalance();

	return {
		balance: balance.balance / 100,
		payout: balance.payout / 100,
	};
}

export async function createOrder(orderData: {
	ticker: string;
	side: 'yes' | 'no';
	count: number;
	price: number;
}) {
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
		orderId: order.order.order_id,
		status: order.order.status,
	};
}
```

### Parallel Data Fetching

```typescript
// app/api/kalshi/portfolio/route.ts
import { createKalshiClientFromEnv } from '@/lib/kalshi-api-client';
import { NextResponse } from 'next/server';

export async function GET() {
	try {
		const client = createKalshiClientFromEnv();

		// Fetch all data in parallel
		const [balance, positions, orders] = await Promise.all([
			client.getBalance(),
			client.getPositions(),
			client.getOrders({ status: 'resting' }),
		]);

		return NextResponse.json({
			balance: balance.balance / 100,
			positions: positions.positions,
			activeOrders: orders.orders,
		});
	} catch (error) {
		return NextResponse.json(
			{ error: 'Failed to fetch portfolio' },
			{ status: 500 }
		);
	}
}
```

## Environment Variables

Create a `.env.local` file (never commit this file):

```env
# Required: API Key Authentication
KALSHI_API_KEY_ID=your-api-key-id-here
KALSHI_PRIVATE_KEY=your-private-key-here

# Optional: Environment Selection
KALSHI_USE_DEMO=false

# Optional: Custom API URLs (rarely needed)
KALSHI_API_URL=https://api.elections.kalshi.com/trade-api/v2
KALSHI_DEMO_API_URL=https://demo-api.kalshi.co/trade-api/v2
```

### Getting API Keys

1. Log in to [kalshi.com](https://kalshi.com)
2. Go to Account Settings → API
3. Click "Generate New API Key"
4. Copy the **API Key ID** and **Private Key**
5. Store them immediately in `.env.local`
6. **Important:** The private key is only shown once!

### `.gitignore` Configuration

Ensure your `.gitignore` includes:

```
# Environment files
.env
.env.local
.env.*.local
```

## Security Best Practices

### ⚠️ Critical Security Rules

1. **NEVER expose API keys in client-side code**

   - API keys should ONLY be used server-side
   - Never include them in client components
   - Never send them to the browser

2. **Use API keys for server-side operations**

   ```typescript
   // ✅ GOOD - Server component or API route
   import { createKalshiClientFromEnv } from '@/lib/kalshi-api-client';
   const client = createKalshiClientFromEnv();
   ```

   ```typescript
   // ❌ BAD - Client component
   'use client';
   import { createKalshiClientFromEnv } from '@/lib/kalshi-api-client';
   const client = createKalshiClientFromEnv(); // API keys exposed!
   ```

3. **Protect your environment files**

   - Never commit `.env.local` to version control
   - Use different keys for development/production
   - Rotate keys periodically

4. **Use session tokens for client-side auth**

   - Login on server-side, get token
   - Store token in httpOnly cookies
   - Pass token to authenticated API routes

5. **Implement rate limiting**

   - Kalshi has rate limits
   - Add your own rate limiting for safety
   - Handle 429 errors gracefully

6. **Handle errors securely**
   - Don't expose API errors to end users
   - Log errors server-side only
   - Return generic error messages to client

### Recommended Architecture

```typescript
// Server Action (secure)
'use server';
import { createKalshiClientFromEnv } from '@/lib/kalshi-api-client';

export async function getMarkets() {
	const client = createKalshiClientFromEnv();
	return await client.getMarkets({ limit: 20 });
}

// Client Component (safe)
('use client');
import { getMarkets } from '@/app/actions/kalshi';

export function MarketsPage() {
	const [markets, setMarkets] = useState([]);

	useEffect(() => {
		getMarkets().then(setMarkets);
	}, []);

	return <div>{/* Render markets */}</div>;
}
```

## Rate Limiting

Kalshi API has rate limits. Implement rate limiting on your end:

```typescript
// Simple rate limiter example
class RateLimiter {
	private queue: Array<() => Promise<any>> = [];
	private processing = false;

	async add<T>(fn: () => Promise<T>): Promise<T> {
		return new Promise((resolve, reject) => {
			this.queue.push(async () => {
				try {
					const result = await fn();
					resolve(result);
				} catch (error) {
					reject(error);
				}
			});

			this.process();
		});
	}

	private async process() {
		if (this.processing || this.queue.length === 0) return;

		this.processing = true;
		const fn = this.queue.shift()!;

		await fn();
		await new Promise((resolve) => setTimeout(resolve, 100)); // 100ms delay

		this.processing = false;
		this.process();
	}
}
```

## Support

- **Official Docs**: https://docs.kalshi.com
- **API Reference**: https://docs.kalshi.com/api
- **OpenAPI Spec**: Available at https://docs.kalshi.com

## License

This client is part of your prediction market dashboard project.
