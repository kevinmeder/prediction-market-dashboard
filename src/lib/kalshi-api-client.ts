/**
 * Kalshi API Client
 * Handles authenticated requests to the Kalshi API
 */

import { KALSHI_BASE_URL, KALSHI_DEMO_URL } from './kalshi-api-endpoints';
import { logger } from './logger';

// Server-side only helper functions - lazy loaded to avoid Turbopack analysis
// These functions are only called server-side and have runtime checks
function getFsPromises() {
	if (typeof window !== 'undefined') {
		throw new Error('fs/promises can only be used server-side');
	}
	// Use eval to prevent static analysis by Turbopack

	const fs = eval('require')('fs');
	return fs.promises;
}

function getFsSync() {
	if (typeof window !== 'undefined') {
		throw new Error('fs can only be used server-side');
	}
	// Use eval to prevent static analysis by Turbopack

	return eval('require')('fs');
}

function getPath() {
	if (typeof window !== 'undefined') {
		throw new Error('path can only be used server-side');
	}
	// Use eval to prevent static analysis by Turbopack

	return eval('require')('path');
}

// ===================
// Types
// ===================

export interface KalshiAuthCredentials {
	email: string;
	password: string;
}

export interface KalshiAuthResponse {
	token: string;
	member_id: string;
}

export interface KalshiApiKeyAuth {
	apiKeyId: string;
	privateKey: string;
}

export interface KalshiApiConfig {
	useDemo?: boolean;
	token?: string;
	apiKey?: KalshiApiKeyAuth;
	onTokenExpired?: () => void;
}

export interface KalshiApiError {
	error: string;
	message: string;
	status: number;
}

export type RequestMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export interface RequestOptions {
	params?: Record<string, string | number | boolean>;
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	body?: any;
	headers?: Record<string, string>;
}

// API Response Types
export interface ExchangeStatus {
	exchange_active: boolean;
	trading_active: boolean;
}

export interface ExchangeSchedule {
	standard_hours: {
		open_time: string;
		close_time: string;
	};
	maintenance_windows?: Array<{
		start_datetime: string;
		end_datetime: string;
	}>;
}

export interface Market {
	ticker: string;
	event_ticker: string;
	market_type: string;
	title: string;
	subtitle: string;
	yes_sub_title: string;
	no_sub_title: string;
	open_time: string;
	close_time: string;
	expected_expiration_time: string;
	latest_expiration_time: string;
	status: string;
	can_close_early: boolean;
	category: string;
	risk_limit_cents: number;
	strike_type: string;
	floor_strike: number;
	cap_strike: number;
	last_price?: number;
	volume?: number;
	volume_24h?: number;
}

export interface MarketsResponse {
	markets: Market[];
	cursor?: string;
}

export interface MarketHistory {
	ticker: string;
	ts: number;
	yes_price: number;
	no_price: number;
	volume: number;
}

export interface MarketHistoryResponse {
	history: MarketHistory[];
	cursor?: string;
}

export interface BidAskDistribution {
	open: number;
	open_dollars: string;
	low: number;
	low_dollars: string;
	high: number;
	high_dollars: string;
	close: number;
	close_dollars: string;
}

export interface PriceDistribution {
	open: number | null;
	open_dollars: string | null;
	low: number | null;
	low_dollars: string | null;
	high: number | null;
	high_dollars: string | null;
	close: number | null;
	close_dollars: string | null;
	mean: number | null;
	mean_dollars: string | null;
	previous: number | null;
	previous_dollars: string | null;
	min: number | null;
	min_dollars: string | null;
	max: number | null;
	max_dollars: string | null;
}

export interface MarketCandlestick {
	end_period_ts: number;
	yes_bid: BidAskDistribution;
	yes_ask: BidAskDistribution;
	price: PriceDistribution;
	volume: number;
	open_interest: number;
}

export interface GetMarketCandlesticksResponse {
	ticker: string;
	candlesticks: MarketCandlestick[];
}

export interface OrderbookLevel {
	price: number;
	count: number;
}

