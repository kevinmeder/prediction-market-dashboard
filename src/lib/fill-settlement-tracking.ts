/**
 * Fill and Settlement Tracking
 * Matches fills to settlements and calculates current position values
 */

import { Fill, Market, Position, Settlement } from './kalshi-api-client';
import { logger } from './logger';

export interface FillWithSettlement {
	fill: Fill;
	// Settlement info
	hasSettlement: boolean;
	settlement?: Settlement;
	settlementRevenue?: number;

	// Position tracking
	costBasis: number; // How much was paid/received for this fill
	currentValue?: number; // Current market value (for unsettled)
	currentPrice?: number; // Current market price

	// P&L
	realizedPnL?: number; // If settled
	unrealizedPnL?: number; // If not settled

	// Status
	status: 'settled' | 'open' | 'closed';
	marketStatus?: string;
	marketTitle?: string;
}

/**
 * Calculate cost basis for a fill
 * Buy: negative (money out)
 * Sell: positive (money in)
 */
function calculateFillCostBasis(fill: Fill): number {
	const contractValue = fill.count * fill.yes_price;
	return fill.action === 'buy' ? -contractValue : contractValue;
}

/**
 * Match fills to settlements by ticker
 * Note: Settlements are at the ticker level, not individual fill level
 */
function matchFillsToSettlements(
	fills: Fill[],
	settlements: Settlement[]
): Map<string, Settlement> {
	const settlementMap = new Map<string, Settlement>();

	settlements.forEach((settlement) => {
		settlementMap.set(settlement.ticker, settlement);
	});

	return settlementMap;
}

/**
 * Get market prices for tickers
 */
export async function getMarketPrices(
	tickers: string[],
	getMarketFn: (ticker: string) => Promise<{ market: Market }>
): Promise<
	Map<
		string,
		{ price: number; status: string; title: string; subTitle: string }
	>
> {
	const priceMap = new Map<
		string,
		{ price: number; status: string; title: string; subTitle: string }
	>();

	// Fetch market data for all unique tickers
	const uniqueTickers = [...new Set(tickers)];

	await Promise.allSettled(
		uniqueTickers.map(async (ticker) => {
			try {
				const { market } = await getMarketFn(ticker);
				priceMap.set(ticker, {
					price: market.last_price || 0,
					status: market.status,
					title: market.title,
					subTitle: market.yes_sub_title || market.title,
				});
			} catch (error) {
				// Market might be expired or not found
				logger.warn(`Could not fetch market data for ${ticker}:`, error);
			}
		})
	);

	return priceMap;
}

/**
 * Calculate net position for a ticker from fills
 * Returns the net number of contracts held
 */
function calculateNetPosition(fills: Fill[], ticker: string): number {
	let netPosition = 0;

	fills
		.filter((f) => f.ticker === ticker)
		.forEach((fill) => {
			if (fill.action === 'buy') {
				netPosition += fill.count;
			} else {
				netPosition -= fill.count;
			}
		});

	return netPosition;
}

/**
 * Create fill tracking with settlement information
 */
export function createFillsWithSettlements(
	fills: Fill[],
	settlements: Settlement[],
	positions: Position[],
	marketPrices: Map<string, { price: number; status: string; title: string }>
): FillWithSettlement[] {
	const settlementMap = matchFillsToSettlements(fills, settlements);

	// Track net position per ticker to determine if still open
	const netPositions = new Map<string, number>();
	fills.forEach((fill) => {
		if (!netPositions.has(fill.ticker)) {
			netPositions.set(fill.ticker, calculateNetPosition(fills, fill.ticker));
		}
	});

	return fills.map((fill) => {
		const settlement = settlementMap.get(fill.ticker);
		const marketData = marketPrices.get(fill.ticker);
		const netPosition = netPositions.get(fill.ticker) || 0;

		const costBasis = calculateFillCostBasis(fill);
		const hasSettlement = !!settlement;

		let status: 'settled' | 'open' | 'closed' = 'open';
		let realizedPnL: number | undefined;
		let unrealizedPnL: number | undefined;
		let currentValue: number | undefined;
		let currentPrice: number | undefined;

		if (hasSettlement && settlement) {
			// Position has been settled
			status = 'settled';
			// Settlement revenue is the total payout for the position
			// We need to calculate P&L based on cost basis
			const positionCostBasis = Math.abs(costBasis);
			// If the position was profitable, settlement revenue > cost
			realizedPnL = settlement.revenue - positionCostBasis;
		} else if (marketData && netPosition !== 0) {
			// Position is still open with market data available
			status = 'open';
			currentPrice = marketData.price;

			// Calculate current value based on net position
			// Current value = number of contracts * current price
			const contractsFromThisFill = fill.count;
			currentValue = contractsFromThisFill * currentPrice;

			// Unrealized P&L = current value - cost basis (absolute)
			unrealizedPnL = currentValue - Math.abs(costBasis);
		} else if (netPosition === 0 && !hasSettlement) {
			// Position was closed through trading (not settlement)
			status = 'closed';
			// Would need to track fills to calculate realized P&L from trading
		}

		return {
			fill,
			hasSettlement,
			settlement,
			settlementRevenue: settlement?.revenue,
			costBasis,
			currentValue,
			currentPrice,
			realizedPnL,
			unrealizedPnL,
			status,
			marketStatus: marketData?.status,
			marketTitle: marketData?.title,
		};
	});
}

