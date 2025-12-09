/**
 * Portfolio Positions Chart Component
 * Displays stacked area chart of open positions over time
 */

'use client';

import { Button } from '@/components/ui/button';
import { ButtonGroup } from '@/components/ui/button-group';
import { formatCurrency } from '@/lib/portfolio-aggregation';
import { useCallback, useRef, useState } from 'react';
import {
	Area,
	AreaChart,
	ReferenceLine,
	ResponsiveContainer,
	XAxis,
	YAxis,
} from 'recharts';

export interface PositionCandlestick {
	end_period_ts: number;
	price: number | null;
	total_value: number;
	volume: number;
}

export interface PositionWithCandlesticks {
	position: {
		ticker: string;
		position: number;
	};
	candlesticks: PositionCandlestick[] | null;
	fills: unknown[];
}

interface PortfolioPositionsChartProps {
	openPositionsWithCandlesticks: PositionWithCandlesticks[];
}

interface ChartDataPoint {
	date: string;
	fullDate: string;
	timestamp: number;
	total: number;
	[key: string]: string | number;
}

type Timeframe = '1W' | '1M' | '6M' | '1Y' | 'ALL';

// Custom label component with white background
const CustomLabel = (props: {
	viewBox?: { x: number; y: number };
	value?: string;
}) => {
	const { viewBox, value } = props;

	if (!viewBox) return null;

	const x = viewBox.x;
	const y = viewBox.y;

	const text = value || '';
	const textWidth = text.length * 6; // Approximate width
	const textHeight = 12;

	return (
		<g style={{ transform: `translateY(${textHeight}px)` }}>
			{/* White background rectangle */}
			<rect
				x={x - textWidth / 2}
				y={y - textHeight}
				width={textWidth}
				height={textHeight}
				fill='white'
			/>
			{/* Text */}
			<text
				x={x}
				y={y - textHeight / 2}
				textAnchor='middle'
				fill='#3b82f6'
				fontSize={12}
				fontWeight={500}
			>
				{text}
			</text>
		</g>
	);
};

