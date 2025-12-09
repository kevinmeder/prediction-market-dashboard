import { HistoryTable } from '@/components/history-table';
import { createKalshiClientFromEnv } from '@/lib/kalshi-api-client';
import { fetchMarketDataBulk } from '@/lib/market-data-service';

interface HistoryItem {
	id: string;
	type: 'fill' | 'settlement';
	ticker: string;
	title: string;
	subTitle: string;
	timestamp: string;
	// Fill-specific
	action?: 'buy' | 'sell';
	side?: 'yes' | 'no';
	count?: number;
	price?: number;
	// Settlement-specific
	revenue?: number;
}

export default async function HistoryPage() {
	const client = createKalshiClientFromEnv();

	// Fetch fills and settlements
	const [fills, settlements] = await Promise.all([
		client.getFills(),
		client.getSettlements(),
	]);

	const fillsList = fills.fills || [];
	const settlementsList = settlements.settlements || [];

	// Get unique tickers
	const allTickers = [
		...new Set([
			...fillsList.map((f) => f.ticker),
			...settlementsList.map((s) => s.ticker),
		]),
	];

	// Fetch market data for titles
	const marketDataMap = await fetchMarketDataBulk(allTickers);

	// Convert fills to history items
	const fillItems: HistoryItem[] = fillsList.map((fill) => ({
		id: fill.fill_id,
		type: 'fill' as const,
		ticker: fill.ticker,
		title: marketDataMap.get(fill.ticker)?.title ?? fill.ticker,
		subTitle:
			marketDataMap.get(fill.ticker)?.yes_sub_title ??
			marketDataMap.get(fill.ticker)?.no_sub_title ??
			'',
		timestamp: fill.created_time,
		action: fill.action,
		side: fill.side,
		count: fill.count,
		price: fill.side === 'yes' ? fill.yes_price : fill.no_price,
	}));

	// Convert settlements to history items
	const settlementItems: HistoryItem[] = settlementsList.map((settlement) => ({
		id: `settlement-${settlement.ticker}-${settlement.settled_time}`,
		type: 'settlement' as const,
		ticker: settlement.ticker,
		title: marketDataMap.get(settlement.ticker)?.title ?? settlement.ticker,
		subTitle:
			marketDataMap.get(settlement.ticker)?.yes_sub_title ??
			marketDataMap.get(settlement.ticker)?.no_sub_title ??
			'',
		timestamp: settlement.settled_time,
		revenue: settlement.revenue,
	}));

	// Combine and sort by timestamp (newest first)
	const historyItems = [...fillItems, ...settlementItems].sort(
		(a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
	);

	return (
		<div className='px-4 py-4'>
			<h1 className='text-2xl font-bold mb-4'>History</h1>
			<HistoryTable items={historyItems} />
		</div>
	);
}
