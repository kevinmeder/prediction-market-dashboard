import {
	clearExpiredMarketDataCache,
	clearMarketDataCache,
	getCachedMarketData,
	getCachedMarketDataBulk,
	setCachedMarketData,
	setCachedMarketDataBulk,
	type CachedMarketData,
} from '@/lib/market-data-cache';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Mock localStorage
const localStorageMock = (() => {
	let store: Record<string, string> = {};
	return {
		getItem: vi.fn((key: string) => store[key] || null),
		setItem: vi.fn((key: string, value: string) => {
			store[key] = value;
		}),
		removeItem: vi.fn((key: string) => {
			delete store[key];
		}),
		clear: vi.fn(() => {
			store = {};
		}),
		get length() {
			return Object.keys(store).length;
		},
		key: vi.fn((index: number) => Object.keys(store)[index] || null),
	};
})();

// Setup global window and localStorage
vi.stubGlobal('window', { localStorage: localStorageMock });
vi.stubGlobal('localStorage', localStorageMock);

const CACHE_PREFIX = 'market_data_';

describe('market-data-cache', () => {
	beforeEach(() => {
		localStorageMock.clear();
		vi.clearAllMocks();
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	describe('getCachedMarketData', () => {
		it('should return null when no data cached', () => {
			const result = getCachedMarketData('MARKET-A');
			expect(result).toBeNull();
		});

		it('should return cached data when valid', () => {
			const cachedData: CachedMarketData = {
				ticker: 'MARKET-A',
				title: 'Test Market',
				status: 'active',
				price: 60,
				yes_sub_title: 'Yes',
				no_sub_title: 'No',
				volume: 1000,
				cachedAt: Date.now(),
			};
			localStorageMock.setItem(
				`${CACHE_PREFIX}MARKET-A`,
				JSON.stringify(cachedData)
			);

			const result = getCachedMarketData('MARKET-A');

			expect(result).toEqual(cachedData);
		});

		it('should return null for expired cache', () => {
			const fiveMinutesAgo = Date.now() - 6 * 60 * 1000; // 6 minutes ago (past 5 min TTL)
			const cachedData: CachedMarketData = {
				ticker: 'MARKET-A',
				title: 'Test Market',
				status: 'active',
				price: 60,
				yes_sub_title: 'Yes',
				no_sub_title: 'No',
				volume: 1000,
				cachedAt: fiveMinutesAgo,
			};
			localStorageMock.setItem(
				`${CACHE_PREFIX}MARKET-A`,
				JSON.stringify(cachedData)
			);

			const result = getCachedMarketData('MARKET-A');

			expect(result).toBeNull();
		});

		it('should remove expired cache entry', () => {
			const expiredTime = Date.now() - 6 * 60 * 1000;
			const cachedData: CachedMarketData = {
				ticker: 'MARKET-A',
				title: 'Test Market',
				status: 'active',
				price: 60,
				yes_sub_title: 'Yes',
				no_sub_title: 'No',
				volume: 1000,
				cachedAt: expiredTime,
			};
			localStorageMock.setItem(
				`${CACHE_PREFIX}MARKET-A`,
				JSON.stringify(cachedData)
			);

			getCachedMarketData('MARKET-A');

			expect(localStorageMock.removeItem).toHaveBeenCalledWith(
				`${CACHE_PREFIX}MARKET-A`
			);
		});

		it('should handle invalid JSON gracefully', () => {
			localStorageMock.setItem(`${CACHE_PREFIX}MARKET-A`, 'invalid json');

			const result = getCachedMarketData('MARKET-A');

			expect(result).toBeNull();
		});
	});

	describe('setCachedMarketData', () => {
		it('should store market data with timestamp', () => {
			const now = Date.now();
			vi.setSystemTime(now);

			setCachedMarketData({
				ticker: 'MARKET-A',
				title: 'Test Market',
				status: 'active',
				price: 60,
				yes_sub_title: 'Yes',
				no_sub_title: 'No',
				volume: 1000,
			});

			const stored = JSON.parse(
				localStorageMock.getItem(`${CACHE_PREFIX}MARKET-A`) || '{}'
			);
			expect(stored.ticker).toBe('MARKET-A');
			expect(stored.price).toBe(60);
			expect(stored.cachedAt).toBe(now);
		});

		it('should overwrite existing cache', () => {
			setCachedMarketData({
				ticker: 'MARKET-A',
				title: 'Test Market',
				status: 'active',
				price: 60,
				yes_sub_title: 'Yes',
				no_sub_title: 'No',
				volume: 1000,
			});

			setCachedMarketData({
				ticker: 'MARKET-A',
				title: 'Test Market Updated',
				status: 'active',
				price: 75,
				yes_sub_title: 'Yes',
				no_sub_title: 'No',
				volume: 2000,
			});

			const stored = JSON.parse(
				localStorageMock.getItem(`${CACHE_PREFIX}MARKET-A`) || '{}'
			);
			expect(stored.price).toBe(75);
			expect(stored.title).toBe('Test Market Updated');
		});
	});

	describe('getCachedMarketDataBulk', () => {
		it('should return empty map when no data cached', () => {
			const result = getCachedMarketDataBulk(['MARKET-A', 'MARKET-B']);
			expect(result.size).toBe(0);
		});

		it('should return cached data for multiple tickers', () => {
			const now = Date.now();
			const dataA: CachedMarketData = {
				ticker: 'MARKET-A',
				title: 'Market A',
				status: 'active',
				price: 60,
				yes_sub_title: 'Yes',
				no_sub_title: 'No',
				volume: 1000,
				cachedAt: now,
			};
			const dataB: CachedMarketData = {
				ticker: 'MARKET-B',
				title: 'Market B',
				status: 'active',
				price: 40,
				yes_sub_title: 'Yes',
				no_sub_title: 'No',
				volume: 500,
				cachedAt: now,
			};

			localStorageMock.setItem(
				`${CACHE_PREFIX}MARKET-A`,
				JSON.stringify(dataA)
			);
			localStorageMock.setItem(
				`${CACHE_PREFIX}MARKET-B`,
				JSON.stringify(dataB)
			);

			const result = getCachedMarketDataBulk([
				'MARKET-A',
				'MARKET-B',
				'MARKET-C',
			]);

			expect(result.size).toBe(2);
			expect(result.get('MARKET-A')?.price).toBe(60);
			expect(result.get('MARKET-B')?.price).toBe(40);
			expect(result.has('MARKET-C')).toBe(false);
		});
	});

	describe('setCachedMarketDataBulk', () => {
		it('should store multiple market data entries', () => {
			const now = Date.now();
			vi.setSystemTime(now);

			setCachedMarketDataBulk([
				{
					ticker: 'MARKET-A',
					title: 'Market A',
					status: 'active',
					price: 60,
					yes_sub_title: 'Yes',
					no_sub_title: 'No',
					volume: 1000,
				},
				{
					ticker: 'MARKET-B',
					title: 'Market B',
					status: 'active',
					price: 40,
					yes_sub_title: 'Yes',
					no_sub_title: 'No',
					volume: 500,
				},
			]);

			const storedA = JSON.parse(
				localStorageMock.getItem(`${CACHE_PREFIX}MARKET-A`) || '{}'
			);
			const storedB = JSON.parse(
				localStorageMock.getItem(`${CACHE_PREFIX}MARKET-B`) || '{}'
			);

			expect(storedA.ticker).toBe('MARKET-A');
			expect(storedB.ticker).toBe('MARKET-B');
		});
	});

	describe('clearMarketDataCache', () => {
		it('should remove all market data cache entries', () => {
			setCachedMarketData({
				ticker: 'MARKET-A',
				title: 'Market A',
				status: 'active',
				price: 60,
				yes_sub_title: 'Yes',
				no_sub_title: 'No',
				volume: 1000,
			});
			setCachedMarketData({
				ticker: 'MARKET-B',
				title: 'Market B',
				status: 'active',
				price: 40,
				yes_sub_title: 'Yes',
				no_sub_title: 'No',
				volume: 500,
			});

			// Simulate localStorage.key() behavior for iteration
			const keys = [`${CACHE_PREFIX}MARKET-A`, `${CACHE_PREFIX}MARKET-B`];
			localStorageMock.key.mockImplementation(
				(index: number) => keys[index] || null
			);
			Object.defineProperty(localStorageMock, 'length', { value: keys.length });

			clearMarketDataCache();

			expect(localStorageMock.removeItem).toHaveBeenCalled();
		});

		it('should not remove non-cache entries', () => {
			localStorageMock.setItem('other-key', 'other-value');
			localStorageMock.setItem(`${CACHE_PREFIX}MARKET-A`, '{}');

			const keys = ['other-key', `${CACHE_PREFIX}MARKET-A`];
			localStorageMock.key.mockImplementation(
				(index: number) => keys[index] || null
			);
			Object.defineProperty(localStorageMock, 'length', { value: keys.length });

			clearMarketDataCache();

			// Should only remove market_data_ prefixed keys
			expect(localStorageMock.removeItem).toHaveBeenCalledWith(
				`${CACHE_PREFIX}MARKET-A`
			);
		});
	});

	describe('clearExpiredMarketDataCache', () => {
		it('should remove only expired entries', () => {
			const now = Date.now();
			vi.setSystemTime(now);

			const freshData: CachedMarketData = {
				ticker: 'MARKET-FRESH',
				title: 'Fresh Market',
				status: 'active',
				price: 60,
				yes_sub_title: 'Yes',
				no_sub_title: 'No',
				volume: 1000,
				cachedAt: now,
			};

			const expiredData: CachedMarketData = {
				ticker: 'MARKET-EXPIRED',
				title: 'Expired Market',
				status: 'active',
				price: 40,
				yes_sub_title: 'Yes',
				no_sub_title: 'No',
				volume: 500,
				cachedAt: now - 6 * 60 * 1000, // 6 minutes ago
			};

			localStorageMock.setItem(
				`${CACHE_PREFIX}MARKET-FRESH`,
				JSON.stringify(freshData)
			);
			localStorageMock.setItem(
				`${CACHE_PREFIX}MARKET-EXPIRED`,
				JSON.stringify(expiredData)
			);

			const keys = [
				`${CACHE_PREFIX}MARKET-FRESH`,
				`${CACHE_PREFIX}MARKET-EXPIRED`,
			];
			localStorageMock.key.mockImplementation(
				(index: number) => keys[index] || null
			);
			Object.defineProperty(localStorageMock, 'length', { value: keys.length });

			clearExpiredMarketDataCache();

			// Should remove the expired one
			expect(localStorageMock.removeItem).toHaveBeenCalledWith(
				`${CACHE_PREFIX}MARKET-EXPIRED`
			);
		});

		it('should handle invalid JSON in cache', () => {
			localStorageMock.setItem(`${CACHE_PREFIX}MARKET-INVALID`, 'invalid json');

			const keys = [`${CACHE_PREFIX}MARKET-INVALID`];
			localStorageMock.key.mockImplementation(
				(index: number) => keys[index] || null
			);
			Object.defineProperty(localStorageMock, 'length', { value: keys.length });

			expect(() => clearExpiredMarketDataCache()).not.toThrow();
			expect(localStorageMock.removeItem).toHaveBeenCalledWith(
				`${CACHE_PREFIX}MARKET-INVALID`
			);
		});
	});
});
