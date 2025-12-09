'use client';

import { getAllocationColor } from '@/lib/colors';
import { getMarkedLosses } from '@/lib/marked-losses';
import { formatCurrency } from '@/lib/portfolio-aggregation';
import { useEffect, useRef, useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

interface AllocationItem {
	name: string;
	ticker: string;
	title?: string;
	value: number; // in cents
	contracts?: number;
	[key: string]: string | number | undefined;
}

interface PortfolioAllocationProps {
	cashBalance: number; // in cents
	openPositions: Array<{
		ticker: string;
		subTitle?: string;
		title?: string;
		position: number;
		currentValue: number; // in cents
	}>;
}

// Custom tooltip component (defined outside to prevent re-creation on render)
function CustomTooltip({
	active,
	payload,
	totalValue,
}: {
	active?: boolean;
	payload?: Array<{ payload: AllocationItem }>;
	totalValue: number;
}) {
	if (active && payload && payload.length) {
		const data = payload[0].payload;
		const percentage = totalValue > 0 ? (data.value / totalValue) * 100 : 0;
		return (
			<div className='bg-white border rounded-lg shadow-lg p-3'>
				<p className='font-semibold text-zinc-900'>{data.name}</p>
				<p className='text-sm text-zinc-600'>
					{formatCurrency(data.value)} ({percentage.toFixed(1)}%)
				</p>
				{data.contracts && (
					<p className='text-xs text-zinc-500'>
						{data.contracts} contract{data.contracts !== 1 ? 's' : ''}
					</p>
				)}
			</div>
		);
	}
	return null;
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

export function PortfolioAllocation({
	cashBalance,
	openPositions,
}: PortfolioAllocationProps) {
	const [markedLosses, setMarkedLosses] = useState<Record<string, boolean>>({});
	const isHydratedRef = useRef(false);

	// Load marked losses after hydration to avoid SSR mismatch
	useEffect(() => {
		if (!isHydratedRef.current) {
			isHydratedRef.current = true;
			queueMicrotask(() => {
				const losses = getInitialMarkedLosses();
				if (Object.keys(losses).length > 0) {
					setMarkedLosses(losses);
				}
			});
		}
	}, []);

	// Calculate total marked losses value
	const markedLossesTotal = openPositions.reduce((sum, pos) => {
		if (markedLosses[pos.ticker]) {
			return sum + pos.currentValue;
		}
		return sum;
	}, 0);

	// Build allocation data, excluding marked losses from positions
	const allocationData: AllocationItem[] = [
		{
			name: 'Cash',
			ticker: 'CASH',
			value: cashBalance,
		},
		...openPositions
			.filter((pos) => !markedLosses[pos.ticker])
			.map((pos) => ({
				name: pos.subTitle || pos.ticker,
				ticker: pos.ticker,
				title: pos.title,
				value: pos.currentValue,
				contracts: pos.position,
			})),
	];

	// Add marked losses as a single entry if there are any
	if (markedLossesTotal > 0) {
		const markedCount = Object.keys(markedLosses).filter(
			(ticker) => markedLosses[ticker]
		).length;
		allocationData.push({
			name: `Marked Losses (${markedCount})`,
			ticker: 'MARKED_LOSSES',
			value: 0, // Show as $0 value since these are considered lost
			contracts: undefined,
		});
	}

	// Filter out zero/negative values and sort by value
	const filteredData = allocationData
		.filter((item) => item.value > 0)
		.sort((a, b) => b.value - a.value);

	const totalValue = filteredData.reduce((sum, item) => sum + item.value, 0);

	return (
		<div className='rounded-xl border bg-white overflow-hidden'>
			<div className='p-4 border-b bg-zinc-50'>
				<h2 className='text-lg font-semibold'>Portfolio Allocation</h2>
				<p className='text-sm text-muted-foreground'>
					Current distribution of assets
				</p>
			</div>

			<div className='p-4'>
				<div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
					{/* Pie Chart */}
					<div className='flex flex-col items-center'>
						<ResponsiveContainer width='100%' height={300}>
							<PieChart>
								<Pie
									data={filteredData}
									cx='50%'
									cy='50%'
									innerRadius={0}
									outerRadius={150}
									paddingAngle={0}
									dataKey='value'
									animationDuration={300}
								>
									{filteredData.map((_, index) => (
										<Cell
											key={`cell-${index}`}
											fill={getAllocationColor(index)}
											stroke='white'
											strokeWidth={2}
										/>
									))}
								</Pie>
								<Tooltip content={<CustomTooltip totalValue={totalValue} />} />
							</PieChart>
						</ResponsiveContainer>
						<div className='text-center mt-2'>
							<div className='text-2xl font-bold text-zinc-900'>
								{formatCurrency(totalValue)}
							</div>
							<div className='text-sm text-zinc-500'>Total Portfolio Value</div>
						</div>
					</div>

					{/* Table */}
					<div className='overflow-auto max-h-[380px]'>
						<table className='w-full text-sm'>
							<thead className='sticky top-0 bg-white'>
								<tr className='border-b'>
									<th className='text-left py-2 px-3 font-medium text-zinc-600'>
										Asset
									</th>
									<th className='text-right py-2 px-3 font-medium text-zinc-600'>
										Value
									</th>
									<th className='text-right py-2 px-3 font-medium text-zinc-600'>
										%
									</th>
								</tr>
							</thead>
							<tbody>
								{filteredData.map((item, index) => {
									const percentage =
										totalValue > 0 ? (item.value / totalValue) * 100 : 0;
									return (
										<tr
											key={item.ticker}
											className='border-b last:border-b-0 hover:bg-zinc-50'
										>
											<td className='py-3 px-3'>
												<div className='flex items-center gap-2'>
													<div
														className='w-3 h-3 rounded-full flex-shrink-0'
														style={{
															backgroundColor: getAllocationColor(index),
														}}
													/>
													<div className='min-w-0'>
														<div className='font-medium text-zinc-900'>
															{item.name}
														</div>
														{item.title && (
															<div className='text-xs text-zinc-500 truncate whitespace-normal overflow-visible'>
																{item.title}
															</div>
														)}
														{item.contracts && (
															<div className='text-xs text-zinc-400'>
																{item.contracts} share
																{item.contracts !== 1 ? 's' : ''}
															</div>
														)}
													</div>
												</div>
											</td>
											<td className='py-3 px-3 text-right font-medium text-zinc-900'>
												{formatCurrency(item.value)}
											</td>
											<td className='py-3 px-3 text-right text-zinc-600'>
												{percentage.toFixed(1)}%
											</td>
										</tr>
									);
								})}
							</tbody>
						</table>
					</div>
				</div>
			</div>
		</div>
	);
}
