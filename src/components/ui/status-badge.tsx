import { cn } from '@/lib/utils';

type BadgeVariant = 'buy' | 'sell' | 'settled' | 'open' | 'yes' | 'no' | 'loss';

interface StatusBadgeProps {
	variant: BadgeVariant;
	children?: React.ReactNode;
	className?: string;
}

const variantStyles: Record<BadgeVariant, string> = {
	buy: 'bg-emerald-100 text-emerald-700',
	sell: 'bg-orange-100 text-orange-700',
	settled: 'bg-blue-100 text-blue-700',
	open: 'bg-blue-100 text-blue-700',
	yes: 'bg-emerald-100 text-emerald-700',
	no: 'bg-red-100 text-red-700',
	loss: 'bg-red-100 text-red-700',
};

const variantLabels: Record<BadgeVariant, string> = {
	buy: 'BUY',
	sell: 'SELL',
	settled: 'SETTLED',
	open: 'OPEN',
	yes: 'YES',
	no: 'NO',
	loss: 'MARKED AS LOSS',
};

export function StatusBadge({
	variant,
	children,
	className,
}: StatusBadgeProps) {
	return (
		<span
			className={cn(
				'inline-flex px-2 py-1 text-xs font-medium rounded-full',
				variantStyles[variant],
				className
			)}
		>
			{children ?? variantLabels[variant]}
		</span>
	);
}
