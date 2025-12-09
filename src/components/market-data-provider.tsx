'use client';

import { CachedMarketData } from '@/lib/market-data-cache';
import { saveMarketDataBulkToCache } from '@/lib/market-data-service';
import { useEffect } from 'react';

interface MarketDataProviderProps {
	marketData: Array<Omit<CachedMarketData, 'cachedAt'>>;
	children: React.ReactNode;
}

/**
 * Client component that caches market data to localStorage
 * Wrap your components with this to ensure market data is cached
 */
export function MarketDataProvider({
	marketData,
	children,
}: MarketDataProviderProps) {
	useEffect(() => {
		// Cache the market data when component mounts
		if (marketData.length > 0) {
			const dataMap = new Map(marketData.map((data) => [data.ticker, data]));
			saveMarketDataBulkToCache(dataMap);
		}
	}, [marketData]);

	return <>{children}</>;
}
