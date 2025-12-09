/**
 * Portfolio aggregation types for daily position tracking
 */

export interface DailyPortfolioPosition {
	date: string; // YYYY-MM-DD format
	// Trading activity
	fillCount: number;
	totalVolume: number; // Total $ volume traded
	buyVolume: number;
	sellVolume: number;

	// P&L tracking
	realizedPnL: number; // From closed positions/settlements
	unrealizedPnL: number; // From open positions
	totalPnL: number; // Combined P&L

	// Cumulative tracking
	cumulativePnL: number;
	cumulativeVolume: number;

	// Position tracking
	openPositions: number; // Count of open positions at end of day
	closedPositions: number; // Positions closed this day
	settlements: number; // Number of settlements

	// Balance tracking
	startBalance?: number;
	endBalance?: number;
	balanceChange: number;
}

export interface PortfolioMetrics {
	totalTrades: number;
	totalVolume: number;
	totalRealizedPnL: number;
	totalUnrealizedPnL: number;
	winRate: number;
	avgTradeSize: number;
	bestDay: string;
	worstDay: string;
	currentBalance: number;
	totalDeposits: number;
	totalWithdrawals: number;
}

export interface AggregatedFill {
	ticker: string;
	date: string;
	side: 'yes' | 'no';
	action: 'buy' | 'sell';
	count: number;
	avgPrice: number;
	totalCost: number;
}

export interface PositionSummary {
	ticker: string;
	currentPosition: number;
	totalTraded: number;
	costBasis: number;
	unrealizedPnL: number;
	lastUpdated: string;
}
