/**
 * Kalshi API Client Usage Examples
 *
 * This file demonstrates how to use the Kalshi API client
 * for various operations including authentication, market data,
 * and trading operations.
 */

import { createKalshiClient, type KalshiApiError } from './kalshi-api-client';

// ===================
// Example 1: Basic Setup and Authentication
// ===================

export async function authenticateExample() {
	// Create a client (production)
	const client = createKalshiClient();

	// Or create a demo client for testing (uncomment if needed)
	// const demoClient = createDemoKalshiClient();

	try {
		// Login with credentials
		const authResponse = await client.login({
			email: 'your-email@example.com',
			password: 'your-password',
		});

		console.log('Logged in successfully!');
		console.log('Token:', authResponse.token);
		console.log('Member ID:', authResponse.member_id);

		// The token is automatically stored in the client
		// All subsequent requests will use this token

		return client;
	} catch (error) {
		const apiError = error as KalshiApiError;
		console.error('Login failed:', apiError.message);
		throw error;
	}
}

// ===================
// Example 2: Using a Pre-existing Token
// ===================

export function createClientWithToken(token: string) {
	const client = createKalshiClient({
		token,
		onTokenExpired: () => {
			console.log('Token expired! Please login again.');
			// Redirect to login page or refresh token
		},
	});

	return client;
}

// ===================
// Example 3: Fetching Market Data (Public)
// ===================

export async function fetchMarketDataExample() {
	// These methods don't require authentication
	const client = createKalshiClient();

	try {
		// Get exchange status
		const status = await client.getExchangeStatus();
		console.log('Exchange active:', status.exchange_active);

		// Get all active markets
		const markets = await client.getMarkets({
			status: 'active',
			limit: 10,
		});
		console.log('Active markets:', markets.markets.length);

		// Get specific market
		if (markets.markets.length > 0) {
			const ticker = markets.markets[0].ticker;
			const marketDetail = await client.getMarket(ticker);
			console.log('Market:', marketDetail.market.title);

			// Get orderbook
			const orderbookData = await client.getMarketOrderbook(ticker);
			console.log('Yes bids:', orderbookData.orderbook.yes);
			console.log('No asks:', orderbookData.orderbook.no);

			// Get recent trades
			const trades = await client.getMarketTrades(ticker, { limit: 5 });
			console.log('Recent trades:', trades.trades.length);
		}
	} catch (error) {
		const apiError = error as KalshiApiError;
		console.error('Error fetching market data:', apiError.message);
	}
}

// ===================
// Example 4: Fetching Events and Series
// ===================

export async function fetchEventsExample() {
	const client = createKalshiClient();

	try {
		// Get all events
		const events = await client.getEvents({ limit: 20 });
		console.log('Events:', events.events.length);

		// Get specific event
		if (events.events.length > 0) {
			const eventTicker = events.events[0].event_ticker;
			const eventDetail = await client.getEvent(eventTicker);
			console.log('Event:', eventDetail.event.title);
			console.log('Markets in event:', eventDetail.event.markets.length);
		}

		// Get series
		const series = await client.getSeries({ limit: 10 });
		console.log('Series:', series.series.length);
	} catch (error) {
		const apiError = error as KalshiApiError;
		console.error('Error fetching events:', apiError.message);
	}
}

// ===================
// Example 5: Portfolio Management (Authenticated)
// ===================

export async function portfolioExample(
	client: ReturnType<typeof createKalshiClient>
) {
	try {
		// Get account balance
		const balance = await client.getBalance();
		console.log('Balance:', balance.balance / 100, 'USD');
		console.log('Payout:', balance.payout / 100, 'USD');

		// Get current positions
		const positions = await client.getPositions();
		console.log('Total positions:', positions.positions.length);

		positions.positions.forEach((position) => {
			console.log(`${position.ticker}: ${position.position} contracts`);
		});

		// Get fill history
		const fills = await client.getFills({ limit: 10 });
		console.log('Recent fills:', fills.fills.length);

		// Get settlements
		const settlements = await client.getSettlements();
		console.log('Settlements:', settlements.settlements.length);
	} catch (error) {
		const apiError = error as KalshiApiError;
		console.error('Error fetching portfolio:', apiError.message);
	}
}

// ===================
// Example 6: Creating Orders (Authenticated)
// ===================

