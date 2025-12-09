import { MarketDataProvider } from '@/components/market-data-provider';
import { OpenPositionsTable } from '@/components/open-positions-table';
import { createKalshiClientFromEnv, Position } from '@/lib/kalshi-api-client';
import { fetchMarketDataBulk } from '@/lib/market-data-service';

export default async function OpenPositionsPage() {
	const client = createKalshiClientFromEnv();

	// Fetch positions and fills
	const [positions, fills] = await Promise.all([
		client.getPositions(),
		client.getFills(),
	]);

	const fillsList = fills.fills || [];
	const positionsList =
		(positions as { market_positions?: Position[] }).market_positions || [];

	// Filter for open positions only
	const openPositions = positionsList.filter(
		(position: Position) => position.position > 0
	);

	// Get unique tickers from open positions
	const openTickers = openPositions.map((p) => p.ticker);

	// Fetch market data using /markets/{ticker} endpoint
	const marketDataMap = await fetchMarketDataBulk(openTickers);

	// Convert to array for caching
	const marketDataArray = Array.from(marketDataMap.values());

	// Calculate cost basis and current value for each position
	const positionsWithDetails = openPositions.map((position) => {
		const positionFills = fillsList.filter(
			(fill) => fill.ticker === position.ticker
		);

		// Determine position side (yes or no) from fills
		let yesContracts = 0;
		let noContracts = 0;
		let totalCost = 0;
		let totalContracts = 0;

		positionFills.forEach((fill) => {
			if (fill.action === 'buy') {
				if (fill.side === 'yes') {
					yesContracts += fill.count;
					totalCost += fill.count * fill.yes_price;
				} else {
					noContracts += fill.count;
					totalCost += fill.count * fill.no_price;
				}
				totalContracts += fill.count;
			} else {
				// Selling
				if (fill.side === 'yes') {
					yesContracts -= fill.count;
					totalCost -= fill.count * fill.yes_price;
				} else {
					noContracts -= fill.count;
					totalCost -= fill.count * fill.no_price;
				}
				totalContracts -= fill.count;
			}
		});

		// Determine the side based on net position
		const side: 'yes' | 'no' = yesContracts >= noContracts ? 'yes' : 'no';

		const avgCostBasis = totalContracts > 0 ? totalCost / totalContracts : 0;
		const marketData = marketDataMap.get(position.ticker);

		// Get the current price based on side
		// For yes positions, use the market price; for no positions, use 100 - price
		const marketPrice = marketData?.price ?? 0;
		const currentPrice = side === 'yes' ? marketPrice : 100 - marketPrice;

		const currentValue = position.position * currentPrice;
		const costBasisTotal = position.position * avgCostBasis;
		const unrealizedPnL = currentValue - costBasisTotal;
		const unrealizedPnLPercent =
			costBasisTotal > 0 ? (unrealizedPnL / costBasisTotal) * 100 : 0;

		// Get the subtitle based on side
		const subTitle =
			side === 'yes'
				? marketData?.yes_sub_title ?? 'Yes'
				: marketData?.no_sub_title ?? 'No';

		return {
			ticker: position.ticker,
			title: marketData?.title ?? position.ticker,
			subTitle,
			side,
			status: marketData?.status ?? 'unknown',
			contracts: position.position,
			avgCostBasis,
			currentPrice,
			currentValue,
			costBasisTotal,
			unrealizedPnL,
			unrealizedPnLPercent,
			totalTraded: position.total_traded,
		};
	});

	return (
		<MarketDataProvider marketData={marketDataArray}>
			<div className='px-4 py-4'>
				<h1 className='text-2xl font-bold mb-4'>Open Positions</h1>
				<OpenPositionsTable positions={positionsWithDetails} />
			</div>
		</MarketDataProvider>
	);
}
