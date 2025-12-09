/**
 * Portfolio data aggregation utilities
 * Processes fills, positions, and settlements to create daily portfolio snapshots
 */

import { Balance, Fill, Position, Settlement } from './kalshi-api-client';
import {
	DailyPortfolioPosition,
	PortfolioMetrics,
	PositionSummary,
} from './portfolio-types';

/**
 * Format date to YYYY-MM-DD
 */
function formatDate(timestamp: string | number): string {
	const date = new Date(timestamp);
	return date.toISOString().split('T')[0];
}

/**
 * Aggregate fills by date
 */
export function aggregateFillsByDate(fills: Fill[]): Map<string, Fill[]> {
	const fillsByDate = new Map<string, Fill[]>();

	fills.forEach((fill) => {
		const date = formatDate(fill.created_time);
		if (!fillsByDate.has(date)) {
			fillsByDate.set(date, []);
		}
		fillsByDate.get(date)!.push(fill);
	});

	return fillsByDate;
}

/**
 * Aggregate settlements by date
 */
export function aggregateSettlementsByDate(
	settlements: Settlement[]
): Map<string, Settlement[]> {
	const settlementsByDate = new Map<string, Settlement[]>();

	settlements.forEach((settlement) => {
		const date = formatDate(settlement.settled_time);
		if (!settlementsByDate.has(date)) {
			settlementsByDate.set(date, []);
		}
		settlementsByDate.get(date)!.push(settlement);
	});

	return settlementsByDate;
}

/**
 * Calculate cost/revenue from a fill
 * For a buy: cost = count * yes_price (negative cash flow)
 * For a sell: revenue = count * (100 - yes_price) (positive cash flow)
 */
function calculateFillCashFlow(fill: Fill): number {
	const priceInCents = fill.yes_price;
	const count = fill.count;

	if (fill.action === 'buy') {
		// Buying costs money (negative)
		return -(count * priceInCents);
	} else {
		// Selling generates revenue (positive)
		// When you sell, you receive the no_price for each contract
		return count * fill.no_price;
	}
}

/**
 * Calculate P&L for fills on a given date
 */
function calculateDailyFillPnL(fills: Fill[]): {
	volume: number;
	buyVolume: number;
	sellVolume: number;
	cashFlow: number;
} {
	let volume = 0;
	let buyVolume = 0;
	let sellVolume = 0;
	let cashFlow = 0;

	fills.forEach((fill) => {
		const fillValue = Math.abs(fill.count * fill.yes_price);
		volume += fillValue;

		if (fill.action === 'buy') {
			buyVolume += fillValue;
		} else {
			sellVolume += fillValue;
		}

		cashFlow += calculateFillCashFlow(fill);
	});

	return { volume, buyVolume, sellVolume, cashFlow };
}

/**
 * Calculate P&L for settlements on a given date
 */
function calculateDailySettlementPnL(settlements: Settlement[]): number {
	return settlements.reduce((sum, settlement) => sum + settlement.revenue, 0);
}

/**
 * Build position summaries from fills
 * Tracks cost basis and current positions
 */
export function buildPositionSummaries(
	fills: Fill[],
	currentPositions: Position[]
): Map<string, PositionSummary> {
	const positionMap = new Map<string, PositionSummary>();

	// Initialize from current positions
	currentPositions.forEach((pos) => {
		positionMap.set(pos.ticker, {
			ticker: pos.ticker,
			currentPosition: pos.position,
			totalTraded: pos.total_traded,
			costBasis: 0,
			unrealizedPnL: 0,
			lastUpdated: new Date().toISOString(),
		});
	});

	// Calculate cost basis from fills
	fills.forEach((fill) => {
		const ticker = fill.ticker;
		let summary = positionMap.get(ticker);

		if (!summary) {
			summary = {
				ticker,
				currentPosition: 0,
				totalTraded: 0,
				costBasis: 0,
				unrealizedPnL: 0,
				lastUpdated: fill.created_time,
			};
			positionMap.set(ticker, summary);
		}

		// Update cost basis
		const fillCost = Math.abs(calculateFillCashFlow(fill));
		if (fill.action === 'buy') {
			summary.costBasis += fillCost;
			summary.currentPosition += fill.count;
		} else {
			// When selling, reduce cost basis proportionally
			const avgCost =
				summary.currentPosition > 0
					? summary.costBasis / summary.currentPosition
					: 0;
			summary.costBasis -= avgCost * fill.count;
			summary.currentPosition -= fill.count;
		}

		summary.totalTraded += fill.count;
		summary.lastUpdated = fill.created_time;
	});

	return positionMap;
}

/**
 * Create daily portfolio positions from fills, settlements, and positions
 */
