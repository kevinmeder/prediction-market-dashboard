import {
	calculateOpenPositionsValue,
	calculateTotalUnrealizedPnL,
	createFillsWithSettlements,
	getMarketPrices,
	groupFillsByTicker,
	type FillWithSettlement,
} from '@/lib/fill-settlement-tracking';
import type {
	Fill,
	Market,
	Position,
	Settlement,
} from '@/lib/kalshi-api-client';
import { describe, expect, it, vi } from 'vitest';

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

describe('fill-settlement-tracking', () => {
	describe('createFillsWithSettlements', () => {
		it('should match fills to settlements by ticker', () => {
			const fills: Fill[] = [createMockFill({ ticker: 'MARKET-A' })];
			const settlements: Settlement[] = [
				createMockSettlement({ ticker: 'MARKET-A', revenue: 1000 }),
			];
			const positions: Position[] = [];
			const marketPrices = new Map();

			const result = createFillsWithSettlements(
				fills,
				settlements,
				positions,
				marketPrices
			);

			expect(result.length).toBe(1);
			expect(result[0].hasSettlement).toBe(true);
			expect(result[0].status).toBe('settled');
			expect(result[0].settlement?.ticker).toBe('MARKET-A');
		});

		it('should mark fills without settlements as open', () => {
			const fills: Fill[] = [
				createMockFill({ ticker: 'MARKET-A', count: 10, yes_price: 60 }),
			];
			const settlements: Settlement[] = [];
			const positions: Position[] = [];
			const marketPrices = new Map([
				['MARKET-A', { price: 70, status: 'active', title: 'Test Market' }],
			]);

			const result = createFillsWithSettlements(
				fills,
				settlements,
				positions,
				marketPrices
			);

			expect(result.length).toBe(1);
			expect(result[0].hasSettlement).toBe(false);
			expect(result[0].status).toBe('open');
			expect(result[0].currentPrice).toBe(70);
		});

		it('should calculate cost basis for buy orders', () => {
			const fills: Fill[] = [
				createMockFill({
					action: 'buy',
					count: 10,
					yes_price: 60,
				}),
			];

			const result = createFillsWithSettlements(fills, [], [], new Map());

			expect(result[0].costBasis).toBe(-600); // negative for buys (money out)
		});

		it('should calculate cost basis for sell orders', () => {
			const fills: Fill[] = [
				createMockFill({
					action: 'sell',
					count: 10,
					yes_price: 60,
				}),
			];

			const result = createFillsWithSettlements(fills, [], [], new Map());

			expect(result[0].costBasis).toBe(600); // positive for sells (money in)
		});

		it('should calculate unrealized P&L for open positions', () => {
			const fills: Fill[] = [
				createMockFill({
					ticker: 'MARKET-A',
					action: 'buy',
					count: 10,
					yes_price: 60,
				}),
			];
			const marketPrices = new Map([
				['MARKET-A', { price: 80, status: 'active', title: 'Test Market' }],
			]);

			const result = createFillsWithSettlements(fills, [], [], marketPrices);

			expect(result[0].currentValue).toBe(800); // 10 * 80
			expect(result[0].unrealizedPnL).toBe(200); // 800 - 600
		});

		it('should calculate realized P&L for settled positions', () => {
			const fills: Fill[] = [
				createMockFill({
					ticker: 'MARKET-A',
					action: 'buy',
					count: 10,
					yes_price: 60,
				}),
			];
			const settlements: Settlement[] = [
				createMockSettlement({
					ticker: 'MARKET-A',
					revenue: 1000, // Won $10.00
				}),
			];

			const result = createFillsWithSettlements(
				fills,
				settlements,
				[],
				new Map()
			);

			expect(result[0].realizedPnL).toBe(400); // 1000 - 600
		});

		it('should handle multiple fills for same ticker', () => {
			const fills: Fill[] = [
				createMockFill({ ticker: 'MARKET-A', trade_id: 'trade-1' }),
				createMockFill({ ticker: 'MARKET-A', trade_id: 'trade-2' }),
				createMockFill({ ticker: 'MARKET-B', trade_id: 'trade-3' }),
			];

			const result = createFillsWithSettlements(fills, [], [], new Map());

			expect(result.length).toBe(3);
			expect(result.filter((f) => f.fill.ticker === 'MARKET-A').length).toBe(2);
		});
	});

	describe('calculateOpenPositionsValue', () => {
		it('should sum current values of open positions', () => {
			const fillsWithSettlements: FillWithSettlement[] = [
				{
					fill: createMockFill(),
					hasSettlement: false,
					costBasis: -600,
					currentValue: 800,
					status: 'open',
				},
				{
					fill: createMockFill(),
					hasSettlement: false,
					costBasis: -400,
					currentValue: 500,
					status: 'open',
				},
			];

			const result = calculateOpenPositionsValue(fillsWithSettlements);

			expect(result).toBe(1300); // 800 + 500
		});

		it('should ignore settled positions', () => {
			const fillsWithSettlements: FillWithSettlement[] = [
				{
					fill: createMockFill(),
					hasSettlement: true,
					settlement: createMockSettlement(),
					costBasis: -600,
					currentValue: undefined,
					realizedPnL: 400,
					status: 'settled',
				},
				{
					fill: createMockFill(),
					hasSettlement: false,
					costBasis: -400,
					currentValue: 500,
					status: 'open',
				},
			];

			const result = calculateOpenPositionsValue(fillsWithSettlements);

			expect(result).toBe(500); // Only the open position
		});

		it('should return 0 for empty array', () => {
			const result = calculateOpenPositionsValue([]);
			expect(result).toBe(0);
		});
	});

	describe('calculateTotalUnrealizedPnL', () => {
		it('should sum unrealized P&L from all positions', () => {
			const fillsWithSettlements: FillWithSettlement[] = [
				{
					fill: createMockFill(),
					hasSettlement: false,
					costBasis: -600,
					unrealizedPnL: 200,
					status: 'open',
				},
				{
					fill: createMockFill(),
					hasSettlement: false,
					costBasis: -400,
					unrealizedPnL: -50,
					status: 'open',
				},
			];

			const result = calculateTotalUnrealizedPnL(fillsWithSettlements);

			expect(result).toBe(150); // 200 + (-50)
		});

		it('should handle positions without unrealized P&L', () => {
			const fillsWithSettlements: FillWithSettlement[] = [
				{
					fill: createMockFill(),
					hasSettlement: true,
					settlement: createMockSettlement(),
					costBasis: -600,
					realizedPnL: 400,
					status: 'settled',
				},
			];

			const result = calculateTotalUnrealizedPnL(fillsWithSettlements);

			expect(result).toBe(0);
		});
	});

	describe('groupFillsByTicker', () => {
		it('should group fills by ticker', () => {
			const fillsWithSettlements: FillWithSettlement[] = [
				{
					fill: createMockFill({ ticker: 'MARKET-A', count: 10 }),
					hasSettlement: false,
					costBasis: -600,
					status: 'open',
				},
				{
					fill: createMockFill({ ticker: 'MARKET-A', count: 5 }),
					hasSettlement: false,
					costBasis: -300,
					status: 'open',
				},
				{
					fill: createMockFill({ ticker: 'MARKET-B', count: 8 }),
					hasSettlement: false,
					costBasis: -480,
					status: 'open',
				},
			];

			const result = groupFillsByTicker(fillsWithSettlements);

			expect(result.length).toBe(2);

			const marketA = result.find((p) => p.ticker === 'MARKET-A');
			expect(marketA?.fills.length).toBe(2);
			expect(marketA?.netContracts).toBe(15); // 10 + 5
			expect(marketA?.totalCost).toBe(900); // 600 + 300

			const marketB = result.find((p) => p.ticker === 'MARKET-B');
			expect(marketB?.fills.length).toBe(1);
			expect(marketB?.netContracts).toBe(8);
		});

		it('should calculate net contracts with buys and sells', () => {
			const fillsWithSettlements: FillWithSettlement[] = [
				{
					fill: createMockFill({
						ticker: 'MARKET-A',
						action: 'buy',
						count: 10,
					}),
					hasSettlement: false,
					costBasis: -600,
					status: 'open',
				},
				{
					fill: createMockFill({
						ticker: 'MARKET-A',
						action: 'sell',
						count: 3,
					}),
					hasSettlement: false,
					costBasis: 180,
					status: 'open',
				},
			];

			const result = groupFillsByTicker(fillsWithSettlements);

			const marketA = result.find((p) => p.ticker === 'MARKET-A');
			expect(marketA?.netContracts).toBe(7); // 10 - 3
		});

		it('should aggregate P&L values', () => {
			const fillsWithSettlements: FillWithSettlement[] = [
				{
					fill: createMockFill({ ticker: 'MARKET-A' }),
					hasSettlement: false,
					costBasis: -600,
					currentValue: 800,
					unrealizedPnL: 200,
					status: 'open',
				},
				{
					fill: createMockFill({ ticker: 'MARKET-A' }),
					hasSettlement: false,
					costBasis: -300,
					currentValue: 250,
					unrealizedPnL: -50,
					status: 'open',
				},
			];

			const result = groupFillsByTicker(fillsWithSettlements);

			const marketA = result.find((p) => p.ticker === 'MARKET-A');
			expect(marketA?.unrealizedPnL).toBe(150); // 200 + (-50)
			expect(marketA?.currentValue).toBe(1050); // 800 + 250
			expect(marketA?.totalPnL).toBe(150);
		});

		it('should track settlement status', () => {
			const fillsWithSettlements: FillWithSettlement[] = [
				{
					fill: createMockFill({ ticker: 'MARKET-A' }),
					hasSettlement: true,
					settlement: createMockSettlement({ revenue: 1000 }),
					settlementRevenue: 1000,
					costBasis: -600,
					realizedPnL: 400,
					status: 'settled',
				},
			];

			const result = groupFillsByTicker(fillsWithSettlements);

			const marketA = result.find((p) => p.ticker === 'MARKET-A');
			expect(marketA?.hasSettlement).toBe(true);
			expect(marketA?.status).toBe('settled');
			expect(marketA?.realizedPnL).toBe(400);
		});
	});

	describe('getMarketPrices', () => {
		it('should fetch market prices for tickers', async () => {
			const mockGetMarket = vi.fn().mockResolvedValue({
				market: {
					last_price: 75,
					status: 'active',
					title: 'Test Market',
					yes_sub_title: 'Yes',
				} as Market,
			});

			const result = await getMarketPrices(
				['MARKET-A', 'MARKET-B'],
				mockGetMarket
			);

			expect(mockGetMarket).toHaveBeenCalledTimes(2);
			expect(result.get('MARKET-A')?.price).toBe(75);
			expect(result.get('MARKET-A')?.status).toBe('active');
		});

		it('should deduplicate tickers', async () => {
			const mockGetMarket = vi.fn().mockResolvedValue({
				market: {
					last_price: 75,
					status: 'active',
					title: 'Test Market',
					yes_sub_title: 'Yes',
				} as Market,
			});

			await getMarketPrices(
				['MARKET-A', 'MARKET-A', 'MARKET-A'],
				mockGetMarket
			);

			expect(mockGetMarket).toHaveBeenCalledTimes(1);
		});

		it('should handle API errors gracefully', async () => {
			const mockGetMarket = vi.fn().mockRejectedValue(new Error('API Error'));

			const result = await getMarketPrices(['MARKET-A'], mockGetMarket);

			expect(result.size).toBe(0); // Error handled, no data stored
		});
	});
});
