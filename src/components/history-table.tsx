'use client';

import { StatusBadge } from '@/components/ui/status-badge';
import { getPnLColor } from '@/lib/colors';
import { formatCurrency } from '@/lib/portfolio-aggregation';

interface HistoryItem {
	id: string;
	type: 'fill' | 'settlement';
	ticker: string;
	title: string;
	subTitle: string;
	timestamp: string;
	action?: 'buy' | 'sell';
	side?: 'yes' | 'no';
	count?: number;
	price?: number;
	revenue?: number;
}

interface HistoryTableProps {
	items: HistoryItem[];
}

function formatDate(timestamp: string): string {
	const date = new Date(timestamp);
	return date.toLocaleDateString('en-US', {
		month: 'short',
		day: 'numeric',
		year: 'numeric',
	});
}

function formatTime(timestamp: string): string {
	const date = new Date(timestamp);
	return date.toLocaleTimeString('en-US', {
		hour: 'numeric',
		minute: '2-digit',
		hour12: true,
	});
}

export function HistoryTable({ items }: HistoryTableProps) {
	if (items.length === 0) {
		return (
			<div className='rounded-xl border bg-white p-8 text-center'>
				<p className='text-zinc-500'>No history available</p>
			</div>
		);
	}

	// Calculate summary stats
	const fillCount = items.filter((i) => i.type === 'fill').length;
	const settlementCount = items.filter((i) => i.type === 'settlement').length;
	const totalRevenue = items
		.filter((i) => i.type === 'settlement')
		.reduce((sum, i) => sum + (i.revenue ?? 0), 0);

	return (
		<div className='flex flex-col gap-4 overflow-hidden'>
			{/* Summary Stats */}
			<div className='p-4 border rounded-xl'>
				<div className='grid grid-cols-3 gap-4'>
					<div>
						<div className='text-xs text-zinc-600 mb-1'>Total Trades</div>
						<div className='text-lg font-semibold'>{fillCount}</div>
					</div>
					<div>
						<div className='text-xs text-zinc-600 mb-1'>Settlements</div>
						<div className='text-lg font-semibold'>{settlementCount}</div>
					</div>
					<div>
						<div className='text-xs text-zinc-600 mb-1'>
							Total Settlement Revenue
						</div>
						<div
							className='text-lg font-semibold'
							style={{ color: getPnLColor(totalRevenue) }}
						>
							{totalRevenue >= 0 ? '+' : ''}
							{formatCurrency(totalRevenue)}
						</div>
					</div>
				</div>
			</div>

			{/* Table with horizontal scroll and sticky first column */}
			<div className='border rounded-xl overflow-x-auto'>
				<table className='w-full text-sm min-w-[700px]'>
					<thead className='bg-zinc-50 border-b'>
						<tr>
							<th className='py-3 px-4 font-medium text-zinc-600 text-left sticky left-0 bg-zinc-50 z-10 min-w-[120px]'>
								Date
							</th>
							<th className='py-3 px-4 font-medium text-zinc-600 text-left hidden md:table-cell'>
								Type
							</th>
							<th className='py-3 px-4 font-medium text-zinc-600 text-left'>
								Market
							</th>
							<th className='py-3 px-4 font-medium text-zinc-600 text-right'>
								Shares
							</th>
							<th className='py-3 px-4 font-medium text-zinc-600 text-right'>
								Price
							</th>
							<th className='py-3 px-4 font-medium text-zinc-600 text-right'>
								Amount
							</th>
						</tr>
					</thead>
					<tbody>
						{items.map((item) => (
							<tr
								key={item.id}
								className='border-b last:border-b-0 hover:bg-zinc-50 transition-colors'
							>
								<td className='py-3 px-4 sticky left-0 bg-white z-10'>
									<div className='font-medium text-zinc-900'>
										{formatDate(item.timestamp)}
									</div>
									<div className='text-xs text-zinc-500'>
										{formatTime(item.timestamp)}
									</div>
								</td>
								<td className='py-3 px-4 hidden md:table-cell'>
									{item.type === 'fill' ? (
										<StatusBadge variant={item.action ?? 'buy'} />
									) : (
										<StatusBadge variant='settled' />
									)}
								</td>
								<td className='py-3 px-4'>
									<div className='text-base font-medium text-zinc-900'>
										{item.type === 'fill' && item.side && (
											<>
												<span
													className={
														item.side === 'yes'
															? 'text-emerald-600'
															: 'text-red-600'
													}
												>
													{item.side.toUpperCase()}
												</span>
												{' · '}
											</>
										)}
										{item.subTitle ? item.subTitle : item.ticker}
									</div>
									<div className='text-xs text-zinc-500 max-w-[180px] truncate'>
										{item.title}
									</div>
								</td>
								<td className='py-3 px-4 text-right'>
									{item.type === 'fill' ? (
										<div className='font-medium text-zinc-900'>
											{item.count}
										</div>
									) : (
										<div className='text-zinc-400'>—</div>
									)}
								</td>
								<td className='py-3 px-4 text-right'>
									{item.type === 'fill' ? (
										<div className='text-zinc-700'>{item.price}¢</div>
									) : (
										<div className='text-zinc-400'>—</div>
									)}
								</td>
								<td className='py-3 px-4 text-right'>
									{item.type === 'fill' ? (
										<div className='font-medium text-zinc-900'>
											{formatCurrency((item.count ?? 0) * (item.price ?? 0))}
										</div>
									) : (
										<div
											className='font-medium'
											style={{ color: getPnLColor(item.revenue ?? 0) }}
										>
											{(item.revenue ?? 0) >= 0 ? '+' : ''}
											{formatCurrency(item.revenue ?? 0)}
										</div>
									)}
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</div>
	);
}
