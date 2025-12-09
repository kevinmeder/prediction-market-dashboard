/**
 * Portfolio Balance Chart Component
 * Displays the user's overall balance on a day-to-day basis
 */

'use client';

import { Button } from '@/components/ui/button';
import { ButtonGroup } from '@/components/ui/button-group';
import { useIsMobile } from '@/hooks/use-mobile';
import { getColor } from '@/lib/colors';
import {
	DailyBalancePoint,
	calculateBalanceStats,
} from '@/lib/daily-balance-tracking';
import { getMarkedLosses } from '@/lib/marked-losses';
import { formatCurrency } from '@/lib/portfolio-aggregation';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
	Line,
	LineChart,
	ReferenceDot,
	ReferenceLine,
	ResponsiveContainer,
	XAxis,
	YAxis,
} from 'recharts';

type Timeframe = '1W' | '1M' | '6M' | '1Y' | 'ALL';

interface PortfolioBalanceChartProps {
	dailyBalances: DailyBalancePoint[];
	openPositions?: Array<{
		ticker: string;
		currentValue: number; // in cents
	}>;
	cashBalance?: number; // in cents - actual current cash balance
}

// Helper to load marked losses
function getInitialMarkedLosses(): Record<string, boolean> {
	if (typeof window === 'undefined') return {};
	const losses = getMarkedLosses();
	const lossMap: Record<string, boolean> = {};
	Object.keys(losses).forEach((ticker) => {
		lossMap[ticker] = true;
	});
	return lossMap;
}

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
	const textWidth = text.length * 6;
	const textHeight = 12;

	return (
		<g style={{ transform: `translateY(${textHeight}px)` }}>
			<rect
				x={x - textWidth / 2}
				y={y - textHeight}
				width={textWidth}
				height={textHeight}
				fill='white'
			/>
			<text
				x={x}
				y={y - textHeight / 2}
				textAnchor='middle'
				fill={getColor('zinc', 500)}
				fontSize={12}
				fontWeight={500}
			>
				{text}
			</text>
		</g>
	);
};

