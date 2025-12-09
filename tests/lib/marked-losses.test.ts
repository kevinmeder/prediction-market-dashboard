import {
	clearAllMarkedLosses,
	getMarkedLosses,
	getTotalMarkedLosses,
	isMarkedAsLoss,
	markAsLoss,
	toggleMarkedAsLoss,
	unmarkAsLoss,
} from '@/lib/marked-losses';
import { beforeEach, describe, expect, it, vi } from 'vitest';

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

describe('marked-losses', () => {
	beforeEach(() => {
		localStorageMock.clear();
		vi.clearAllMocks();
	});

	describe('getMarkedLosses', () => {
		it('should return empty object when no losses marked', () => {
			const result = getMarkedLosses();
			expect(result).toEqual({});
		});

		it('should return stored losses', () => {
			const losses = {
				'MARKET-A': {
					ticker: 'MARKET-A',
					markedAt: 1234567890,
					lossAmount: 500,
				},
			};
			localStorageMock.setItem('marked-losses', JSON.stringify(losses));

			const result = getMarkedLosses();

			expect(result).toEqual(losses);
		});

		it('should handle invalid JSON gracefully', () => {
			localStorageMock.setItem('marked-losses', 'invalid json');

			const result = getMarkedLosses();

			expect(result).toEqual({});
		});
	});

	describe('isMarkedAsLoss', () => {
		it('should return false when ticker not marked', () => {
			expect(isMarkedAsLoss('MARKET-A')).toBe(false);
		});

		it('should return true when ticker is marked', () => {
			const losses = {
				'MARKET-A': {
					ticker: 'MARKET-A',
					markedAt: 1234567890,
					lossAmount: 500,
				},
			};
			localStorageMock.setItem('marked-losses', JSON.stringify(losses));

			expect(isMarkedAsLoss('MARKET-A')).toBe(true);
		});

		it('should return false for different ticker', () => {
			const losses = {
				'MARKET-A': {
					ticker: 'MARKET-A',
					markedAt: 1234567890,
					lossAmount: 500,
				},
			};
			localStorageMock.setItem('marked-losses', JSON.stringify(losses));

			expect(isMarkedAsLoss('MARKET-B')).toBe(false);
		});
	});

	describe('markAsLoss', () => {
		it('should mark a ticker as loss', () => {
			markAsLoss('MARKET-A', 500);

			const stored = JSON.parse(
				localStorageMock.getItem('marked-losses') || '{}'
			);
			expect(stored['MARKET-A']).toBeDefined();
			expect(stored['MARKET-A'].ticker).toBe('MARKET-A');
			expect(stored['MARKET-A'].lossAmount).toBe(500);
		});

		it('should include timestamp', () => {
			const before = Date.now();
			markAsLoss('MARKET-A', 500);
			const after = Date.now();

			const stored = JSON.parse(
				localStorageMock.getItem('marked-losses') || '{}'
			);
			expect(stored['MARKET-A'].markedAt).toBeGreaterThanOrEqual(before);
			expect(stored['MARKET-A'].markedAt).toBeLessThanOrEqual(after);
		});

		it('should allow marking multiple tickers', () => {
			markAsLoss('MARKET-A', 500);
			markAsLoss('MARKET-B', 300);

			const stored = JSON.parse(
				localStorageMock.getItem('marked-losses') || '{}'
			);
			expect(Object.keys(stored).length).toBe(2);
			expect(stored['MARKET-A']).toBeDefined();
			expect(stored['MARKET-B']).toBeDefined();
		});

		it('should overwrite existing loss for same ticker', () => {
			markAsLoss('MARKET-A', 500);
			markAsLoss('MARKET-A', 700);

			const stored = JSON.parse(
				localStorageMock.getItem('marked-losses') || '{}'
			);
			expect(stored['MARKET-A'].lossAmount).toBe(700);
		});
	});

	describe('unmarkAsLoss', () => {
		it('should remove a marked ticker', () => {
			markAsLoss('MARKET-A', 500);
			markAsLoss('MARKET-B', 300);

			unmarkAsLoss('MARKET-A');

			const stored = JSON.parse(
				localStorageMock.getItem('marked-losses') || '{}'
			);
			expect(stored['MARKET-A']).toBeUndefined();
			expect(stored['MARKET-B']).toBeDefined();
		});

		it('should handle unmarking non-existent ticker', () => {
			expect(() => unmarkAsLoss('NON-EXISTENT')).not.toThrow();
		});
	});

	describe('toggleMarkedAsLoss', () => {
		it('should mark as loss when not marked', () => {
			const result = toggleMarkedAsLoss('MARKET-A', 500);

			expect(result).toBe(true);
			expect(isMarkedAsLoss('MARKET-A')).toBe(true);
		});

		it('should unmark when already marked', () => {
			markAsLoss('MARKET-A', 500);

			const result = toggleMarkedAsLoss('MARKET-A', 500);

			expect(result).toBe(false);
			expect(isMarkedAsLoss('MARKET-A')).toBe(false);
		});

		it('should return correct state after toggle', () => {
			// First toggle: mark
			expect(toggleMarkedAsLoss('MARKET-A', 500)).toBe(true);
			// Second toggle: unmark
			expect(toggleMarkedAsLoss('MARKET-A', 500)).toBe(false);
			// Third toggle: mark again
			expect(toggleMarkedAsLoss('MARKET-A', 500)).toBe(true);
		});
	});

	describe('getTotalMarkedLosses', () => {
		it('should return 0 when no losses marked', () => {
			expect(getTotalMarkedLosses()).toBe(0);
		});

		it('should sum all marked losses', () => {
			markAsLoss('MARKET-A', 500);
			markAsLoss('MARKET-B', 300);
			markAsLoss('MARKET-C', 200);

			expect(getTotalMarkedLosses()).toBe(1000);
		});

		it('should handle single loss', () => {
			markAsLoss('MARKET-A', 500);

			expect(getTotalMarkedLosses()).toBe(500);
		});
	});

	describe('clearAllMarkedLosses', () => {
		it('should remove all marked losses', () => {
			markAsLoss('MARKET-A', 500);
			markAsLoss('MARKET-B', 300);

			clearAllMarkedLosses();

			expect(getMarkedLosses()).toEqual({});
			expect(getTotalMarkedLosses()).toBe(0);
		});

		it('should handle clearing when already empty', () => {
			expect(() => clearAllMarkedLosses()).not.toThrow();
			expect(getMarkedLosses()).toEqual({});
		});
	});
});
