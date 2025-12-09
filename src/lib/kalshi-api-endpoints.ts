/**
 * Kalshi API Endpoints Documentation
 * Base URL: https://api.elections.kalshi.com/trade-api/v2
 * Demo URL: https://demo-api.kalshi.com/trade-api/v2
 *
 * Note: The API was moved from trading-api.kalshi.com to api.elections.kalshi.com
 */

export const KALSHI_BASE_URL = 'https://api.elections.kalshi.com/trade-api/v2';
export const KALSHI_DEMO_URL = 'https://demo-api.kalshi.com/trade-api/v2';

export interface KalshiEndpoint {
	method: 'GET' | 'POST' | 'PUT' | 'DELETE';
	path: string;
	description: string;
	authenticated: boolean;
	category: string;
}

export const KALSHI_API_ENDPOINTS: Record<string, KalshiEndpoint> = {
	// ===================
	// AUTHENTICATION
	// ===================
	LOGIN: {
		method: 'POST',
		path: '/login',
		description:
			'Authenticate with email and password to receive an authentication token',
		authenticated: false,
		category: 'Authentication',
	},
	LOGOUT: {
		method: 'POST',
		path: '/logout',
		description: 'Logout and invalidate the current authentication token',
		authenticated: true,
		category: 'Authentication',
	},

	// ===================
	// EXCHANGE
	// ===================
	GET_EXCHANGE_STATUS: {
		method: 'GET',
		path: '/exchange/status',
		description: 'Get the current status of the Kalshi exchange',
		authenticated: false,
		category: 'Exchange',
	},
	GET_EXCHANGE_SCHEDULE: {
		method: 'GET',
		path: '/exchange/schedule',
		description: 'Get the exchange trading schedule',
		authenticated: false,
		category: 'Exchange',
	},

	// ===================
	// MARKETS
	// ===================
	GET_MARKETS: {
		method: 'GET',
		path: '/markets',
		description:
			'Get a list of markets with optional filters (limit, cursor, event_ticker, series_ticker, status)',
		authenticated: false,
		category: 'Markets',
	},
	GET_MARKET: {
		method: 'GET',
		path: '/markets/:ticker',
		description: 'Get detailed information about a specific market by ticker',
		authenticated: false,
		category: 'Markets',
	},
	GET_MARKET_HISTORY: {
		method: 'GET',
		path: '/markets/:ticker/history',
		description: 'Get historical data for a specific market',
		authenticated: false,
		category: 'Markets',
	},
	GET_MARKET_CANDLESTICKS: {
		method: 'GET',
		path: '/series/:series_ticker/markets/:ticker/candlesticks',
		description:
			'Get candlestick (OHLC) data for a specific market with configurable time intervals',
		authenticated: false,
		category: 'Markets',
	},
	GET_MARKET_ORDERBOOK: {
		method: 'GET',
		path: '/markets/:ticker/orderbook',
		description:
			'Get the current orderbook (bids and asks) for a specific market',
		authenticated: false,
		category: 'Markets',
	},
	GET_TRADES: {
		method: 'GET',
		path: '/markets/trades',
		description: 'Get recent trades across markets with optional filters',
		authenticated: false,
		category: 'Markets',
	},
	GET_MARKET_TRADES: {
		method: 'GET',
		path: '/markets/:ticker/trades',
		description: 'Get recent trades for a specific market',
		authenticated: false,
		category: 'Markets',
	},

	// ===================
	// EVENTS
	// ===================
	GET_EVENTS: {
		method: 'GET',
		path: '/events',
		description:
			'Get a list of events with optional filters (limit, cursor, series_ticker, status)',
		authenticated: false,
		category: 'Events',
	},
	GET_EVENT: {
		method: 'GET',
		path: '/events/:event_ticker',
		description: 'Get detailed information about a specific event',
		authenticated: false,
		category: 'Events',
	},

	// ===================
	// SERIES
	// ===================
	GET_SERIES: {
		method: 'GET',
		path: '/series',
		description: 'Get a list of market series',
		authenticated: false,
		category: 'Series',
	},
	GET_SERIES_BY_TICKER: {
		method: 'GET',
		path: '/series/:series_ticker',
		description: 'Get detailed information about a specific series',
		authenticated: false,
		category: 'Series',
	},

	// ===================
	// PORTFOLIO
	// ===================
	GET_BALANCE: {
		method: 'GET',
		path: '/portfolio/balance',
		description: 'Get the current account balance',
		authenticated: true,
		category: 'Portfolio',
	},
	GET_POSITIONS: {
		method: 'GET',
		path: '/portfolio/positions',
		description:
			'Get all current positions with optional filters (ticker, settlement_status)',
		authenticated: true,
		category: 'Portfolio',
	},
	GET_PORTFOLIO_SETTLEMENTS: {
		method: 'GET',
		path: '/portfolio/settlements',
		description: 'Get settlement history',
		authenticated: true,
		category: 'Portfolio',
	},
	GET_FILLS: {
		method: 'GET',
		path: '/portfolio/fills',
		description:
			'Get fill history with optional filters (ticker, min_ts, max_ts)',
		authenticated: true,
		category: 'Portfolio',
	},

	// ===================
	// ORDERS
	// ===================
	GET_ORDERS: {
		method: 'GET',
		path: '/portfolio/orders',
		description:
			'Get all orders (resting and filled) with optional filters (ticker, status)',
		authenticated: true,
		category: 'Orders',
	},
	CREATE_ORDER: {
		method: 'POST',
		path: '/portfolio/orders',
		description: 'Create a new order (buy or sell)',
		authenticated: true,
		category: 'Orders',
	},
	GET_ORDER: {
		method: 'GET',
		path: '/portfolio/orders/:order_id',
		description: 'Get details of a specific order by order_id',
		authenticated: true,
		category: 'Orders',
	},
	CANCEL_ORDER: {
		method: 'DELETE',
		path: '/portfolio/orders/:order_id',
		description: 'Cancel a specific order by order_id',
		authenticated: true,
		category: 'Orders',
	},
	DECREASE_ORDER: {
		method: 'POST',
		path: '/portfolio/orders/:order_id/decrease',
		description: 'Decrease the quantity of a resting order',
		authenticated: true,
		category: 'Orders',
	},
	BATCH_CREATE_ORDERS: {
		method: 'POST',
		path: '/portfolio/orders/batches',
		description: 'Create multiple orders in a single request',
		authenticated: true,
		category: 'Orders',
	},
	BATCH_CANCEL_ORDERS: {
		method: 'DELETE',
		path: '/portfolio/orders/batches',
		description: 'Cancel multiple orders in a single request',
		authenticated: true,
		category: 'Orders',
	},

	// ===================
	// USER
	// ===================
	GET_USER: {
		method: 'GET',
		path: '/users/me',
		description: 'Get information about the authenticated user',
		authenticated: true,
		category: 'User',
	},

	// ===================
	// WATCHLIST (if supported)
	// ===================
	GET_WATCHLIST: {
		method: 'GET',
		path: '/portfolio/watchlist',
		description: "Get the user's watchlist",
		authenticated: true,
		category: 'Watchlist',
	},
};