export interface Orderbook {
	yes: OrderbookLevel[];
	no: OrderbookLevel[];
}

export interface Trade {
	trade_id: string;
	ticker: string;
	yes_price: number;
	no_price: number;
	count: number;
	created_time: string;
	taker_side: 'yes' | 'no';
}

export interface TradesResponse {
	trades: Trade[];
	cursor?: string;
}

export interface Event {
	event_ticker: string;
	series_ticker: string;
	title: string;
	subtitle?: string;
	category: string;
	mutually_exclusive: boolean;
	strike_date: string;
	markets: Market[];
}

export interface EventsResponse {
	events: Event[];
	cursor?: string;
}

export interface Series {
	series_ticker: string;
	title: string;
	frequency: string;
	category: string;
}

export interface SeriesResponse {
	series: Series[];
	cursor?: string;
}

export interface Balance {
	balance: number;
	payout: number;
}

export interface Position {
	ticker: string;
	market_ticker: string;
	position: number;
	total_traded: number;
	resting_order_count: number;
}

export interface PositionsResponse {
	positions: Position[];
	cursor?: string;
}

export interface Settlement {
	ticker: string;
	settled_time: string;
	revenue: number;
}

export interface SettlementsResponse {
	settlements: Settlement[];
	cursor?: string;
}

export interface Fill {
	fill_id: string;
	order_id: string;
	ticker: string;
	created_time: string;
	action: 'buy' | 'sell';
	side: 'yes' | 'no';
	count: number;
	yes_price: number;
	no_price: number;
	trade_id: string;
}

export interface FillsResponse {
	fills: Fill[];
	cursor?: string;
}

export interface Order {
	order_id: string;
	client_order_id?: string;
	ticker: string;
	action: 'buy' | 'sell';
	side: 'yes' | 'no';
	type: 'limit' | 'market';
	status: 'resting' | 'canceled' | 'executed';
	count: number;
	remaining_count: number;
	yes_price?: number;
	no_price?: number;
	created_time: string;
	expiration_ts?: number;
}

export interface OrdersResponse {
	orders: Order[];
	cursor?: string;
}

export interface CreateOrderRequest {
	ticker: string;
	action: 'buy' | 'sell';
	side: 'yes' | 'no';
	type: 'limit' | 'market';
	count: number;
	yes_price?: number;
	no_price?: number;
	expiration_ts?: number;
	client_order_id?: string;
}

export interface CreateOrderResponse {
	order: Order;
}

export interface BatchOrdersResponse {
	orders: Order[];
}

export interface User {
	member_id: string;
	email: string;
	name?: string;
	avatar_url?: string;
}

export interface Watchlist {
	tickers: string[];
}

// ===================
// Kalshi API Client Class
// ===================

export class KalshiApiClient {
	private baseUrl: string;
	private token: string | null = null;
	private apiKey: KalshiApiKeyAuth | null = null;
	private memberId: string | null = null;
	private onTokenExpired?: () => void;

	constructor(config: KalshiApiConfig = {}) {
		this.baseUrl = config.useDemo ? KALSHI_DEMO_URL : KALSHI_BASE_URL;
		this.token = config.token || null;
		this.apiKey = config.apiKey || null;
		this.onTokenExpired = config.onTokenExpired;
	}

	// ===================
	// Authentication Methods
	// ===================

	/**
	 * Login to Kalshi and receive authentication token
	 */
	async login(credentials: KalshiAuthCredentials): Promise<KalshiAuthResponse> {
		const response = await this.request<KalshiAuthResponse>('POST', '/login', {
			body: credentials,
		});

		this.token = response.token;
		this.memberId = response.member_id;

		return response;
	}

	/**
	 * Logout and invalidate the current token
	 */
	async logout(): Promise<void> {
		await this.request('POST', '/logout');
		this.token = null;
		this.memberId = null;
	}

	/**
	 * Set authentication token manually
	 */
	setToken(token: string): void {
		this.token = token;
	}

	/**
	 * Get current authentication token
	 */
	getToken(): string | null {
		return this.token;
	}

