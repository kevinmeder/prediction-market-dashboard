import type {
	Balance,
	Fill,
	Position,
	Settlement,
} from '@/lib/kalshi-api-client';
import {
	aggregateFillsByDate,
	aggregateSettlementsByDate,
	buildPositionSummaries,
	calculatePortfolioMetrics,
	createDailyPortfolioPositions,
	formatCurrency,
	formatDisplayDate,
	formatPercentage,
} from '@/lib/portfolio-aggregation';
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

function createMockPosition(overrides: Partial<Position> = {}): Position {
	return {
		ticker: 'TEST-MARKET-123',
		market_ticker: 'TEST-MARKET-123',
		position: 10,
		total_traded: 10,
		resting_order_count: 0,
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

describe('portfolio-aggregation', () => {
	describe('aggregateFillsByDate', () => {
		it('should group fills by date', () => {
			const fills: Fill[] = [
				createMockFill({ created_time: '2024-01-15T10:30:00Z' }),
				createMockFill({ created_time: '2024-01-15T14:30:00Z' }),
				createMockFill({ created_time: '2024-01-16T09:00:00Z' }),
			];

			const result = aggregateFillsByDate(fills);

			expect(result.size).toBe(2);
			expect(result.get('2024-01-15')?.length).toBe(2);
			expect(result.get('2024-01-16')?.length).toBe(1);
		});

		it('should return empty map for empty fills array', () => {
			const result = aggregateFillsByDate([]);
			expect(result.size).toBe(0);
		});

		it('should handle fills across multiple months', () => {
			const fills: Fill[] = [
				createMockFill({ created_time: '2024-01-15T10:30:00Z' }),
				createMockFill({ created_time: '2024-02-20T14:30:00Z' }),
				createMockFill({ created_time: '2024-03-25T09:00:00Z' }),
			];

			const result = aggregateFillsByDate(fills);

			expect(result.size).toBe(3);
			expect(result.has('2024-01-15')).toBe(true);
			expect(result.has('2024-02-20')).toBe(true);
			expect(result.has('2024-03-25')).toBe(true);
		});
	});

	describe('aggregateSettlementsByDate', () => {
		it('should group settlements by date', () => {
			const settlements: Settlement[] = [
				createMockSettlement({ settled_time: '2024-01-20T12:00:00Z' }),
				createMockSettlement({ settled_time: '2024-01-20T15:00:00Z' }),
				createMockSettlement({ settled_time: '2024-01-21T10:00:00Z' }),
			];

			const result = aggregateSettlementsByDate(settlements);

			expect(result.size).toBe(2);
			expect(result.get('2024-01-20')?.length).toBe(2);
			expect(result.get('2024-01-21')?.length).toBe(1);
		});

		it('should return empty map for empty settlements array', () => {
			const result = aggregateSettlementsByDate([]);
			expect(result.size).toBe(0);
		});
	});

	describe('buildPositionSummaries', () => {
		it('should build position summaries from fills and positions', () => {
			const fills: Fill[] = [
				createMockFill({
					ticker: 'MARKET-A',
					action: 'buy',
					count: 10,
					yes_price: 60,
				}),
				createMockFill({
					ticker: 'MARKET-B',
					action: 'buy',
					count: 5,
					yes_price: 40,
				}),
			];

			const positions: Position[] = [
				createMockPosition({
					ticker: 'MARKET-A',
					position: 10,
					total_traded: 10,
				}),
				createMockPosition({
					ticker: 'MARKET-B',
					position: 5,
					total_traded: 5,
				}),
			];

			const result = buildPositionSummaries(fills, positions);

			expect(result.size).toBe(2);
			expect(result.get('MARKET-A')?.currentPosition).toBe(20); // 10 from position + 10 from fill
			expect(result.get('MARKET-B')?.currentPosition).toBe(10); // 5 from position + 5 from fill
		});

		it('should handle sells reducing position', () => {
			const fills: Fill[] = [
				createMockFill({
					ticker: 'MARKET-A',
					action: 'buy',
					count: 10,
					yes_price: 60,
				}),
				createMockFill({
					ticker: 'MARKET-A',
					action: 'sell',
					count: 5,
					yes_price: 70,
					no_price: 30,
				}),
			];

			const result = buildPositionSummaries(fills, []);

			expect(result.get('MARKET-A')?.currentPosition).toBe(5);
		});

		it('should track cost basis', () => {
			const fills: Fill[] = [
				createMockFill({
					ticker: 'MARKET-A',
					action: 'buy',
					count: 10,
					yes_price: 60,
				}),
			];

			const result = buildPositionSummaries(fills, []);

			expect(result.get('MARKET-A')?.costBasis).toBe(600); // 10 * 60
		});
	});

	describe('createDailyPortfolioPositions', () => {
		it('should create daily portfolio positions from fills and settlements', () => {
			const fills: Fill[] = [
				createMockFill({
					created_time: '2024-01-15T10:30:00Z',
					action: 'buy',
					count: 10,
					yes_price: 60,
				}),
			];

			const settlements: Settlement[] = [];
			const positions: Position[] = [];
			const balance = createMockBalance();

			const result = createDailyPortfolioPositions(
				fills,
				settlements,
				positions,
				balance
			);

			expect(result.length).toBe(1);
			expect(result[0].date).toBe('2024-01-15');
			expect(result[0].fillCount).toBe(1);
		});

		it('should calculate cumulative values', () => {
			const fills: Fill[] = [
				createMockFill({
					created_time: '2024-01-15T10:30:00Z',
					action: 'buy',
					count: 10,
					yes_price: 60,
				}),
				createMockFill({
					created_time: '2024-01-16T10:30:00Z',
					action: 'buy',
					count: 5,
					yes_price: 50,
				}),
			];

			const result = createDailyPortfolioPositions(
				fills,
				[],
				[],
				createMockBalance()
			);

			expect(result.length).toBe(2);
			expect(result[1].cumulativeVolume).toBeGreaterThan(
				result[0].cumulativeVolume
			);
		});

		it('should return empty array when no fills or settlements', () => {
			const result = createDailyPortfolioPositions(
				[],
				[],
				[],
				createMockBalance()
			);

			expect(result.length).toBe(0);
		});
	});

	describe('calculatePortfolioMetrics', () => {
		it('should calculate metrics from daily positions', () => {
			const dailyPositions = [
				{
					date: '2024-01-15',
					fillCount: 5,
					totalVolume: 1000,
					buyVolume: 600,
					sellVolume: 400,
					realizedPnL: 100,
					unrealizedPnL: 50,
					totalPnL: 150,
					cumulativePnL: 150,
					cumulativeVolume: 1000,
					openPositions: 3,
					closedPositions: 2,
					settlements: 2,
					balanceChange: 150,
				},
				{
					date: '2024-01-16',
					fillCount: 3,
					totalVolume: 500,
					buyVolume: 300,
					sellVolume: 200,
					realizedPnL: -50,
					unrealizedPnL: 25,
					totalPnL: -25,
					cumulativePnL: 125,
					cumulativeVolume: 1500,
					openPositions: 4,
					closedPositions: 1,
					settlements: 1,
					balanceChange: -25,
				},
			];

			const balance = createMockBalance({ balance: 50000 });
			const result = calculatePortfolioMetrics(dailyPositions, balance);

			expect(result.totalTrades).toBe(8); // 5 + 3
			expect(result.totalVolume).toBe(1500); // 1000 + 500
			expect(result.totalRealizedPnL).toBe(50); // 100 - 50
			expect(result.bestDay).toBe('2024-01-15');
			expect(result.worstDay).toBe('2024-01-16');
		});

		it('should return zero values for empty daily positions', () => {
			const result = calculatePortfolioMetrics([], createMockBalance());

			expect(result.totalTrades).toBe(0);
			expect(result.totalVolume).toBe(0);
			expect(result.winRate).toBe(0);
		});

		it('should calculate win rate correctly', () => {
			const dailyPositions = [
				{
					date: '2024-01-15',
					fillCount: 1,
					totalVolume: 100,
					buyVolume: 100,
					sellVolume: 0,
					realizedPnL: 100,
					unrealizedPnL: 0,
					totalPnL: 100,
					cumulativePnL: 100,
					cumulativeVolume: 100,
					openPositions: 0,
					closedPositions: 1,
					settlements: 1,
					balanceChange: 100,
				},
				{
					date: '2024-01-16',
					fillCount: 1,
					totalVolume: 100,
					buyVolume: 100,
					sellVolume: 0,
					realizedPnL: -50,
					unrealizedPnL: 0,
					totalPnL: -50,
					cumulativePnL: 50,
					cumulativeVolume: 200,
					openPositions: 0,
					closedPositions: 1,
					settlements: 1,
					balanceChange: -50,
				},
				{
					date: '2024-01-17',
					fillCount: 1,
					totalVolume: 100,
					buyVolume: 100,
					sellVolume: 0,
					realizedPnL: 25,
					unrealizedPnL: 0,
					totalPnL: 25,
					cumulativePnL: 75,
					cumulativeVolume: 300,
					openPositions: 0,
					closedPositions: 1,
					settlements: 1,
					balanceChange: 25,
				},
			];

			const result = calculatePortfolioMetrics(
				dailyPositions,
				createMockBalance()
			);

			// 2 winning days out of 3 = 66.67%
			expect(result.winRate).toBeCloseTo(66.67, 1);
		});

		it('should include open positions value in balance', () => {
			const result = calculatePortfolioMetrics(
				[],
				createMockBalance({ balance: 50000 }),
				10000 // open positions value
			);

			expect(result.currentBalance).toBe(60000); // 50000 + 10000
		});
	});

	describe('formatCurrency', () => {
		it('should format cents to dollars with currency symbol', () => {
			expect(formatCurrency(10000)).toBe('$100.00');
			expect(formatCurrency(150)).toBe('$1.50');
			expect(formatCurrency(99)).toBe('$0.99');
		});

		it('should handle zero', () => {
			expect(formatCurrency(0)).toBe('$0.00');
		});

		it('should handle negative values', () => {
			expect(formatCurrency(-5000)).toBe('-$50.00');
		});

		it('should format large numbers with commas', () => {
			expect(formatCurrency(100000000)).toBe('$1,000,000.00');
		});
	});

	describe('formatPercentage', () => {
		it('should format percentage with two decimal places', () => {
			expect(formatPercentage(50)).toBe('50.00%');
			expect(formatPercentage(33.333)).toBe('33.33%');
			expect(formatPercentage(0)).toBe('0.00%');
		});

		it('should handle negative percentages', () => {
			expect(formatPercentage(-25.5)).toBe('-25.50%');
		});
	});

	describe('formatDisplayDate', () => {
		it('should format date string for display', () => {
			// Use a full ISO string to avoid timezone issues
			const result = formatDisplayDate('2024-01-15T12:00:00Z');
			expect(result).toMatch(/Jan/);
			expect(result).toMatch(/2024/);
		});

		it('should handle ISO date strings', () => {
			const result = formatDisplayDate('2024-12-25T10:30:00Z');
			expect(result).toMatch(/Dec/);
		});
	});
});