/**
 * Helper function to build full URL for an endpoint
 */
export function buildEndpointUrl(
	endpointKey: keyof typeof KALSHI_API_ENDPOINTS,
	params?: Record<string, string>,
	useDemo = false
): string {
	const endpoint = KALSHI_API_ENDPOINTS[endpointKey];
	const baseUrl = useDemo ? KALSHI_DEMO_URL : KALSHI_BASE_URL;
	let path = endpoint.path;

	if (params) {
		Object.entries(params).forEach(([key, value]) => {
			path = path.replace(`:${key}`, value);
		});
	}

	return `${baseUrl}${path}`;
}

/**
 * Group endpoints by category
 */
export function getEndpointsByCategory(): Record<string, KalshiEndpoint[]> {
	const grouped: Record<string, KalshiEndpoint[]> = {};

	Object.values(KALSHI_API_ENDPOINTS).forEach((endpoint) => {
		if (!grouped[endpoint.category]) {
			grouped[endpoint.category] = [];
		}
		grouped[endpoint.category].push(endpoint);
	});

	return grouped;
}

/**
 * Get all endpoint paths as an array
 */
export function getAllEndpointPaths(): string[] {
	return Object.values(KALSHI_API_ENDPOINTS).map((endpoint) => endpoint.path);
}

/**
 * Get all authenticated endpoints
 */
export function getAuthenticatedEndpoints(): KalshiEndpoint[] {
	return Object.values(KALSHI_API_ENDPOINTS).filter(
		(endpoint) => endpoint.authenticated
	);
}

/**
 * Get all public endpoints
 */
export function getPublicEndpoints(): KalshiEndpoint[] {
	return Object.values(KALSHI_API_ENDPOINTS).filter(
		(endpoint) => !endpoint.authenticated
	);
}

// Export endpoint categories for convenience
export const ENDPOINT_CATEGORIES = {
	AUTHENTICATION: 'Authentication',
	EXCHANGE: 'Exchange',
	MARKETS: 'Markets',
	EVENTS: 'Events',
	SERIES: 'Series',
	PORTFOLIO: 'Portfolio',
	ORDERS: 'Orders',
	USER: 'User',
	WATCHLIST: 'Watchlist',
} as const;

/**
 * Common query parameters for various endpoints
 */
export const QUERY_PARAMS = {
	// Pagination
	LIMIT: 'limit',
	CURSOR: 'cursor',

	// Filters
	TICKER: 'ticker',
	EVENT_TICKER: 'event_ticker',
	SERIES_TICKER: 'series_ticker',
	STATUS: 'status',

	// Time range
	MIN_TS: 'min_ts',
	MAX_TS: 'max_ts',

	// Settlement
	SETTLEMENT_STATUS: 'settlement_status',
} as const;

/**
 * Market statuses
 */
export const MARKET_STATUS = {
	ACTIVE: 'active',
	CLOSED: 'closed',
	SETTLED: 'settled',
} as const;

/**
 * Order statuses
 */
export const ORDER_STATUS = {
	RESTING: 'resting',
	CANCELED: 'canceled',
	EXECUTED: 'executed',
} as const;

/**
 * Order sides
 */
export const ORDER_SIDE = {
	BUY: 'yes',
	SELL: 'no',
} as const;

/**
 * Order types
 */
export const ORDER_TYPE = {
	LIMIT: 'limit',
	MARKET: 'market',
} as const;
