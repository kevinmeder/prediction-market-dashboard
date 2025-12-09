import { PortfolioAllocation } from '@/components/portfolio-allocation';
import { PortfolioBalanceChart } from '@/components/portfolio-balance-chart';
import {
	PositionCandlestick,
	PositionWithCandlesticks,
} from '@/components/portfolio-positions-chart';
import { calculateDailyBalance } from '@/lib/daily-balance-tracking';
import { getMarketPrices } from '@/lib/fill-settlement-tracking';
import { createKalshiClientFromEnv, Position } from '@/lib/kalshi-api-client';
import { logger } from '@/lib/logger';

export default async function Home() {
	const client = createKalshiClientFromEnv();

	// Fetch portfolio data
	const [balance, positions, fills, settlements] = await Promise.all([
		client.getBalance(),
		client.getPositions(),
		client.getFills(),
		client.getSettlements(),
	]);

	const fillsList = fills.fills || [];
	const settlementsList = settlements.settlements || [];
	const positionsList =
		(positions as { market_positions?: Position[] }).market_positions || [];

	// Get unique tickers from fills
	const uniqueTickers = [...new Set(fillsList.map((fill) => fill.ticker))];

	// Fetch market prices for current values
	const marketPrices = await getMarketPrices(uniqueTickers, (ticker) =>
		client.getMarket(ticker)
	);

	// Fetch candlestick data for open positions
	const openPositions = positionsList.filter(
		(position: Position) => position.position > 0
	);

	// Fetch daily candlesticks for each open position
	const openPositionsWithCandlesticks: PositionWithCandlesticks[] =
		await Promise.all(
			openPositions.map(async (position: Position) => {
				const positionFills = fillsList.filter(
					(fill) => fill.ticker === position.ticker
				);
				try {
					const currentTime = new Date();
					const startTs =
						positionFills.length > 0
							? Math.floor(
									new Date(positionFills[0].created_time).getTime() / 1000
							  )
							: Math.floor(currentTime.getTime() / 1000) - 30 * 24 * 60 * 60;
					const endTs = Math.floor(currentTime.getTime() / 1000);

					const { candlesticks } = await client.getMarketCandlesticksAuto(
						position.ticker,
						{
							start_ts: startTs,
							end_ts: endTs,
							period_interval: 1440, // Daily candlesticks
						}
					);

					const formattedCandlesticks: PositionCandlestick[] = [];

					candlesticks.forEach((candlestick) => {
						const price =
							candlestick.price.close ||
							formattedCandlesticks[formattedCandlesticks.length - 1]?.price ||
							null;

						formattedCandlesticks.push({
							end_period_ts: candlestick.end_period_ts,
							price: price,
							total_value: price ? price * position.position : 0,
							volume: candlestick.volume,
						});
					});
					return {
						position,
						candlesticks: formattedCandlesticks,
						fills: positionFills,
					};
				} catch (error) {
					logger.error(
						`Failed to fetch candlesticks for ${position.ticker}:`,
						error
					);
					return {
						position,
						candlesticks: null,
						fills: positionFills,
					};
				}
			})
		);

	// Build candlesticks map for balance calculation
	const positionCandlesticks = new Map<
		string,
		Array<{ end_period_ts: number; price: number | null }>
	>();
	openPositionsWithCandlesticks.forEach((p: PositionWithCandlesticks) => {
		if (p.candlesticks) {
			positionCandlesticks.set(p.position.ticker, p.candlesticks);
		}
	});

	// Calculate daily balances for balance chart
	const dailyBalances = calculateDailyBalance(
		fillsList,
		settlementsList,
		balance,
		positionCandlesticks
	);

	return (
		<div className='px-4 py-4'>
			<h1 className='text-2xl font-bold mb-2'>Portfolio</h1>

			<div className='flex flex-col gap-4 mb-6'>
				<PortfolioBalanceChart
					dailyBalances={dailyBalances}
					cashBalance={balance.balance}
					openPositions={openPositions.map((pos) => {
						const marketPrice = marketPrices.get(pos.ticker);
						return {
							ticker: pos.ticker,
							currentValue: marketPrice ? pos.position * marketPrice.price : 0,
						};
					})}
				/>

				<PortfolioAllocation
					cashBalance={balance.balance}
					openPositions={openPositions.map((pos) => {
						const marketData = marketPrices.get(pos.ticker);
						const currentValue = marketData
							? pos.position * marketData.price
							: 0;
						return {
							ticker: pos.ticker,
							subTitle: marketData?.subTitle,
							title: marketData?.title,
							position: pos.position,
							currentValue,
						};
					})}
				/>
			</div>
		</div>
	);
}