export function PortfolioPositionsChart({
	openPositionsWithCandlesticks,
}: PortfolioPositionsChartProps) {
	const [hoveredValue, setHoveredValue] = useState<{
		total: number;
		date: string;
		index: number;
	} | null>(null);
	const [timeframe, setTimeframe] = useState<Timeframe>('1M');

	// Throttle ref to prevent excessive updates
	const throttleRef = useRef<NodeJS.Timeout | null>(null);
	const lastUpdateRef = useRef<number>(0);

	// Throttled update function
	const updateHoveredValue = useCallback(
		(newValue: { total: number; date: string; index: number } | null) => {
			const now = Date.now();
			const timeSinceLastUpdate = now - lastUpdateRef.current;

			// Only update if enough time has passed (50ms throttle)
			if (timeSinceLastUpdate >= 50) {
				setHoveredValue(newValue);
				lastUpdateRef.current = now;
			} else {
				// Clear any pending throttled update
				if (throttleRef.current) {
					clearTimeout(throttleRef.current);
				}
				// Schedule a throttled update
				throttleRef.current = setTimeout(() => {
					setHoveredValue(newValue);
					lastUpdateRef.current = Date.now();
				}, 50 - timeSinceLastUpdate);
			}
		},
		[]
	);

	// Filter out positions without candlesticks
	const validPositions = openPositionsWithCandlesticks.filter(
		(p) => p.candlesticks !== null && p.candlesticks.length > 0
	);

	if (validPositions.length === 0) {
		return (
			<div className='rounded-xl border bg-white p-8 text-center'>
				<p className='text-zinc-500'>No open positions to display</p>
			</div>
		);
	}

	// Get all unique timestamps across all positions
	const allTimestamps = new Set<number>();
	validPositions.forEach(({ candlesticks }) => {
		if (candlesticks) {
			candlesticks.forEach((candle) => {
				allTimestamps.add(candle.end_period_ts);
			});
		}
	});

	// Sort timestamps
	const sortedTimestamps = Array.from(allTimestamps).sort((a, b) => a - b);

	// Create a map for quick lookup of values by ticker and timestamp
	const valuesByTickerAndTime = new Map<string, Map<number, number>>();
	validPositions.forEach(({ position, candlesticks }) => {
		const tickerMap = new Map<number, number>();
		if (candlesticks) {
			candlesticks.forEach((candle) => {
				tickerMap.set(candle.end_period_ts, candle.total_value);
			});
		}
		valuesByTickerAndTime.set(position.ticker, tickerMap);
	});

	// Build chart data
	const chartData = sortedTimestamps.map((timestamp) => {
		const dataPoint: ChartDataPoint = {
			date: new Date(timestamp * 1000).toLocaleDateString('en-US', {
				month: 'short',
				day: 'numeric',
			}),
			fullDate: new Date(timestamp * 1000).toISOString(),
			timestamp,
			total: 0,
		};

		// Add value for each position
		validPositions.forEach(({ position }) => {
			const tickerMap = valuesByTickerAndTime.get(position.ticker);
			const value = tickerMap?.get(timestamp) || 0;
			dataPoint[position.ticker] = value / 100; // Convert cents to dollars
		});

		// Calculate total
		dataPoint.total = validPositions.reduce((sum, { position }) => {
			const tickerMap = valuesByTickerAndTime.get(position.ticker);
			const value = tickerMap?.get(timestamp) || 0;
			return sum + value / 100;
		}, 0);

		return dataPoint;
	});

	// Filter data based on timeframe
	const filterDataByTimeframe = (data: ChartDataPoint[]): ChartDataPoint[] => {
		if (timeframe === 'ALL' || data.length === 0) {
			return data;
		}

		const now = new Date();
		const cutoffDate = new Date(
			now.getFullYear(),
			now.getMonth(),
			now.getDate()
		);

		switch (timeframe) {
			case '1W':
				cutoffDate.setDate(cutoffDate.getDate() - 7);
				break;
			case '1M':
				cutoffDate.setMonth(cutoffDate.getMonth() - 1);
				break;
			case '6M':
				cutoffDate.setMonth(cutoffDate.getMonth() - 6);
				break;
			case '1Y':
				cutoffDate.setFullYear(cutoffDate.getFullYear() - 1);
				break;
		}

		const cutoffTimestamp = cutoffDate.getTime() / 1000;
		return data.filter((d) => d.timestamp >= cutoffTimestamp);
	};

	const filteredChartData = filterDataByTimeframe(chartData);

	// Calculate statistics
	const totalValues = filteredChartData.map((d) => d.total);
	const maxTotal = Math.max(...totalValues);
	const minTotal = Math.min(...totalValues);
	const currentTotal = totalValues[totalValues.length - 1] || 0;
	const startTotal = totalValues[0] || 0;

	// Use hovered value if available, otherwise use current
	const displayTotal = hoveredValue?.total ?? currentTotal;
	const change = displayTotal - startTotal;
	const percentChange = startTotal > 0 ? (change / startTotal) * 100 : 0;

	return (
		<div className='rounded-xl border bg-white overflow-hidden'>
			<div className='p-4 border-b bg-zinc-50'>
				<div className='flex justify-between items-center'>
					<div className='flex flex-col'>
						<div className='text-2xl font-bold text-zinc-900'>
							{formatCurrency(displayTotal * 100)}
						</div>
						<div
							className={`text-lg font-medium ${
								change >= 0 ? 'text-green-600' : 'text-red-600'
							}`}
						>
							{change >= 0 ? '+' : ''}
							{formatCurrency(change * 100)} ({change >= 0 ? '+' : ''}
							{percentChange.toFixed(2)}%)
						</div>
					</div>
					<div>
						<ButtonGroup>
							{(['1W', '1M', '6M', '1Y', 'ALL'] as Timeframe[]).map((tf) => (
								<Button
									key={tf}
									onClick={() => setTimeframe(tf)}
									className={`px-4 py-1 text-sm font-medium rounded-md transition-colors ${
										timeframe === tf
											? 'bg-blue-600 text-white'
											: 'bg-white text-zinc-700 border border-zinc-300 hover:bg-zinc-50'
									}`}
								>
									{tf}
								</Button>
							))}
						</ButtonGroup>
					</div>
				</div>
			</div>

			<div className='p-4'>
				{/* Stats Cards */}
				<div className='grid grid-cols-3 gap-4 mb-6'>
					<div className='bg-zinc-50 rounded-lg p-3'>
						<div className='text-xs text-zinc-600 mb-1'>Start Value</div>
						<div className='text-lg font-semibold text-zinc-900'>
							{formatCurrency(startTotal * 100)}
						</div>
					</div>
					<div className='bg-zinc-50 rounded-lg p-3'>
						<div className='text-xs text-zinc-600 mb-1'>Peak Value</div>
						<div className='text-lg font-semibold text-green-600'>
							{formatCurrency(maxTotal * 100)}
						</div>
					</div>
					<div className='bg-zinc-50 rounded-lg p-3'>
						<div className='text-xs text-zinc-600 mb-1'>Low Value</div>
						<div className='text-lg font-semibold text-red-600'>
							{formatCurrency(minTotal * 100)}
						</div>
					</div>
				</div>

				{/* Chart */}
				<ResponsiveContainer width='100%' height={400}>
					<AreaChart
						data={filteredChartData}
						margin={{ top: 10, right: 20, left: 20, bottom: 5 }}
						onMouseMove={(state: unknown) => {
							const chartState = state as {
								activeIndex?: string | number;
							};

							if (chartState && chartState.activeIndex != null) {
								// Convert activeIndex to integer
								const index =
									typeof chartState.activeIndex === 'string'
										? parseInt(chartState.activeIndex, 10)
										: chartState.activeIndex;

								const data = filteredChartData[index];
								if (data) {
									// Only update if the value has changed
									if (
										!hoveredValue ||
										hoveredValue.total !== data.total ||
										hoveredValue.date !== data.date ||
										hoveredValue.index !== index
									) {
										updateHoveredValue({
											total: data.total,
											date: data.date,
											index: index,
										});
									}
								}
							}
						}}
						onMouseLeave={() => {
							// Clear any pending throttled updates
							if (throttleRef.current) {
								clearTimeout(throttleRef.current);
							}
							setHoveredValue(null);
						}}
					>
						<XAxis
							dataKey='date'
							stroke='#71717a'
							style={{ fontSize: '12px' }}
						/>
						<YAxis
							stroke='#71717a'
							style={{ fontSize: '12px' }}
							tickFormatter={(value) => `$${value.toFixed(0)}`}
							hide={true}
						/>
						{/* <Legend wrapperStyle={{ fontSize: '12px' }} /> */}
						{hoveredValue && (
							<ReferenceLine
								x={hoveredValue.index}
								stroke='#3b82f6'
								strokeDasharray='5 5'
								strokeWidth={2}
								strokeOpacity={0.8}
								label={<CustomLabel value={hoveredValue.date} />}
							/>
						)}
						<Area
							type='monotone'
							dataKey='total'
							stroke='#3b82f6'
							fill='#3b82f6'
							fillOpacity={0.2}
							strokeWidth={3}
							name='Total Portfolio Value'
							dot={false}
							activeDot={true}
							animationDuration={300}
							isAnimationActive={true}
						/>
					</AreaChart>
				</ResponsiveContainer>
			</div>

			<div className='px-6 pb-4 text-xs text-zinc-500'>
				<p>
					💡 Chart shows the value of each position stacked over time based on
					daily market prices.
				</p>
			</div>
		</div>
	);
}
