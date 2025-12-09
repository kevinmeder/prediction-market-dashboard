/**
 * Market Data Service
 * Fetches market data from Kalshi API and handles caching
 */

import { Market, createKalshiClientFromEnv } from './kalshi-api-client';
import { logger } from './logger';
import {
	CachedMarketData,
	getCachedMarketData,
	setCachedMarketData,
} from './market-data-cache';

/**
 * Convert Market API response to CachedMarketData format
 */
export function marketToCachedData(
	market: Market
): Omit<CachedMarketData, 'cachedAt'> {
	return {
		ticker: market.ticker,
		title: market.title,
		status: market.status,
		price: market.last_price || 0,
		yes_sub_title: market.yes_sub_title,
		no_sub_title: market.no_sub_title,
		volume: market.volume || 0,
	};
}

/**
 * Fetch market data for a single ticker
 * Server-side function - use in Server Components
 */
export async function fetchMarketData(
	ticker: string
): Promise<Omit<CachedMarketData, 'cachedAt'> | null> {
	try {
		const client = createKalshiClientFromEnv();
		const { market } = await client.getMarket(ticker);
		return marketToCachedData(market);
	} catch (error) {
		logger.error(`Failed to fetch market data for ${ticker}:`, error);
		return null;
	}
}

/**
 * Fetch market data for multiple tickers
 * Server-side function - use in Server Components
 */
export async function fetchMarketDataBulk(
	tickers: string[]
): Promise<Map<string, Omit<CachedMarketData, 'cachedAt'>>> {
	const client = createKalshiClientFromEnv();
	const results = new Map<string, Omit<CachedMarketData, 'cachedAt'>>();

	await Promise.allSettled(
		tickers.map(async (ticker) => {
			try {
				const { market } = await client.getMarket(ticker);
				results.set(ticker, marketToCachedData(market));
			} catch (error) {
				logger.error(`Failed to fetch market data for ${ticker}:`, error);
			}
		})
	);

	return results;
}

/**
 * Get market data with localStorage caching (client-side only)
 * Returns cached data if available and not expired, otherwise returns null
 * Use this in client components before fetching fresh data
 */
export function getMarketDataFromCache(
	ticker: string
): Omit<CachedMarketData, 'cachedAt'> | null {
	const cached = getCachedMarketData(ticker);
	if (cached) {
		// eslint-disable-next-line @typescript-eslint/no-unused-vars
		const { cachedAt, ...data } = cached;
		return data;
	}
	return null;
}

/**
 * Save market data to localStorage cache (client-side only)
 * Call this after receiving fresh data from server
 */
export function saveMarketDataToCache(
	data: Omit<CachedMarketData, 'cachedAt'>
): void {
	setCachedMarketData(data);
}

/**
 * Save multiple market data entries to cache
 */
export function saveMarketDataBulkToCache(
	dataMap: Map<string, Omit<CachedMarketData, 'cachedAt'>>
): void {
	dataMap.forEach((data) => setCachedMarketData(data));
}
