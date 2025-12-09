'use client';

import { DropdownMenu, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { StatusBadge } from '@/components/ui/status-badge';
import { getPnLColor } from '@/lib/colors';
import { getMarkedLosses, toggleMarkedAsLoss } from '@/lib/marked-losses';
import { formatCurrency } from '@/lib/portfolio-aggregation';
import { useState } from 'react';

// Gear icon component
function GearIcon({ className }: { className?: string }) {
	return (
		<svg
			xmlns='http://www.w3.org/2000/svg'
			fill='none'
			viewBox='0 0 24 24'
			strokeWidth={1.5}
			stroke='currentColor'
			className={className ?? 'w-4 h-4'}
		>
			<path
				strokeLinecap='round'
				strokeLinejoin='round'
				d='M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z'
			/>
			<path
				strokeLinecap='round'
				strokeLinejoin='round'
				d='M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z'
			/>
		</svg>
	);
}

interface PositionWithDetails {
	ticker: string;
	title: string;
	subTitle: string;
	side: 'yes' | 'no';
	status: string;
	contracts: number;
	avgCostBasis: number;
	currentPrice: number;
	currentValue: number;
	costBasisTotal: number;
	unrealizedPnL: number;
	unrealizedPnLPercent: number;
	totalTraded: number;
}

interface OpenPositionsTableProps {
	positions: PositionWithDetails[];
}

type SortColumn =
	| 'ticker'
	| 'contracts'
	| 'avgCostBasis'
	| 'costBasisTotal'
	| 'currentPrice'
	| 'currentValue'
	| 'unrealizedPnL'
	| 'unrealizedPnLPercent';
type SortDirection = 'asc' | 'desc';

// SortableHeader component - defined outside to prevent re-creation
function SortableHeader({
	column,
	children,
	className = '',
	sortColumn,
	sortDirection,
	onSort,
	align = 'left',
}: {
	column: SortColumn;
	children: React.ReactNode;
	className?: string;
	sortColumn: SortColumn;
	sortDirection: SortDirection;
	onSort: (column: SortColumn) => void;
	align?: 'left' | 'center' | 'right';
}) {
	return (
		<th
			className={`py-3 px-4 font-medium text-zinc-600 cursor-pointer hover:text-zinc-900 transition-colors ${className}`}
			onClick={() => onSort(column)}
		>
			<div
				className={`flex items-center ${
					align === 'right'
						? 'justify-end'
						: align === 'center'
						? 'justify-center'
						: 'justify-start'
				} gap-1`}
			>
				{children}
				{sortColumn === column && (
					<span className='text-emerald-600'>
						{sortDirection === 'asc' ? '↑' : '↓'}
					</span>
				)}
			</div>
		</th>
	);
}

// Helper to load initial marked losses
function getInitialMarkedLosses(): Record<string, boolean> {
	if (typeof window === 'undefined') return {};
	const losses = getMarkedLosses();
	const lossMap: Record<string, boolean> = {};
	Object.keys(losses).forEach((ticker) => {
		lossMap[ticker] = true;
	});
	return lossMap;
}

export function OpenPositionsTable({ positions }: OpenPositionsTableProps) {
	const [sortColumn, setSortColumn] = useState<SortColumn>('currentValue');
	const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
	const [markedLosses, setMarkedLosses] = useState<Record<string, boolean>>(
		getInitialMarkedLosses
	);

	const handleToggleLoss = (ticker: string, costBasisTotal: number) => {
		const isNowMarked = toggleMarkedAsLoss(ticker, costBasisTotal);
		setMarkedLosses((prev) => ({
			...prev,
			[ticker]: isNowMarked,
		}));
	};

	const handleSort = (column: SortColumn) => {
		if (sortColumn === column) {
			setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
		} else {
			setSortColumn(column);
			setSortDirection('desc');
		}
	};

	const sortedPositions = [...positions].sort((a, b) => {
		// Always move marked losses to the bottom
		const aIsLoss = markedLosses[a.ticker];
		const bIsLoss = markedLosses[b.ticker];
		if (aIsLoss && !bIsLoss) return 1;
		if (!aIsLoss && bIsLoss) return -1;

		const aValue = a[sortColumn];
		const bValue = b[sortColumn];

		if (typeof aValue === 'string' && typeof bValue === 'string') {
			return sortDirection === 'asc'
				? aValue.localeCompare(bValue)
				: bValue.localeCompare(aValue);
		}

		const aNum = Number(aValue) || 0;
		const bNum = Number(bValue) || 0;
		return sortDirection === 'asc' ? aNum - bNum : bNum - aNum;
	});

	// Calculate totals (excluding marked losses from value, treating them as realized losses)
	const totalValue = positions.reduce((sum, p) => {
		if (markedLosses[p.ticker]) return sum; // Marked as loss = $0 value
		return sum + p.currentValue;
	}, 0);
	const totalCost = positions.reduce((sum, p) => sum + p.costBasisTotal, 0);
	const markedLossTotal = positions.reduce((sum, p) => {
		if (markedLosses[p.ticker]) return sum + p.costBasisTotal;
		return sum;
	}, 0);
	const totalPnL = positions.reduce((sum, p) => {
		if (markedLosses[p.ticker]) return sum - p.costBasisTotal; // Full loss
		return sum + p.unrealizedPnL;
	}, 0);
	const totalPnLPercent = totalCost > 0 ? (totalPnL / totalCost) * 100 : 0;

	if (positions.length === 0) {
		return (
			<div className='rounded-xl border bg-white p-8 text-center'>
				<p className='text-zinc-500'>No open positions</p>
			</div>
		);
	}

	return (
		<div className='flex flex-col gap-4'>
			{/* Summary Stats */}
			<div className='p-4 border rounded-xl'>
				<div className='grid grid-cols-2 md:grid-cols-5 gap-4'>
					<div>
						<div className='text-xs text-zinc-600 mb-1'>Positions</div>
						<div className='text-lg font-semibold'>{positions.length}</div>
					</div>
					<div>
						<div className='text-xs text-zinc-600 mb-1'>Total Value</div>
						<div className='text-lg font-semibold'>
							{formatCurrency(totalValue)}
						</div>
					</div>
					<div>
						<div className='text-xs text-zinc-600 mb-1'>Total Cost</div>
						<div className='text-lg font-semibold'>
							{formatCurrency(totalCost)}
						</div>
					</div>
					{markedLossTotal > 0 && (
						<div>
							<div className='text-xs text-zinc-600 mb-1'>Marked Losses</div>
							<div className='text-lg font-semibold text-red-600'>
								-{formatCurrency(markedLossTotal)}
							</div>
						</div>
					)}
					<div className='col-span-2 md:col-span-1'>
						<div className='text-xs text-zinc-600 mb-1'>Unrealized P&L</div>
						<div
							className='text-lg font-semibold'
							style={{ color: getPnLColor(totalPnL) }}
						>
							{totalPnL >= 0 ? '+' : ''}
							{formatCurrency(totalPnL)} ({totalPnL >= 0 ? '+' : ''}
							{totalPnLPercent.toFixed(2)}%)
						</div>
					</div>
				</div>
			</div>

			{/* Table with horizontal scroll and sticky first column */}
			<div className='border rounded-xl overflow-x-auto'>
				<table className='w-full text-sm min-w-[800px]'>
					<thead className='bg-zinc-50 border-b'>
						<tr>
							<th className='py-3 px-4 font-medium text-zinc-600 text-left sticky left-0 bg-zinc-50 z-10 min-w-[200px]'>
								Market
							</th>
							<th className='py-3 px-4 font-medium text-zinc-600 text-left hidden md:table-cell'>
								Status
							</th>
							<SortableHeader
								column='contracts'
								align='right'
								sortColumn={sortColumn}
								sortDirection={sortDirection}
								onSort={handleSort}
							>
								Contracts
							</SortableHeader>
							<SortableHeader
								column='avgCostBasis'
								align='right'
								sortColumn={sortColumn}
								sortDirection={sortDirection}
								onSort={handleSort}
							>
								Avg Cost
							</SortableHeader>
							<SortableHeader
								column='costBasisTotal'
								align='right'
								sortColumn={sortColumn}
								sortDirection={sortDirection}
								onSort={handleSort}
							>
								Cost
							</SortableHeader>
							<SortableHeader
								column='currentPrice'
								align='right'
								sortColumn={sortColumn}
								sortDirection={sortDirection}
								onSort={handleSort}
							>
								Current Price
							</SortableHeader>
							<SortableHeader
								column='currentValue'
								align='right'
								sortColumn={sortColumn}
								sortDirection={sortDirection}
								onSort={handleSort}
							>
								Value
							</SortableHeader>
							<SortableHeader
								column='unrealizedPnL'
								align='right'
								sortColumn={sortColumn}
								sortDirection={sortDirection}
								onSort={handleSort}
							>
								P&L
							</SortableHeader>
							<SortableHeader
								column='unrealizedPnLPercent'
								align='right'
								sortColumn={sortColumn}
								sortDirection={sortDirection}
								onSort={handleSort}
							>
								P&L %
							</SortableHeader>
							<th className='py-3 px-4 font-medium text-zinc-600 text-center w-12'></th>
						</tr>
					</thead>
					<tbody>
						{sortedPositions.map((position) => {
							const isMarkedLoss = markedLosses[position.ticker];
							return (
								<tr
									key={position.ticker}
									className='border-b last:border-b-0 transition-colors hover:bg-zinc-50'
								>
									<td className='py-3 px-4 sticky left-0 bg-white z-10'>
										<div className='flex items-start gap-2'>
											<div className='flex flex-col min-w-0'>
												{position.subTitle ? (
													<div className='flex flex-col gap-1'>
														<div className='text-base font-medium text-zinc-900'>
															<span
																className={
																	position.side === 'yes'
																		? 'text-emerald-700'
																		: 'text-red-700'
																}
															>
																{position.side.toUpperCase()}
															</span>
															{' · '}
															{position.subTitle}
														</div>
														<div className='text-xs text-zinc-500 truncate max-w-[180px]'>
															{position.title}
														</div>
													</div>
												) : (
													<div className='font-medium text-zinc-900'>
														{position.side.toUpperCase()} {position.ticker}
													</div>
												)}
											</div>
										</div>
									</td>
									<td className='py-3 px-4 hidden md:table-cell'>
										<StatusBadge variant={isMarkedLoss ? 'loss' : 'open'} />
									</td>
									<td className='py-3 px-4 text-right font-medium'>
										{position.contracts}
									</td>
									<td className='py-3 px-4 text-right'>
										{position.avgCostBasis.toFixed(0)}¢
									</td>
									<td className='py-3 px-4 text-right'>
										{formatCurrency(position.costBasisTotal)}
									</td>
									<td className='py-3 px-4 text-right'>
										{position.currentPrice.toFixed(0)}¢
									</td>
									<td className='py-3 px-4 text-right font-medium'>
										{isMarkedLoss ? (
											<span className='text-zinc-400'>$0.00</span>
										) : (
											formatCurrency(position.currentValue)
										)}
									</td>
									<td
										className='py-3 px-4 text-right font-medium'
										style={{
											color: getPnLColor(
												isMarkedLoss
													? -position.costBasisTotal
													: position.unrealizedPnL
											),
										}}
									>
										{isMarkedLoss ? (
											<span className='text-red-600'>
												-{formatCurrency(position.costBasisTotal)}
											</span>
										) : (
											<>
												{position.unrealizedPnL >= 0 ? '+' : ''}
												{formatCurrency(position.unrealizedPnL)}
											</>
										)}
									</td>
									<td
										className='py-3 px-4 text-right font-medium'
										style={{
											color: getPnLColor(
												isMarkedLoss ? -100 : position.unrealizedPnLPercent
											),
										}}
									>
										{isMarkedLoss ? (
											<span className='text-red-600'>-100.00%</span>
										) : (
											<>
												{position.unrealizedPnLPercent >= 0 ? '+' : ''}
												{position.unrealizedPnLPercent.toFixed(2)}%
											</>
										)}
									</td>
									<td className='py-3 px-4 text-center'>
										<DropdownMenu
											trigger={
												<GearIcon className='w-5 h-5 text-zinc-900 hover:text-zinc-700' />
											}
										>
											<DropdownMenuItem
												onClick={() =>
													handleToggleLoss(
														position.ticker,
														position.costBasisTotal
													)
												}
												variant={isMarkedLoss ? 'default' : 'danger'}
											>
												{isMarkedLoss ? 'Undo Loss' : 'Mark as Loss'}
											</DropdownMenuItem>
										</DropdownMenu>
									</td>
								</tr>
							);
						})}
					</tbody>
				</table>
			</div>
		</div>
	);
}