	/**
	 * Set API key for authentication
	 */
	setApiKey(apiKey: KalshiApiKeyAuth): void {
		this.apiKey = apiKey;
	}

	/**
	 * Get current API key
	 */
	getApiKey(): KalshiApiKeyAuth | null {
		return this.apiKey;
	}

	/**
	 * Check if client is authenticated (either token or API key)
	 */
	isAuthenticated(): boolean {
		return this.token !== null || this.apiKey !== null;
	}

	/**
	 * Get member ID
	 */
	getMemberId(): string | null {
		return this.memberId;
	}

	/**
	 * Generate authentication headers for API key
	 * Uses RSA-PSS with SHA-256 to sign the request as per Kalshi API spec
	 * Reference: https://docs.kalshi.com/getting_started/api_keys
	 */
	private async generateApiKeyHeaders(
		method: string,
		path: string,
		timestamp: number
	): Promise<Record<string, string>> {
		if (!this.apiKey) {
			return {};
		}

		// Strip query parameters from path before signing
		const pathWithoutQuery = path.split('?')[0];

		// Create the message to sign: timestamp + method + path (without query params)
		const message = `${timestamp}${method}${pathWithoutQuery}`;

		try {
			// For Node.js environment (server-side)
			if (typeof window === 'undefined') {
				const crypto = await import('crypto');

				// Sign using RSA-PSS
				const sign = crypto.createSign('RSA-SHA256');
				sign.update(message);
				sign.end();

				const signature = sign.sign(
					{
						key: this.apiKey.privateKey,
						padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
						saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST,
					},
					'base64'
				);

				return {
					'KALSHI-ACCESS-KEY': this.apiKey.apiKeyId,
					'KALSHI-ACCESS-SIGNATURE': signature,
					'KALSHI-ACCESS-TIMESTAMP': timestamp.toString(),
				};
			} else {
				// Browser environment - should not be used with private keys!
				throw new Error(
					'API key authentication is only supported in server-side environments'
				);
			}
		} catch (error) {
			logger.error('Failed to sign request:', error);
			throw new Error(
				'Failed to generate API key signature. Ensure your private key is valid.'
			);
		}
	}

	// ===================
	// Generic Request Method
	// ===================

	/**
	 * Make an authenticated request to the Kalshi API
	 */
	async request<T = unknown>(
		method: RequestMethod,
		path: string,
		options: RequestOptions = {}
	): Promise<T> {
		const { params, body, headers = {} } = options;

		// Build URL with query parameters
		const url = new URL(`${this.baseUrl}${path}`);
		if (params) {
			Object.entries(params).forEach(([key, value]) => {
				url.searchParams.append(key, String(value));
			});
		}

		// Build headers
		const requestHeaders: Record<string, string> = {
			'Content-Type': 'application/json',
			...headers,
		};

		// Add authentication - prefer API key over token
		if (this.apiKey) {
			const timestamp = Date.now();
			// Extract the full path from the URL for signing (includes /trade-api/v2)
			const fullPath = new URL(`${this.baseUrl}${path}`).pathname;
			const apiKeyHeaders = await this.generateApiKeyHeaders(
				method,
				fullPath,
				timestamp
			);
			Object.assign(requestHeaders, apiKeyHeaders);
		} else if (this.token) {
			requestHeaders['Authorization'] = `Bearer ${this.token}`;
		}

		// Build fetch options
		const fetchOptions: RequestInit = {
			method,
			headers: requestHeaders,
		};

		if (body && (method === 'POST' || method === 'PUT')) {
			fetchOptions.body = JSON.stringify(body);
		}

		try {
			const response = await fetch(url.toString(), fetchOptions);

			// Handle non-OK responses
			if (!response.ok) {
				const errorData = await response.json().catch(() => ({
					error: 'Unknown error',
					message: response.statusText,
				}));

				// Handle token expiration
				if (response.status === 401 && this.token) {
					this.token = null;
					this.memberId = null;
					if (this.onTokenExpired) {
						this.onTokenExpired();
					}
				}

				throw {
					error: errorData.error || 'API Error',
					message: errorData.message || response.statusText,
					status: response.status,
				} as KalshiApiError;
			}

			// Handle empty responses
			const contentType = response.headers.get('content-type');
			if (contentType && contentType.includes('application/json')) {
				return await response.json();
			}

			return {} as T;
		} catch (error) {
			if (error && typeof error === 'object' && 'status' in error) {
				throw error;
			}

			throw {
				error: 'Network Error',
				message:
					error instanceof Error ? error.message : 'Failed to connect to API',
				status: 0,
			} as KalshiApiError;
		}
	}

