# Kalshi API Integration Summary

Complete overview of the Kalshi API client implementation with API key authentication.

## 📁 Files Created

| File                          | Purpose                                    |
| ----------------------------- | ------------------------------------------ |
| `kalshi-api-endpoints.ts`     | All API endpoint definitions and constants |
| `kalshi-api-client.ts`        | Main API client with authentication        |
| `kalshi-api-example.ts`       | Basic usage examples                       |
| `kalshi-api-auth-examples.ts` | **API key authentication examples**        |
| `KALSHI_API_README.md`        | Complete API documentation                 |
| `KALSHI_SETUP.md`             | Step-by-step setup guide                   |
| `env.example`                 | Environment variables template             |

## 🔑 Authentication Methods

### 1. API Key (Recommended - Server-Side Only)

**Most secure for server-side applications**

```typescript
import { createKalshiClientFromEnv } from '@/lib/kalshi-api-client';

// Automatically reads from environment variables
const client = createKalshiClientFromEnv();
```

**Environment Variables:**

```env
KALSHI_API_KEY_ID=your-api-key-id
KALSHI_PRIVATE_KEY=your-private-key
```

**How it works:**

- Uses HMAC-SHA256 to sign requests
- No need to login/logout
- Keys persist across sessions
- More secure than password-based auth

### 2. Email/Password (Session-Based)

**Good for user-facing authentication**

```typescript
import { createKalshiClient } from '@/lib/kalshi-api-client';

const client = createKalshiClient();
await client.login({
	email: 'user@example.com',
	password: 'password',
});
```

### 3. Token-Based

**Good for client-side with pre-authenticated token**

```typescript
const client = createKalshiClient({
	token: 'existing-token',
});
```

## 🚀 Quick Start

### Step 1: Get API Keys

1. Go to https://kalshi.com/account/api
2. Generate new API key
3. Copy API Key ID and Private Key

### Step 2: Configure Environment

Create `.env.local`:

```env
KALSHI_API_KEY_ID=your-api-key-id-here
KALSHI_PRIVATE_KEY=your-private-key-here
KALSHI_USE_DEMO=false
```

### Step 3: Use in Your App

```typescript
import { createKalshiClientFromEnv } from '@/lib/kalshi-api-client';

// Server Component
export default async function Page() {
	const client = createKalshiClientFromEnv();
	const markets = await client.getMarkets({ limit: 10 });

	return <div>{/* render markets */}</div>;
}
```

## 🏗️ Architecture

### Server-Side Operations (Secure ✅)

Use API keys for:

- Server Components
- Server Actions
- API Routes
- Background jobs
- Scheduled tasks

```typescript
// ✅ Server Component
import { createKalshiClientFromEnv } from '@/lib/kalshi-api-client';

export default async function Dashboard() {
	const client = createKalshiClientFromEnv();
	const balance = await client.getBalance();
	return <div>Balance: ${balance.balance / 100}</div>;
}

// ✅ Server Action
('use server');
export async function createOrder(data) {
	const client = createKalshiClientFromEnv();
	return await client.createOrder(data);
}

// ✅ API Route
export async function GET() {
	const client = createKalshiClientFromEnv();
	const markets = await client.getMarkets();
	return NextResponse.json(markets);
}
```

### Client-Side Operations (Safe ✅)

Call server actions from client:

```typescript
// ✅ Client Component
'use client';
import { createOrder } from '@/app/actions/kalshi';

export function OrderForm() {
	const handleSubmit = async () => {
		const result = await createOrder({
			/* data */
		});
		console.log('Order created:', result.orderId);
	};

	return <button onClick={handleSubmit}>Place Order</button>;
}
```

### ❌ Never Do This

```typescript
// ❌ API key in client component
'use client';
import { createKalshiClientFromEnv } from '@/lib/kalshi-api-client';

export function BadComponent() {
	const client = createKalshiClientFromEnv(); // EXPOSED TO BROWSER!
	// ...
}
```

## 📚 Available Methods

### Public (No Auth Required)

- `getExchangeStatus()` - Exchange status
- `getExchangeSchedule()` - Trading hours
- `getMarkets()` - List markets
- `getMarket(ticker)` - Market details
- `getMarketOrderbook(ticker)` - Order book
- `getTrades()` - Recent trades
- `getEvents()` - List events
- `getSeries()` - List series

### Authenticated (API Key or Token Required)