export function createDailyPortfolioPositions(
	fills: Fill[],
	settlements: Settlement[],
	positions: Position[]
): DailyPortfolioPosition[] {
	// Get all unique dates from fills and settlements
	const fillsByDate = aggregateFillsByDate(fills);
	const settlementsByDate = aggregateSettlementsByDate(settlements);

	const allDates = new Set<string>([
		...fillsByDate.keys(),
		...settlementsByDate.keys(),
	]);

	// Sort dates
	const sortedDates = Array.from(allDates).sort();

	// Calculate daily positions
	const dailyPositions: DailyPortfolioPosition[] = [];
	let cumulativePnL = 0;
	let cumulativeVolume = 0;

	sortedDates.forEach((date) => {
		const dayFills = fillsByDate.get(date) || [];
		const daySettlements = settlementsByDate.get(date) || [];

		// Calculate daily metrics
		const fillMetrics = calculateDailyFillPnL(dayFills);
		const settlementPnL = calculateDailySettlementPnL(daySettlements);

		// Calculate P&L
		// Realized P&L comes from settlements and closed positions
		const realizedPnL = settlementPnL;

		// For now, we'll calculate unrealized P&L separately from daily data
		const unrealizedPnL = 0; // This would require market prices

		const totalPnL = realizedPnL + unrealizedPnL + fillMetrics.cashFlow;

		cumulativePnL += totalPnL;
		cumulativeVolume += fillMetrics.volume;

		dailyPositions.push({
			date,
			fillCount: dayFills.length,
			totalVolume: fillMetrics.volume,
			buyVolume: fillMetrics.buyVolume,
			sellVolume: fillMetrics.sellVolume,
			realizedPnL,
			unrealizedPnL,
			totalPnL,
			cumulativePnL,
			cumulativeVolume,
			openPositions: positions.length,
			closedPositions: daySettlements.length,
			settlements: daySettlements.length,
			balanceChange: totalPnL,
		});
	});

	return dailyPositions;
}

/**
 * Calculate overall portfolio metrics
 * Includes current market value of open positions in balance calculation
 */
export function calculatePortfolioMetrics(
	dailyPositions: DailyPortfolioPosition[],
	balance: Balance,
	openPositionsValue?: number
): PortfolioMetrics {
	// Calculate total balance including open positions at current market value
	const totalBalance = balance.balance + (openPositionsValue || 0);

	if (dailyPositions.length === 0) {
		return {
			totalTrades: 0,
			totalVolume: 0,
			totalRealizedPnL: 0,
			totalUnrealizedPnL: 0,
			winRate: 0,
			avgTradeSize: 0,
			bestDay: '',
			worstDay: '',
			currentBalance: totalBalance,
			totalDeposits: 0,
			totalWithdrawals: 0,
		};
	}

	const totalTrades = dailyPositions.reduce(
		(sum, day) => sum + day.fillCount,
		0
	);
	const totalVolume = dailyPositions.reduce(
		(sum, day) => sum + day.totalVolume,
		0
	);
	const totalRealizedPnL = dailyPositions.reduce(
		(sum, day) => sum + day.realizedPnL,
		0
	);
	const totalUnrealizedPnL = dailyPositions.reduce(
		(sum, day) => sum + day.unrealizedPnL,
		0
	);

	const winningDays = dailyPositions.filter((day) => day.totalPnL > 0).length;
	const winRate =
		dailyPositions.length > 0 ? winningDays / dailyPositions.length : 0;
	const avgTradeSize = totalTrades > 0 ? totalVolume / totalTrades : 0;

	// Find best and worst days
	let bestDay = dailyPositions[0];
	let worstDay = dailyPositions[0];

	dailyPositions.forEach((day) => {
		if (day.totalPnL > bestDay.totalPnL) {
			bestDay = day;
		}
		if (day.totalPnL < worstDay.totalPnL) {
			worstDay = day;
		}
	});

	return {
		totalTrades,
		totalVolume,
		totalRealizedPnL,
		totalUnrealizedPnL,
		winRate: winRate * 100,
		avgTradeSize,
		bestDay: bestDay.date,
		worstDay: worstDay.date,
		currentBalance: totalBalance,
		totalDeposits: 0,
		totalWithdrawals: 0,
	};
}

/**
 * Format currency values (in cents) to dollars
 */
export function formatCurrency(cents: number): string {
	const dollars = cents / 100;
	const formatter = new Intl.NumberFormat('en-US', {
		style: 'currency',
		currency: 'USD',
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	});
	return formatter.format(dollars);
}

/**
 * Format percentage values
 */
export function formatPercentage(value: number): string {
	return `${value.toFixed(2)}%`;
}

/**
 * Format date for display
 */
export function formatDisplayDate(dateString: string): string {
	const date = new Date(dateString);
	return date.toLocaleDateString('en-US', {
		month: 'short',
		day: 'numeric',
		year: 'numeric',
	});
}