	// ===================
	// Exchange Methods
	// ===================

	/**
	 * Get exchange status
	 */
	async getExchangeStatus(): Promise<ExchangeStatus> {
		return this.request<ExchangeStatus>('GET', '/exchange/status');
	}

	/**
	 * Get exchange schedule
	 */
	async getExchangeSchedule(): Promise<ExchangeSchedule> {
		return this.request<ExchangeSchedule>('GET', '/exchange/schedule');
	}

	// ===================
	// Market Methods
	// ===================

	/**
	 * Get list of markets
	 */
	async getMarkets(params?: {
		limit?: number;
		cursor?: string;
		event_ticker?: string;
		series_ticker?: string;
		status?: string;
	}): Promise<MarketsResponse> {
		return this.request<MarketsResponse>('GET', '/markets', { params });
	}

	/**
	 * Get specific market by ticker
	 */
	async getMarket(ticker: string): Promise<{ market: Market }> {
		return this.request<{ market: Market }>('GET', `/markets/${ticker}`);
	}

	/**
	 * Get market history
	 */
	async getMarketHistory(
		ticker: string,
		params?: {
			limit?: number;
			cursor?: string;
			min_ts?: number;
			max_ts?: number;
		}
	): Promise<MarketHistoryResponse> {
		return this.request<MarketHistoryResponse>(
			'GET',
			`/markets/${ticker}/history`,
			{ params }
		);
	}

	/**
	 * Get market candlesticks
	 * Provides OHLC (Open, High, Low, Close) data for market prices
	 * Reference: https://docs.kalshi.com/api-reference/market/get-market-candlesticks
	 */
	async getMarketCandlesticks(
		seriesTicker: string,
		ticker: string,
		params: {
			start_ts: number;
			end_ts: number;
			period_interval: 1 | 60 | 1440; // 1 minute, 1 hour, or 1 day
		}
	): Promise<GetMarketCandlesticksResponse> {
		return this.request<GetMarketCandlesticksResponse>(
			'GET',
			`/series/${seriesTicker}/markets/${ticker}/candlesticks`,
			{ params }
		);
	}

	/**
	 * Get market candlesticks with automatic series_ticker lookup
	 * This is a convenience method that fetches the market details first
	 * to get the series_ticker, then fetches candlesticks
	 */
	async getMarketCandlesticksAuto(
		ticker: string,
		params: {
			start_ts: number;
			end_ts: number;
			period_interval: 1 | 60 | 1440; // 1 minute, 1 hour, or 1 day
		}
	): Promise<GetMarketCandlesticksResponse> {
		// First, get the market to find its event_ticker
		const { market } = await this.getMarket(ticker);

		// Then get the event to find its series_ticker
		const { event } = await this.getEvent(market.event_ticker);

		// Finally, get the candlesticks
		return this.getMarketCandlesticks(event.series_ticker, ticker, params);
	}

	/**
	 * Get market orderbook
	 */
	async getMarketOrderbook(
		ticker: string,
		params?: { depth?: number }
	): Promise<{ orderbook: Orderbook }> {
		return this.request<{ orderbook: Orderbook }>(
			'GET',
			`/markets/${ticker}/orderbook`,
			{ params }
		);
	}

	/**
	 * Get trades across all markets
	 */
	async getTrades(params?: {
		limit?: number;
		cursor?: string;
		ticker?: string;
		min_ts?: number;
		max_ts?: number;
	}): Promise<TradesResponse> {
		return this.request<TradesResponse>('GET', '/markets/trades', { params });
	}

