// Utility to manage positions marked as losses in localStorage

const STORAGE_KEY = 'marked-losses';

export interface MarkedLoss {
	ticker: string;
	markedAt: number; // timestamp
	lossAmount: number; // the amount lost (cost basis)
}

export function getMarkedLosses(): Record<string, MarkedLoss> {
	if (typeof window === 'undefined') return {};

	try {
		const stored = localStorage.getItem(STORAGE_KEY);
		return stored ? JSON.parse(stored) : {};
	} catch {
		return {};
	}
}

export function isMarkedAsLoss(ticker: string): boolean {
	const losses = getMarkedLosses();
	return ticker in losses;
}

export function markAsLoss(ticker: string, lossAmount: number): void {
	if (typeof window === 'undefined') return;

	const losses = getMarkedLosses();
	losses[ticker] = {
		ticker,
		markedAt: Date.now(),
		lossAmount,
	};
	localStorage.setItem(STORAGE_KEY, JSON.stringify(losses));
}

export function unmarkAsLoss(ticker: string): void {
	if (typeof window === 'undefined') return;

	const losses = getMarkedLosses();
	delete losses[ticker];
	localStorage.setItem(STORAGE_KEY, JSON.stringify(losses));
}

export function toggleMarkedAsLoss(
	ticker: string,
	lossAmount: number
): boolean {
	if (isMarkedAsLoss(ticker)) {
		unmarkAsLoss(ticker);
		return false;
	} else {
		markAsLoss(ticker, lossAmount);
		return true;
	}
}

export function getTotalMarkedLosses(): number {
	const losses = getMarkedLosses();
	return Object.values(losses).reduce((sum, loss) => sum + loss.lossAmount, 0);
}

export function clearAllMarkedLosses(): void {
	if (typeof window === 'undefined') return;
	localStorage.removeItem(STORAGE_KEY);
}