export async function createOrderExample(
	client: ReturnType<typeof createKalshiClient>
) {
	try {
		// Create a limit order to buy YES
		const order = await client.createOrder({
			ticker: 'INXD-24NOV30-T4750',
			action: 'buy',
			side: 'yes',
			type: 'limit',
			count: 10,
			yes_price: 50, // 50 cents
		});

		console.log('Order created:', order.order.order_id);
		console.log('Status:', order.order.status);

		return order.order.order_id;
	} catch (error) {
		const apiError = error as KalshiApiError;
		console.error('Error creating order:', apiError.message);
		throw error;
	}
}

// ===================
// Example 7: Managing Orders (Authenticated)
// ===================

export async function manageOrdersExample(
	client: ReturnType<typeof createKalshiClient>
) {
	try {
		// Get all resting orders
		const orders = await client.getOrders({ status: 'resting' });
		console.log('Resting orders:', orders.orders.length);

		if (orders.orders.length > 0) {
			const orderId = orders.orders[0].order_id;

			// Get specific order
			const orderDetail = await client.getOrder(orderId);
			console.log('Order detail:', orderDetail.order);

			// Decrease order quantity
			await client.decreaseOrder(orderId, 5);
			console.log('Decreased order by 5 contracts');

			// Cancel order
			await client.cancelOrder(orderId);
			console.log('Order canceled');
		}
	} catch (error) {
		const apiError = error as KalshiApiError;
		console.error('Error managing orders:', apiError.message);
	}
}

// ===================
// Example 8: Batch Operations (Authenticated)
// ===================

export async function batchOrdersExample(
	client: ReturnType<typeof createKalshiClient>
) {
	try {
		// Create multiple orders at once
		const batchOrders = await client.batchCreateOrders([
			{
				ticker: 'INXD-24NOV30-T4750',
				action: 'buy',
				side: 'yes',
				type: 'limit',
				count: 5,
				yes_price: 45,
			},
			{
				ticker: 'INXD-24NOV30-T4800',
				action: 'sell',
				side: 'no',
				type: 'limit',
				count: 10,
				no_price: 55,
			},
		]);

		console.log('Created orders:', batchOrders.orders.length);

		// Cancel multiple orders
		const orderIds = batchOrders.orders.map((o) => o.order_id);
		await client.batchCancelOrders(orderIds);
		console.log('Canceled all orders');
	} catch (error) {
		const apiError = error as KalshiApiError;
		console.error('Error with batch orders:', apiError.message);
	}
}

// ===================
// Example 9: Complete Trading Flow
// ===================

export async function completeTradingFlow() {
	try {
		// 1. Login
		const client = await authenticateExample();

		// 2. Check balance
		const balance = await client.getBalance();
		console.log('Available balance:', balance.balance / 100, 'USD');

		// 3. Find a market
		const markets = await client.getMarkets({ status: 'active', limit: 1 });
		if (markets.markets.length === 0) {
			console.log('No active markets found');
			return;
		}

		const market = markets.markets[0];
		console.log('Trading on:', market.title);

		// 4. Check current price
		const orderbookData = await client.getMarketOrderbook(market.ticker);
		const bestYesPrice = orderbookData.orderbook.yes[0]?.price || 50;
		console.log('Best yes price:', bestYesPrice, 'cents');

		// 5. Place an order
		const order = await client.createOrder({
			ticker: market.ticker,
			action: 'buy',
			side: 'yes',
			type: 'limit',
			count: 1,
			yes_price: bestYesPrice - 1, // Try to get a slightly better price
		});

		console.log('Order placed:', order.order.order_id);

		// 6. Check position after some time
		// (In real usage, you'd wait for the order to fill)
		const positions = await client.getPositions({ ticker: market.ticker });
		console.log('Current position:', positions.positions[0]?.position || 0);

		// 7. Logout
		await client.logout();
		console.log('Logged out');
	} catch (error) {
		const apiError = error as KalshiApiError;
		console.error('Trading flow error:', apiError.message);
	}
}

// ===================
// Example 10: Error Handling
// ===================

export async function errorHandlingExample() {
	const client = createKalshiClient();

	try {
		// This will fail if not authenticated
		await client.getBalance();
	} catch (error) {
		const apiError = error as KalshiApiError;

		switch (apiError.status) {
			case 401:
				console.error('Unauthorized - please login');
				break;
			case 403:
				console.error('Forbidden - insufficient permissions');
				break;
			case 404:
				console.error('Not found');
				break;
			case 429:
				console.error('Rate limited - slow down!');
				break;
			case 500:
				console.error('Server error - try again later');
				break;
			default:
				console.error('Unknown error:', apiError.message);
		}
	}
}