export function PortfolioBalanceChart({
	dailyBalances,
	openPositions = [],
	cashBalance = 0,
}: PortfolioBalanceChartProps) {
	const [hoveredValue, setHoveredValue] = useState<{
		totalBalance: number;
		date: string;
		index: number;
		cashBalance: number;
		openPositionsValue: number;
	} | null>(null);
	const [timeframe, setTimeframe] = useState<Timeframe>('ALL');
	const [markedLosses, setMarkedLosses] = useState<Record<string, boolean>>({});
	const isMobile = useIsMobile();
	const isHydratedRef = useRef(false);

	// Load marked losses after hydration to avoid SSR mismatch
	useEffect(() => {
		if (!isHydratedRef.current) {
			isHydratedRef.current = true;
			// Use queueMicrotask to avoid lint warning about setState in effect
			queueMicrotask(() => {
				const losses = getInitialMarkedLosses();
				if (Object.keys(losses).length > 0) {
					setMarkedLosses(losses);
				}
			});
		}
	}, []);

	// Calculate total positions value and adjustment for marked losses
	const totalPositionsValue = openPositions.reduce((sum, pos) => {
		if (markedLosses[pos.ticker]) {
			return sum; // Exclude marked losses from total
		}
		return sum + pos.currentValue;
	}, 0);

	// Calculate actual current balance from cash + positions (excluding marked losses)
	const actualCurrentBalance = cashBalance + totalPositionsValue;

	// Throttle refs
	const throttleRef = useRef<NodeJS.Timeout | null>(null);
	const lastUpdateRef = useRef<number>(0);

	const updateHoveredValue = useCallback(
		(
			newValue: {
				totalBalance: number;
				date: string;
				index: number;
				cashBalance: number;
				openPositionsValue: number;
			} | null
		) => {
			const now = Date.now();
			const timeSinceLastUpdate = now - lastUpdateRef.current;

			if (timeSinceLastUpdate >= 50) {
				setHoveredValue(newValue);
				lastUpdateRef.current = now;
			} else {
				if (throttleRef.current) {
					clearTimeout(throttleRef.current);
				}
				throttleRef.current = setTimeout(() => {
					setHoveredValue(newValue);
					lastUpdateRef.current = Date.now();
				}, 50 - timeSinceLastUpdate);
			}
		},
		[]
	);

	if (dailyBalances.length === 0) {
		return (
			<div className='rounded-xl border bg-white p-8 text-center'>
				<p className='text-zinc-500'>No balance data available yet</p>
			</div>
		);
	}

	// Filter data based on timeframe
	const filterDataByTimeframe = (
		data: DailyBalancePoint[]
	): DailyBalancePoint[] => {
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

		return data.filter((d) => {
			// Parse YYYY-MM-DD as local date
			const [year, month, day] = d.date.split('-').map(Number);
			const dataDate = new Date(year, month - 1, day);
			return dataDate >= cutoffDate;
		});
	};

	const filteredData = filterDataByTimeframe(dailyBalances);

	// Prepare chart data (convert cents to dollars)
	// When hovering, split into left (full opacity) and right (60% opacity) segments
	const chartData = filteredData.map((d, i) => {
		const totalBalanceDollars = d.totalBalance / 100;
		return {
			...d,
			totalBalanceDollars,
			cashBalanceDollars: d.cashBalance / 100,
			openPositionsValueDollars: d.openPositionsValue / 100,
			// Left segment: up to and including hovered index (full opacity)
			leftBalance: hoveredValue
				? i <= hoveredValue.index
					? totalBalanceDollars
					: null
				: totalBalanceDollars,
			// Right segment: from hovered index onwards (60% opacity)
			rightBalance:
				hoveredValue && i >= hoveredValue.index ? totalBalanceDollars : null,
		};
	});

	// Calculate statistics
	const stats = calculateBalanceStats(filteredData);

	// Use hovered value if available, otherwise use actual current balance
	const displayBalance = hoveredValue?.totalBalance ?? actualCurrentBalance;
	const displayCash = hoveredValue?.cashBalance ?? cashBalance;
	const displayPositions =
		hoveredValue?.openPositionsValue ?? totalPositionsValue;
	const change = displayBalance - stats.startBalance;
	const percentChange =
		stats.startBalance > 0 ? (change / stats.startBalance) * 100 : 0;

	const handleMove = (state: unknown) => {
		const chartState = state as {
			activeIndex?: string | number;
		};

		if (chartState && chartState.activeIndex != null) {
			const index =
				typeof chartState.activeIndex === 'string'
					? parseInt(chartState.activeIndex, 10)
					: chartState.activeIndex;

			const data = filteredData[index];
			if (data) {
				if (
					!hoveredValue ||
					hoveredValue.totalBalance !== data.totalBalance ||
					hoveredValue.date !== data.displayDate ||
					hoveredValue.index !== index
				) {
					updateHoveredValue({
						totalBalance: data.totalBalance,
						date: data.displayDate,
						index: index,
						cashBalance: data.cashBalance,
						openPositionsValue: data.openPositionsValue,
					});
				}
			}
		}
	};

	const handleEnd = () => {
		if (throttleRef.current) {
			clearTimeout(throttleRef.current);
		}
		setHoveredValue(null);
	};

	return (
		<div className='flex flex-col gap-4'>
			<div className='flex flex-col md:flex-row justify-between'>
				<div className='flex flex-col gap-1'>
					<div className='text-4xl font-bold text-zinc-900'>
						{formatCurrency(displayBalance)}
					</div>
					<div
						className={`text-lg font-medium ${
							change >= 0 ? 'text-green-600' : 'text-red-600'
						}`}
					>
						{change >= 0 ? '+' : ''}
						{formatCurrency(change)} ({change >= 0 ? '+' : ''}
						{percentChange.toFixed(2)}%)
					</div>
				</div>
				<div>
					<div className='grid grid-cols-2 gap-4 mt-4 md:mt-[-2rem] mb-4'>
						<div className='bg-zinc-50 rounded-lg p-3 text-center'>
							<div className='text-xs text-zinc-600 mb-1'>Cash Position</div>
							<div className='text-lg font-semibold text-zinc-900'>
								{formatCurrency(displayCash)}
							</div>
						</div>
						<div className='bg-zinc-50 rounded-lg p-3 text-center'>
							<div className='text-xs text-zinc-600 mb-1'>Positions Value</div>
							<div className='text-lg font-semibold'>
								{formatCurrency(displayPositions)}
							</div>
						</div>
					</div>
					<ButtonGroup className='flex w-full md:w-auto md:block'>
						{(['1W', '1M', '6M', '1Y', 'ALL'] as Timeframe[]).map((tf) => (
							<Button
								key={tf}
								onClick={() => setTimeframe(tf)}
								className={`flex-1 md:flex-none px-4 py-1 text-sm font-medium rounded-md transition-colors cursor-pointer ${
									timeframe === tf
										? 'bg-emerald-600 hover:bg-emerald-800 text-white'
										: 'bg-white text-zinc-700 border border-zinc-300 hover:bg-zinc-100'
								}`}
							>
								{tf}
							</Button>
						))}
					</ButtonGroup>
				</div>
			</div>

			<div className='mx-[-1rem]'>
				{/* Chart */}
				<ResponsiveContainer width='100%' height={400}>
					<LineChart
						data={chartData}
						margin={{ top: 10, right: 20, left: 20, bottom: 5 }}
						onMouseMove={handleMove}
						onMouseLeave={handleEnd}
						onTouchMove={handleMove}
						onTouchEnd={handleEnd}
					>
						<XAxis
							dataKey='displayDate'
							stroke={getColor('zinc', 500)}
							style={{ fontSize: '12px' }}
							hide={isMobile}
						/>
						<YAxis
							stroke={getColor('zinc', 500)}
							style={{ fontSize: '12px' }}
							tickFormatter={(value) => `$${value.toFixed(0)}`}
							hide={true}
						/>
						{hoveredValue && chartData[hoveredValue.index] && (
							<>
								<ReferenceLine
									x={chartData[hoveredValue.index].displayDate}
									stroke={getColor('zinc', 500)}
									strokeDasharray='5 5'
									strokeWidth={1}
									strokeOpacity={0.8}
									label={<CustomLabel value={hoveredValue.date} />}
								/>
								<ReferenceDot
									x={chartData[hoveredValue.index].displayDate}
									y={chartData[hoveredValue.index].totalBalanceDollars}
									r={4}
									fill='#10b981'
									stroke='white'
									strokeWidth={2}
									label={{
										value: formatCurrency(
											chartData[hoveredValue.index].totalBalanceDollars * 100
										),
										position: 'right',
										fill: getColor('emerald', 600),
										fontSize: 20,
										fontWeight: 600,
										offset: 10,
									}}
								/>
							</>
						)}
						<Line
							type='monotone'
							dataKey='leftBalance'
							stroke='#10b981'
							strokeWidth={3}
							name='Total Balance'
							dot={false}
							activeDot={false}
							animationDuration={300}
							isAnimationActive={!hoveredValue}
							connectNulls={false}
						/>
						{hoveredValue && (
							<Line
								type='monotone'
								dataKey='rightBalance'
								stroke='#10b981'
								strokeWidth={3}
								strokeOpacity={0.2}
								name='Total Balance Right'
								dot={false}
								activeDot={false}
								animationDuration={0}
								isAnimationActive={false}
								connectNulls={false}
							/>
						)}
					</LineChart>
				</ResponsiveContainer>
			</div>
		</div>
	);
}
