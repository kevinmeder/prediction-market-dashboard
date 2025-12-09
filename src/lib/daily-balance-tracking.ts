/**
 * Daily Balance Tracking
 * Calculates the user's overall balance on a day-to-day basis
 * using fills, settlements, and open position values
 */

import { Balance, Fill, Settlement } from './kalshi-api-client';

export interface DailyBalancePoint {
	date: string; // YYYY-MM-DD
	displayDate: string; // Formatted for display
	cashBalance: number; // Cash available (in cents)
	openPositionsValue: number; // Value of open positions (in cents)
	totalBalance: number; // cashBalance + openPositionsValue
	dailyPnL: number; // Change from previous day
	cumulativePnL: number; // Change from start
	fillsCount: number; // Number of fills this day
	settlementsCount: number; // Number of settlements this day
}

interface PositionState {
	ticker: string;
	contracts: number;
	costBasis: number; // Total cost paid
}

/**
 * Format date to YYYY-MM-DD
 */
function formatDate(timestamp: string | number): string {
	const date = new Date(timestamp);
	return date.toISOString().split('T')[0];
}

/**
 * Format date for display
 */
function formatDisplayDate(dateString: string): string {
	const date = new Date(dateString);
	return date.toLocaleDateString('en-US', {
		month: 'short',
		day: 'numeric',
	});
}

/**
 * Get all dates between start and end
 */
function getDateRange(startDate: string, endDate: string): string[] {
	const dates: string[] = [];
	const current = new Date(startDate);
	const end = new Date(endDate);

	while (current <= end) {
		dates.push(current.toISOString().split('T')[0]);
		current.setDate(current.getDate() + 1);
	}

	return dates;
}

/**
 * Calculate daily balance from fills, settlements, and current balance
 */