	/**
	 * Get trades for specific market
	 */
	async getMarketTrades(
		ticker: string,
		params?: {
			limit?: number;
			cursor?: string;
			min_ts?: number;
			max_ts?: number;
		}
	): Promise<TradesResponse> {
		return this.request<TradesResponse>('GET', `/markets/${ticker}/trades`, {
			params,
		});
	}

	// ===================
	// Event Methods
	// ===================

	/**
	 * Get list of events
	 */
	async getEvents(params?: {
		limit?: number;
		cursor?: string;
		series_ticker?: string;
		status?: string;
	}): Promise<EventsResponse> {
		return this.request<EventsResponse>('GET', '/events', { params });
	}

	/**
	 * Get specific event
	 */
	async getEvent(eventTicker: string): Promise<{ event: Event }> {
		return this.request<{ event: Event }>('GET', `/events/${eventTicker}`);
	}

	// ===================
	// Series Methods
	// ===================

	/**
	 * Get list of series
	 */
	async getSeries(params?: {
		limit?: number;
		cursor?: string;
	}): Promise<SeriesResponse> {
		return this.request<SeriesResponse>('GET', '/series', { params });
	}

	/**
	 * Get specific series
	 */
	async getSeriesByTicker(seriesTicker: string): Promise<{ series: Series }> {
		return this.request<{ series: Series }>('GET', `/series/${seriesTicker}`);
	}

	// ===================
	// Portfolio Methods (Authenticated)
	// ===================

	/**
	 * Get account balance
	 */
	async getBalance(): Promise<Balance> {
		return this.request<Balance>('GET', '/portfolio/balance');
	}

	/**
	 * Get current positions
	 */
	async getPositions(params?: {
		limit?: number;
		cursor?: string;
		ticker?: string;
		settlement_status?: string;
	}): Promise<PositionsResponse> {
		return this.request<PositionsResponse>('GET', '/portfolio/positions', {
			params,
		});
	}

	/**
	 * Get settlements
	 */
	async getSettlements(params?: {
		limit?: number;
		cursor?: string;
	}): Promise<SettlementsResponse> {
		return this.request<SettlementsResponse>('GET', '/portfolio/settlements', {
			params,
		});
	}

	/**
	 * Get fill history
	 */
	async getFills(params?: {
		limit?: number;
		cursor?: string;
		ticker?: string;
		min_ts?: number;
		max_ts?: number;
	}): Promise<FillsResponse> {
		return this.request<FillsResponse>('GET', '/portfolio/fills', { params });
	}

	// ===================
	// Order Methods (Authenticated)
	// ===================

	/**
	 * Get all orders
	 */
	async getOrders(params?: {
		limit?: number;
		cursor?: string;
		ticker?: string;
		status?: string;
	}): Promise<OrdersResponse> {
		return this.request<OrdersResponse>('GET', '/portfolio/orders', { params });
	}

	/**
	 * Create a new order
	 */
	async createOrder(order: CreateOrderRequest): Promise<CreateOrderResponse> {
		return this.request<CreateOrderResponse>('POST', '/portfolio/orders', {
			body: order,
		});
	}

	/**
	 * Get specific order
	 */
	async getOrder(orderId: string): Promise<{ order: Order }> {
		return this.request<{ order: Order }>(
			'GET',
			`/portfolio/orders/${orderId}`
		);
	}

	/**
	 * Cancel an order
	 */
	async cancelOrder(orderId: string): Promise<{ order: Order }> {
		return this.request<{ order: Order }>(
			'DELETE',
			`/portfolio/orders/${orderId}`
		);
	}

	/**
	 * Decrease order quantity
	 */
	async decreaseOrder(
		orderId: string,
		decreaseBy: number
	): Promise<{ order: Order }> {
		return this.request<{ order: Order }>(
			'POST',
			`/portfolio/orders/${orderId}/decrease`,
			{
				body: { reduce_by: decreaseBy },
			}
		);
	}