/**
 * Calculate total current value of open positions
 */
export function calculateOpenPositionsValue(
	fillsWithSettlements: FillWithSettlement[]
): number {
	return fillsWithSettlements.reduce((total, fillData) => {
		// Only count open positions with current market value
		if (fillData.status === 'open' && fillData.currentValue !== undefined) {
			return total + fillData.currentValue;
		}
		return total;
	}, 0);
}

/**
 * Calculate total unrealized P&L from open positions
 */
export function calculateTotalUnrealizedPnL(
	fillsWithSettlements: FillWithSettlement[]
): number {
	return fillsWithSettlements.reduce((total, fillData) => {
		if (fillData.unrealizedPnL !== undefined) {
			return total + fillData.unrealizedPnL;
		}
		return total;
	}, 0);
}

/**
 * Group fills by ticker for position-level view
 */
export interface TickerPosition {
	ticker: string;
	marketTitle?: string;
	fills: FillWithSettlement[];
	totalCost: number;
	netContracts: number;
	hasSettlement: boolean;
	settlementRevenue?: number;
	currentValue?: number;
	realizedPnL?: number;
	unrealizedPnL?: number;
	totalPnL: number;
	status: 'settled' | 'open' | 'closed';
}

export function groupFillsByTicker(
	fillsWithSettlements: FillWithSettlement[]
): TickerPosition[] {
	const tickerMap = new Map<string, TickerPosition>();

	fillsWithSettlements.forEach((fillData) => {
		const {
			fill,
			hasSettlement,
			settlementRevenue,
			currentValue,
			realizedPnL,
			unrealizedPnL,
			marketTitle,
		} = fillData;

		if (!tickerMap.has(fill.ticker)) {
			tickerMap.set(fill.ticker, {
				ticker: fill.ticker,
				marketTitle,
				fills: [],
				totalCost: 0,
				netContracts: 0,
				hasSettlement: false,
				status: 'open',
				totalPnL: 0,
			});
		}

		const position = tickerMap.get(fill.ticker)!;
		position.fills.push(fillData);
		position.totalCost += Math.abs(fillData.costBasis);

		// Calculate net contracts
		if (fill.action === 'buy') {
			position.netContracts += fill.count;
		} else {
			position.netContracts -= fill.count;
		}

		// Update settlement status
		if (hasSettlement) {
			position.hasSettlement = true;
			position.settlementRevenue =
				(position.settlementRevenue || 0) + (settlementRevenue || 0);
			position.realizedPnL = (position.realizedPnL || 0) + (realizedPnL || 0);
			position.status = 'settled';
		} else if (currentValue) {
			position.currentValue =
				(position.currentValue || 0) + (currentValue || 0);
			position.unrealizedPnL =
				(position.unrealizedPnL || 0) + (unrealizedPnL || 0);
		}
	});

	// Calculate total P&L for each position
	tickerMap.forEach((position) => {
		position.totalPnL =
			(position.realizedPnL || 0) + (position.unrealizedPnL || 0);
	});

	return Array.from(tickerMap.values());
}