export function calculateDailyBalance(
	fills: Fill[],
	settlements: Settlement[],
	currentBalance: Balance,
	positionCandlesticks: Map<
		string,
		Array<{ end_period_ts: number; price: number | null }>
	>
): DailyBalancePoint[] {
	if (fills.length === 0 && settlements.length === 0) {
		return [];
	}

	// Get all unique dates
	const allDates = new Set<string>();
	fills.forEach((fill) => allDates.add(formatDate(fill.created_time)));
	settlements.forEach((s) => allDates.add(formatDate(s.settled_time)));

	// Sort dates
	const sortedDates = Array.from(allDates).sort();
	if (sortedDates.length === 0) return [];

	// Fill in gaps to have continuous daily data up to today
	const startDate = sortedDates[0];
	const today = new Date().toISOString().split('T')[0];
	const lastActivityDate = sortedDates[sortedDates.length - 1];
	// Extend to today if there's been no recent activity
	const endDate = lastActivityDate > today ? lastActivityDate : today;
	const allDateRange = getDateRange(startDate, endDate);

	// Group fills and settlements by date
	const fillsByDate = new Map<string, Fill[]>();
	const settlementsByDate = new Map<string, Settlement[]>();

	fills.forEach((fill) => {
		const date = formatDate(fill.created_time);
		if (!fillsByDate.has(date)) fillsByDate.set(date, []);
		fillsByDate.get(date)!.push(fill);
	});

	settlements.forEach((settlement) => {
		const date = formatDate(settlement.settled_time);
		if (!settlementsByDate.has(date)) settlementsByDate.set(date, []);
		settlementsByDate.get(date)!.push(settlement);
	});

	// Calculate total cash flows to estimate starting balance
	let totalFillsCashFlow = 0;
	fills.forEach((fill) => {
		if (fill.action === 'buy') {
			totalFillsCashFlow -= fill.count * fill.yes_price;
		} else {
			totalFillsCashFlow += fill.count * fill.no_price;
		}
	});

	const totalSettlementsRevenue = settlements.reduce(
		(sum, s) => sum + s.revenue,
		0
	);

	// Estimate starting cash balance
	const estimatedStartingCash =
		currentBalance.balance - totalFillsCashFlow - totalSettlementsRevenue;

	// Track positions over time
	const positions = new Map<string, PositionState>();
	let runningCashBalance = estimatedStartingCash;

	const dailyBalances: DailyBalancePoint[] = [];
	let previousTotalBalance = estimatedStartingCash;

	allDateRange.forEach((date) => {
		const dayFills = fillsByDate.get(date) || [];
		const daySettlements = settlementsByDate.get(date) || [];

		// Process fills for this day
		dayFills.forEach((fill) => {
			const ticker = fill.ticker;
			if (!positions.has(ticker)) {
				positions.set(ticker, { ticker, contracts: 0, costBasis: 0 });
			}
			const pos = positions.get(ticker)!;

			if (fill.action === 'buy') {
				// Buying: cash goes down, position goes up
				const cost = fill.count * fill.yes_price;
				runningCashBalance -= cost;
				pos.contracts += fill.count;
				pos.costBasis += cost;
			} else {
				// Selling: cash goes up, position goes down
				const revenue = fill.count * fill.no_price;
				runningCashBalance += revenue;
				pos.contracts -= fill.count;
				// Reduce cost basis proportionally
				if (pos.contracts <= 0) {
					pos.costBasis = 0;
					pos.contracts = 0;
				}
			}
		});

		// Process settlements for this day
		daySettlements.forEach((settlement) => {
			runningCashBalance += settlement.revenue;
			// Clear the position
			positions.delete(settlement.ticker);
		});

		// Calculate value of open positions for this date
		let openPositionsValue = 0;
		const dateTs = new Date(date).getTime() / 1000;

		positions.forEach((pos, ticker) => {
			if (pos.contracts > 0) {
				// Try to find candlestick price for this date
				const candlesticks = positionCandlesticks.get(ticker);
				let price: number | null = null;

				if (candlesticks) {
					// Find the closest candlestick for this date
					for (const candle of candlesticks) {
						if (candle.end_period_ts <= dateTs + 86400) {
							price = candle.price;
						}
						if (candle.end_period_ts > dateTs) break;
					}
				}

				// If no price found, use cost basis as approximation
				if (price !== null) {
					openPositionsValue += pos.contracts * price;
				} else {
					openPositionsValue += pos.contracts > 0 ? pos.costBasis : 0;
				}
			}
		});

		const totalBalance = runningCashBalance + openPositionsValue;
		const dailyPnL = totalBalance - previousTotalBalance;
		const cumulativePnL = totalBalance - estimatedStartingCash;

		dailyBalances.push({
			date,
			displayDate: formatDisplayDate(date),
			cashBalance: runningCashBalance,
			openPositionsValue,
			totalBalance,
			dailyPnL,
			cumulativePnL,
			fillsCount: dayFills.length,
			settlementsCount: daySettlements.length,
		});

		previousTotalBalance = totalBalance;
	});

	return dailyBalances;
}

/**
 * Calculate balance statistics
 */
export function calculateBalanceStats(dailyBalances: DailyBalancePoint[]): {
	startBalance: number;
	currentBalance: number;
	maxBalance: number;
	minBalance: number;
	totalChange: number;
	percentChange: number;
} {
	if (dailyBalances.length === 0) {
		return {
			startBalance: 0,
			currentBalance: 0,
			maxBalance: 0,
			minBalance: 0,
			totalChange: 0,
			percentChange: 0,
		};
	}

	const balances = dailyBalances.map((d) => d.totalBalance);
	const startBalance = balances[0];
	const currentBalance = balances[balances.length - 1];
	const maxBalance = Math.max(...balances);
	const minBalance = Math.min(...balances);
	const totalChange = currentBalance - startBalance;
	const percentChange =
		startBalance > 0 ? (totalChange / startBalance) * 100 : 0;

	return {
		startBalance,
		currentBalance,
		maxBalance,
		minBalance,
		totalChange,
		percentChange,
	};
}
