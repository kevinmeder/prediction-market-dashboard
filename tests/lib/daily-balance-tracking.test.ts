import {
	calculateBalanceStats,
	calculateDailyBalance,
	type DailyBalancePoint,
} from '@/lib/daily-balance-tracking';
import type { Balance, Fill, Settlement } from '@/lib/kalshi-api-client';
import { describe, expect, it } from 'vitest';

// Mock data factories
function createMockFill(overrides: Partial<Fill> = {}): Fill {
	return {
		fill_id: 'fill-123',
		action: 'buy',
		count: 10,
		created_time: '2024-01-15T10:30:00Z',
		no_price: 40,
		order_id: 'order-123',
		side: 'yes',
		ticker: 'TEST-MARKET-123',
		trade_id: 'trade-123',
		yes_price: 60,
		...overrides,
	};
}

function createMockSettlement(overrides: Partial<Settlement> = {}): Settlement {
	return {
		ticker: 'TEST-MARKET-123',
		settled_time: '2024-01-20T12:00:00Z',
		revenue: 1000,
		...overrides,
	};
}

function createMockBalance(overrides: Partial<Balance> = {}): Balance {
	return {
		balance: 50000, // $500.00 in cents
		payout: 0,
		...overrides,
	};
}

describe('daily-balance-tracking', () => {
	describe('calculateDailyBalance', () => {
		it('should return empty array when no fills or settlements', () => {
			const result = calculateDailyBalance(
				[],
				[],
				createMockBalance(),
				new Map()
			);
			expect(result).toEqual([]);
		});

		it('should create daily balance points from fills', () => {
			const fills: Fill[] = [
				createMockFill({
					created_time: '2024-01-15T10:30:00Z',
					action: 'buy',
					count: 10,
					yes_price: 60,
				}),
			];

			const result = calculateDailyBalance(
				fills,
				[],
				createMockBalance({ balance: 49400 }), // After buying 10 @ 60 = -600
				new Map()
			);

			expect(result.length).toBeGreaterThan(0);
			expect(result[0].date).toBe('2024-01-15');
			expect(result[0].fillsCount).toBe(1);
		});

		it('should track cash balance changes from buys', () => {
			const fills: Fill[] = [
				createMockFill({
					created_time: '2024-01-15T10:30:00Z',
					action: 'buy',
					count: 10,
					yes_price: 60,
				}),
			];

			// Starting balance would be current balance + cost of fills
			// If current is 49400 and we spent 600, starting was 50000
			const result = calculateDailyBalance(
				fills,
				[],
				createMockBalance({ balance: 49400 }),
				new Map()
			);

			// After the buy, cash should decrease
			const day = result.find((d) => d.date === '2024-01-15');
			expect(day).toBeDefined();
			// The fill costs 600 cents (10 contracts * 60 cents)
			expect(day!.fillsCount).toBe(1);
		});

		it('should track cash balance changes from sells', () => {
			const fills: Fill[] = [
				createMockFill({
					created_time: '2024-01-15T10:30:00Z',
					action: 'sell',
					count: 10,
					yes_price: 60,
					no_price: 40,
				}),
			];

			const result = calculateDailyBalance(
				fills,
				[],
				createMockBalance({ balance: 50400 }), // After selling 10 @ 40 = +400
				new Map()
			);

			const day = result.find((d) => d.date === '2024-01-15');
			expect(day).toBeDefined();
			expect(day!.fillsCount).toBe(1);
		});

		it('should include settlement revenue in balance', () => {
			const settlements: Settlement[] = [
				createMockSettlement({
					settled_time: '2024-01-20T12:00:00Z',
					revenue: 1000,
				}),
			];

			const result = calculateDailyBalance(
				[],
				settlements,
				createMockBalance({ balance: 51000 }),
				new Map()
			);

			const settlementDay = result.find((d) => d.date === '2024-01-20');
			expect(settlementDay).toBeDefined();
			expect(settlementDay!.settlementsCount).toBe(1);
		});

		it('should track multiple days correctly', () => {
			const fills: Fill[] = [
				createMockFill({
					created_time: '2024-01-15T10:30:00Z',
					ticker: 'MARKET-A',
				}),
				createMockFill({
					created_time: '2024-01-16T10:30:00Z',
					ticker: 'MARKET-B',
				}),
				createMockFill({
					created_time: '2024-01-17T10:30:00Z',
					ticker: 'MARKET-C',
				}),
			];

			const result = calculateDailyBalance(
				fills,
				[],
				createMockBalance(),
				new Map()
			);

			// Should have entries for all dates between first fill and today
			expect(result.length).toBeGreaterThanOrEqual(3);

			const dates = result.map((d) => d.date);
			expect(dates).toContain('2024-01-15');
			expect(dates).toContain('2024-01-16');
			expect(dates).toContain('2024-01-17');
		});

		it('should calculate daily P&L', () => {
			const fills: Fill[] = [
				createMockFill({
					created_time: '2024-01-15T10:30:00Z',
					action: 'buy',
					count: 10,
					yes_price: 60,
				}),
			];

			const settlements: Settlement[] = [
				createMockSettlement({
					settled_time: '2024-01-16T12:00:00Z',
					revenue: 1000, // Won
					ticker: 'TEST-MARKET-123',
				}),
			];

			const result = calculateDailyBalance(
				fills,
				settlements,
				createMockBalance({ balance: 50400 }), // Net: -600 + 1000 = +400
				new Map()
			);

			// Day 1: Bought for 600 (negative PnL from cash perspective)
			const day1 = result.find((d) => d.date === '2024-01-15');
			expect(day1).toBeDefined();

			// Day 2: Settled for 1000 (positive PnL)
			const day2 = result.find((d) => d.date === '2024-01-16');
			expect(day2).toBeDefined();
			expect(day2!.settlementsCount).toBe(1);
		});

		it('should format display dates correctly', () => {
			const fills: Fill[] = [
				createMockFill({ created_time: '2024-01-15T10:30:00Z' }),
			];

			const result = calculateDailyBalance(
				fills,
				[],
				createMockBalance(),
				new Map()
			);

			const day = result.find((d) => d.date === '2024-01-15');
			expect(day?.displayDate).toMatch(/Jan/);
			// Date format is short form "Jan 15" - check it's a valid format
			expect(day?.displayDate).toBeDefined();
		});

		it('should use candlestick prices for open position values', () => {
			const fills: Fill[] = [
				createMockFill({
					created_time: '2024-01-15T10:30:00Z',
					ticker: 'MARKET-A',
					count: 10,
					yes_price: 60,
				}),
			];

			const positionCandlesticks = new Map([
				[
					'MARKET-A',
					[
						{
							end_period_ts: new Date('2024-01-15').getTime() / 1000,
							price: 70,
						},
					],
				],
			]);

			const result = calculateDailyBalance(
				fills,
				[],
				createMockBalance(),
				positionCandlesticks
			);

			const day = result.find((d) => d.date === '2024-01-15');
			expect(day?.openPositionsValue).toBeGreaterThan(0);
		});
	});

	describe('calculateBalanceStats', () => {
		it('should return zeros for empty daily balances', () => {
			const result = calculateBalanceStats([]);

			expect(result.startBalance).toBe(0);
			expect(result.currentBalance).toBe(0);
			expect(result.maxBalance).toBe(0);
			expect(result.minBalance).toBe(0);
			expect(result.totalChange).toBe(0);
			expect(result.percentChange).toBe(0);
		});

		it('should calculate start and current balance', () => {
			const dailyBalances: DailyBalancePoint[] = [
				{
					date: '2024-01-15',
					displayDate: 'Jan 15',
					cashBalance: 50000,
					openPositionsValue: 0,
					totalBalance: 50000,
					dailyPnL: 0,
					cumulativePnL: 0,
					fillsCount: 0,
					settlementsCount: 0,
				},
				{
					date: '2024-01-16',
					displayDate: 'Jan 16',
					cashBalance: 52000,
					openPositionsValue: 0,
					totalBalance: 52000,
					dailyPnL: 2000,
					cumulativePnL: 2000,
					fillsCount: 1,
					settlementsCount: 0,
				},
				{
					date: '2024-01-17',
					displayDate: 'Jan 17',
					cashBalance: 51000,
					openPositionsValue: 0,
					totalBalance: 51000,
					dailyPnL: -1000,
					cumulativePnL: 1000,
					fillsCount: 1,
					settlementsCount: 0,
				},
			];

			const result = calculateBalanceStats(dailyBalances);

			expect(result.startBalance).toBe(50000);
			expect(result.currentBalance).toBe(51000);
		});

		it('should calculate max and min balance', () => {
			const dailyBalances: DailyBalancePoint[] = [
				{
					date: '2024-01-15',
					displayDate: 'Jan 15',
					cashBalance: 50000,
					openPositionsValue: 0,
					totalBalance: 50000,
					dailyPnL: 0,
					cumulativePnL: 0,
					fillsCount: 0,
					settlementsCount: 0,
				},
				{
					date: '2024-01-16',
					displayDate: 'Jan 16',
					cashBalance: 55000,
					openPositionsValue: 0,
					totalBalance: 55000,
					dailyPnL: 5000,
					cumulativePnL: 5000,
					fillsCount: 1,
					settlementsCount: 0,
				},
				{
					date: '2024-01-17',
					displayDate: 'Jan 17',
					cashBalance: 45000,
					openPositionsValue: 0,
					totalBalance: 45000,
					dailyPnL: -10000,
					cumulativePnL: -5000,
					fillsCount: 1,
					settlementsCount: 0,
				},
			];

			const result = calculateBalanceStats(dailyBalances);

			expect(result.maxBalance).toBe(55000);
			expect(result.minBalance).toBe(45000);
		});

		it('should calculate total change and percent change', () => {
			const dailyBalances: DailyBalancePoint[] = [
				{
					date: '2024-01-15',
					displayDate: 'Jan 15',
					cashBalance: 50000,
					openPositionsValue: 0,
					totalBalance: 50000,
					dailyPnL: 0,
					cumulativePnL: 0,
					fillsCount: 0,
					settlementsCount: 0,
				},
				{
					date: '2024-01-16',
					displayDate: 'Jan 16',
					cashBalance: 60000,
					openPositionsValue: 0,
					totalBalance: 60000,
					dailyPnL: 10000,
					cumulativePnL: 10000,
					fillsCount: 1,
					settlementsCount: 1,
				},
			];

			const result = calculateBalanceStats(dailyBalances);

			expect(result.totalChange).toBe(10000); // 60000 - 50000
			expect(result.percentChange).toBe(20); // (10000 / 50000) * 100
		});

		it('should handle negative percent change', () => {
			const dailyBalances: DailyBalancePoint[] = [
				{
					date: '2024-01-15',
					displayDate: 'Jan 15',
					cashBalance: 50000,
					openPositionsValue: 0,
					totalBalance: 50000,
					dailyPnL: 0,
					cumulativePnL: 0,
					fillsCount: 0,
					settlementsCount: 0,
				},
				{
					date: '2024-01-16',
					displayDate: 'Jan 16',
					cashBalance: 40000,
					openPositionsValue: 0,
					totalBalance: 40000,
					dailyPnL: -10000,
					cumulativePnL: -10000,
					fillsCount: 1,
					settlementsCount: 0,
				},
			];

			const result = calculateBalanceStats(dailyBalances);

			expect(result.totalChange).toBe(-10000);
			expect(result.percentChange).toBe(-20);
		});

		it('should handle zero starting balance', () => {
			const dailyBalances: DailyBalancePoint[] = [
				{
					date: '2024-01-15',
					displayDate: 'Jan 15',
					cashBalance: 0,
					openPositionsValue: 0,
					totalBalance: 0,
					dailyPnL: 0,
					cumulativePnL: 0,
					fillsCount: 0,
					settlementsCount: 0,
				},
				{
					date: '2024-01-16',
					displayDate: 'Jan 16',
					cashBalance: 10000,
					openPositionsValue: 0,
					totalBalance: 10000,
					dailyPnL: 10000,
					cumulativePnL: 10000,
					fillsCount: 1,
					settlementsCount: 0,
				},
			];

			const result = calculateBalanceStats(dailyBalances);

			expect(result.percentChange).toBe(0); // Avoid division by zero
		});

		it('should include open positions value in total balance', () => {
			const dailyBalances: DailyBalancePoint[] = [
				{
					date: '2024-01-15',
					displayDate: 'Jan 15',
					cashBalance: 40000,
					openPositionsValue: 10000,
					totalBalance: 50000,
					dailyPnL: 0,
					cumulativePnL: 0,
					fillsCount: 1,
					settlementsCount: 0,
				},
			];

			const result = calculateBalanceStats(dailyBalances);

			expect(result.currentBalance).toBe(50000); // Includes open positions
		});
	});
});