	/**
	 * Batch create orders
	 */
	async batchCreateOrders(
		orders: CreateOrderRequest[]
	): Promise<BatchOrdersResponse> {
		return this.request<BatchOrdersResponse>(
			'POST',
			'/portfolio/orders/batches',
			{
				body: { orders },
			}
		);
	}

	/**
	 * Batch cancel orders
	 */
	async batchCancelOrders(orderIds: string[]): Promise<BatchOrdersResponse> {
		return this.request<BatchOrdersResponse>(
			'DELETE',
			'/portfolio/orders/batches',
			{
				body: { ids: orderIds },
			}
		);
	}

	// ===================
	// User Methods (Authenticated)
	// ===================

	/**
	 * Get user information
	 */
	async getUser(): Promise<User> {
		return this.request<User>('GET', '/users/me');
	}

	/**
	 * Get watchlist
	 */
	async getWatchlist(): Promise<Watchlist> {
		return this.request<Watchlist>('GET', '/portfolio/watchlist');
	}
}

// ===================
// Utility Functions
// ===================

/**
 * Load private key from file (server-side only)
 * @param filePath Path to the private key file (e.g., 'secrets/private-key.pem')
 */
export async function loadPrivateKeyFromFile(
	filePath: string
): Promise<string> {
	if (typeof window !== 'undefined') {
		throw new Error(
			'loadPrivateKeyFromFile can only be used in server-side environments'
		);
	}

	try {
		const fs = getFsPromises();
		const path = getPath();

		// Resolve the file path relative to the project root
		const absolutePath = path.resolve(process.cwd(), filePath);
		const privateKeyPem = await fs.readFile(absolutePath, 'utf8');

		return privateKeyPem;
	} catch (error) {
		const errorMessage = error instanceof Error ? error.message : String(error);
		logger.error(`Failed to load private key from ${filePath}:`, error);
		throw new Error(
			`Failed to load private key from file: ${filePath}. ${errorMessage}. Ensure the file exists and is readable.`
		);
	}
}

/**
 * Load private key synchronously (server-side only)
 * @param filePath Path to the private key file (e.g., 'secrets/private-key.pem')
 */
export function loadPrivateKeyFromFileSync(filePath: string): string {
	if (typeof window !== 'undefined') {
		throw new Error(
			'loadPrivateKeyFromFileSync can only be used in server-side environments'
		);
	}

	try {
		const fs = getFsSync();
		const path = getPath();

		// Resolve the file path relative to the project root
		const absolutePath = path.resolve(process.cwd(), filePath);
		const privateKeyPem = fs.readFileSync(absolutePath, 'utf8');

		return privateKeyPem;
	} catch (error) {
		const errorMessage = error instanceof Error ? error.message : String(error);
		logger.error(`Failed to load private key from ${filePath}:`, error);
		throw new Error(
			`Failed to load private key from file: ${filePath}. ${errorMessage}. Ensure the file exists and is readable.`
		);
	}
}

// ===================
// Factory Functions
// ===================

/**
 * Create a new Kalshi API client instance
 */
export function createKalshiClient(
	config: KalshiApiConfig = {}
): KalshiApiClient {
	return new KalshiApiClient(config);
}

/**
 * Create a demo Kalshi API client instance
 */
export function createDemoKalshiClient(
	config: Omit<KalshiApiConfig, 'useDemo'> = {}
): KalshiApiClient {
	return new KalshiApiClient({ ...config, useDemo: true });
}

/**
 * Create a Kalshi API client from environment variables
 * Supports both direct private key and file path
 *
 * Environment variables:
 * - KALSHI_API_KEY_ID (required): Your API key ID
 * - KALSHI_PRIVATE_KEY (optional): Private key content OR file path (e.g., 'secrets/private-key.pem')
 * - KALSHI_PRIVATE_KEY_PATH (optional): Path to private key file (alternative to KALSHI_PRIVATE_KEY)
 * - KALSHI_USE_DEMO (optional): Set to 'true' for demo environment
 */