- `getBalance()` - Account balance
- `getPositions()` - Current positions
- `getFills()` - Fill history
- `getOrders()` - Order history
- `createOrder(order)` - Place order
- `cancelOrder(orderId)` - Cancel order
- `batchCreateOrders(orders)` - Batch create
- `batchCancelOrders(ids)` - Batch cancel
- `getUser()` - User info

## 💡 Common Use Cases

### 1. Fetch Portfolio Data

```typescript
const client = createKalshiClientFromEnv();

const [balance, positions, orders] = await Promise.all([
	client.getBalance(),
	client.getPositions(),
	client.getOrders({ status: 'resting' }),
]);
```

### 2. Place a Trade

```typescript
const order = await client.createOrder({
	ticker: 'INXD-24NOV30-T4750',
	action: 'buy',
	side: 'yes',
	type: 'limit',
	count: 10,
	yes_price: 50,
});
```

### 3. Monitor Market Prices

```typescript
async function monitorMarket(ticker: string) {
	const client = createKalshiClientFromEnv();

	setInterval(async () => {
		const data = await client.getMarketOrderbook(ticker);
		const price = data.orderbook.yes[0]?.price;
		console.log(`Current price: ${price}¢`);
	}, 5000);
}
```

### 4. Background Trading Bot

```typescript
// Runs server-side with API key
async function tradingBot() {
	const client = createKalshiClientFromEnv();

	const markets = await client.getMarkets({ status: 'active' });

	for (const market of markets.markets) {
		const orderbook = await client.getMarketOrderbook(market.ticker);
		// Implement your trading logic
	}
}
```

## 🔒 Security Best Practices

1. **Never expose API keys client-side**

   - Only use in server components/actions/routes
   - Store in `.env.local` (not committed)
   - Use environment variables in production

2. **Different keys for dev/prod**

   ```env
   # Development (.env.local)
   KALSHI_USE_DEMO=true
   KALSHI_API_KEY_ID=dev-key

   # Production (hosting platform)
   KALSHI_USE_DEMO=false
   KALSHI_API_KEY_ID=prod-key
   ```

3. **Rotate keys regularly**

   ```typescript
   client.setApiKey({
   	apiKeyId: 'new-key',
   	privateKey: 'new-private-key',
   });
   ```

4. **Handle errors securely**
   ```typescript
   try {
   	const balance = await client.getBalance();
   } catch (error) {
   	// Log server-side only
   	console.error('API Error:', error);
   	// Return generic message to client
   	return { error: 'Failed to fetch balance' };
   }
   ```

## 🧪 Testing

### Test Connection

```typescript
import { createKalshiClientFromEnv } from '@/lib/kalshi-api-client';

async function testConnection() {
	const client = createKalshiClientFromEnv();

	const status = await client.getExchangeStatus();
	console.log('Connected:', status.exchange_active);

	const user = await client.getUser();
	console.log('Authenticated as:', user.email);
}
```

### Use Demo Environment

```env
KALSHI_USE_DEMO=true
```

## 📖 Documentation

| Document                      | Description              |
| ----------------------------- | ------------------------ |
| `KALSHI_SETUP.md`             | Step-by-step setup guide |
| `KALSHI_API_README.md`        | Complete API reference   |
| `kalshi-api-auth-examples.ts` | Authentication examples  |
| `kalshi-api-example.ts`       | General usage examples   |

## 🎯 Next Steps

1. ✅ Set up environment variables
2. ✅ Test connection with your API keys
3. 📖 Read the examples in `kalshi-api-auth-examples.ts`
4. 🚀 Build your dashboard features
5. 🧪 Test in demo environment
6. 🌐 Deploy to production

## 🆘 Troubleshooting

### "Environment variables must be set"

- Check `.env.local` exists
- Verify `KALSHI_API_KEY_ID` and `KALSHI_PRIVATE_KEY` are set

### "401 Unauthorized"

- API keys may be invalid
- Generate new keys from Kalshi account
- Check you're using correct environment (demo/prod)

### "process is not defined"

- Using API keys in client component
- Move code to server component/action/route

## 🔗 Resources

- **Kalshi Website:** https://kalshi.com
- **API Documentation:** https://docs.kalshi.com
- **API Key Management:** https://kalshi.com/account/api
- **Support:** support@kalshi.com

---

**Ready to start building?** Follow `KALSHI_SETUP.md` for detailed setup instructions!
