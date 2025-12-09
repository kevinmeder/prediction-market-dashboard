/**
 * Market Data Cache
 * Caches market data in localStorage using ticker as key
 * Can be used across the application for consistent market data access
 */

import { logger } from './logger';

export interface CachedMarketData {
	ticker: string;
	title: string;
	status: string;
	price: number;
	yes_sub_title: string;
	no_sub_title: string;
	volume: number;
	cachedAt: number; // timestamp
}

const CACHE_PREFIX = 'market_data_';
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes in milliseconds

/**
 * Check if we're running on the client side
 */
function isClient(): boolean {
	return typeof window !== 'undefined';
}

/**
 * Get the localStorage key for a ticker
 */
function getCacheKey(ticker: string): string {
	return `${CACHE_PREFIX}${ticker}`;
}

/**
 * Get cached market data from localStorage
 * Returns null if not found or expired
 */
export function getCachedMarketData(ticker: string): CachedMarketData | null {
	if (!isClient()) return null;

	try {
		const key = getCacheKey(ticker);
		const cached = localStorage.getItem(key);

		if (!cached) return null;

		const data: CachedMarketData = JSON.parse(cached);

		// Check if cache is expired
		if (Date.now() - data.cachedAt > CACHE_TTL) {
			localStorage.removeItem(key);
			return null;
		}

		return data;
	} catch {
		return null;
	}
}

/**
 * Save market data to localStorage
 */
export function setCachedMarketData(
	data: Omit<CachedMarketData, 'cachedAt'>
): void {
	if (!isClient()) return;

	try {
		const key = getCacheKey(data.ticker);
		const cacheData: CachedMarketData = {
			...data,
			cachedAt: Date.now(),
		};
		localStorage.setItem(key, JSON.stringify(cacheData));
	} catch {
		// localStorage might be full or disabled
		logger.warn('Failed to cache market data for', data.ticker);
	}
}

/**
 * Get multiple cached market data entries
 */
export function getCachedMarketDataBulk(
	tickers: string[]
): Map<string, CachedMarketData> {
	const result = new Map<string, CachedMarketData>();

	if (!isClient()) return result;

	tickers.forEach((ticker) => {
		const cached = getCachedMarketData(ticker);
		if (cached) {
			result.set(ticker, cached);
		}
	});

	return result;
}

/**
 * Save multiple market data entries to localStorage
 */
export function setCachedMarketDataBulk(
	dataList: Array<Omit<CachedMarketData, 'cachedAt'>>
): void {
	dataList.forEach((data) => setCachedMarketData(data));
}

/**
 * Clear all cached market data
 */
export function clearMarketDataCache(): void {
	if (!isClient()) return;

	try {
		const keysToRemove: string[] = [];
		for (let i = 0; i < localStorage.length; i++) {
			const key = localStorage.key(i);
			if (key && key.startsWith(CACHE_PREFIX)) {
				keysToRemove.push(key);
			}
		}
		keysToRemove.forEach((key) => localStorage.removeItem(key));
	} catch {
		logger.warn('Failed to clear market data cache');
	}
}

/**
 * Clear expired cache entries
 */
export function clearExpiredMarketDataCache(): void {
	if (!isClient()) return;

	try {
		const keysToCheck: string[] = [];
		for (let i = 0; i < localStorage.length; i++) {
			const key = localStorage.key(i);
			if (key && key.startsWith(CACHE_PREFIX)) {
				keysToCheck.push(key);
			}
		}

		keysToCheck.forEach((key) => {
			try {
				const cached = localStorage.getItem(key);
				if (cached) {
					const data: CachedMarketData = JSON.parse(cached);
					if (Date.now() - data.cachedAt > CACHE_TTL) {
						localStorage.removeItem(key);
					}
				}
			} catch {
				localStorage.removeItem(key);
			}
		});
	} catch {
		logger.warn('Failed to clear expired market data cache');
	}
}