export function createKalshiClientFromEnv(): KalshiApiClient {
	const apiKeyId = process.env.KALSHI_API_KEY_ID;
	const privateKeyEnv = process.env.KALSHI_PRIVATE_KEY;
	const privateKeyPath = process.env.KALSHI_PRIVATE_KEY_PATH;
	const useDemo = process.env.KALSHI_USE_DEMO === 'true';

	if (!apiKeyId) {
		throw new Error('KALSHI_API_KEY_ID environment variable must be set');
	}

	let privateKey: string;

	// Priority: 1. KALSHI_PRIVATE_KEY_PATH, 2. KALSHI_PRIVATE_KEY as file path, 3. KALSHI_PRIVATE_KEY as content
	if (privateKeyPath) {
		// Load from explicit file path
		privateKey = loadPrivateKeyFromFileSync(privateKeyPath);
	} else if (privateKeyEnv) {
		// Check if it's a file path or the key content itself
		if (
			privateKeyEnv.endsWith('.pem') ||
			privateKeyEnv.includes('/') ||
			privateKeyEnv.includes('\\')
		) {
			// Looks like a file path
			privateKey = loadPrivateKeyFromFileSync(privateKeyEnv);
		} else {
			// Treat as the actual key content
			privateKey = privateKeyEnv;
		}
	} else {
		throw new Error(
			'Either KALSHI_PRIVATE_KEY or KALSHI_PRIVATE_KEY_PATH environment variable must be set'
		);
	}

	return new KalshiApiClient({
		useDemo,
		apiKey: {
			apiKeyId,
			privateKey,
		},
	});
}

/**
 * Create a Kalshi API client with private key from file
 * @param apiKeyId Your API key ID
 * @param privateKeyPath Path to private key file (e.g., 'secrets/private-key.pem')
 * @param useDemo Whether to use demo environment (default: false)
 */
export function createKalshiClientFromFile(
	apiKeyId: string,
	privateKeyPath: string,
	useDemo = false
): KalshiApiClient {
	const privateKey = loadPrivateKeyFromFileSync(privateKeyPath);

	return new KalshiApiClient({
		useDemo,
		apiKey: {
			apiKeyId,
			privateKey,
		},
	});
}

/**
 * Create a Kalshi API client with private key from file (async)
 * @param apiKeyId Your API key ID
 * @param privateKeyPath Path to private key file (e.g., 'secrets/private-key.pem')
 * @param useDemo Whether to use demo environment (default: false)
 */
export async function createKalshiClientFromFileAsync(
	apiKeyId: string,
	privateKeyPath: string,
	useDemo = false
): Promise<KalshiApiClient> {
	const privateKey = await loadPrivateKeyFromFile(privateKeyPath);

	return new KalshiApiClient({
		useDemo,
		apiKey: {
			apiKeyId,
			privateKey,
		},
	});
}

/**
 * Get Kalshi API configuration from environment variables
 */
export function getKalshiConfigFromEnv(): KalshiApiConfig {
	const apiKeyId = process.env.KALSHI_API_KEY_ID;
	const privateKeyEnv = process.env.KALSHI_PRIVATE_KEY;
	const privateKeyPath = process.env.KALSHI_PRIVATE_KEY_PATH;
	const useDemo = process.env.KALSHI_USE_DEMO === 'true';

	const config: KalshiApiConfig = {
		useDemo,
	};

	if (apiKeyId && (privateKeyEnv || privateKeyPath)) {
		let privateKey: string;

		if (privateKeyPath) {
			privateKey = loadPrivateKeyFromFileSync(privateKeyPath);
		} else if (privateKeyEnv) {
			if (
				privateKeyEnv.endsWith('.pem') ||
				privateKeyEnv.includes('/') ||
				privateKeyEnv.includes('\\')
			) {
				privateKey = loadPrivateKeyFromFileSync(privateKeyEnv);
			} else {
				privateKey = privateKeyEnv;
			}
		} else {
			return config;
		}

		config.apiKey = {
			apiKeyId,
			privateKey,
		};
	}

	return config;
}
