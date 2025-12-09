/**
 * Tailwind CSS Colors
 * Use these for charts, dynamic styling, and anywhere you need colors in JS/TS
 */

export const colors = {
	// Zinc (Grays)
	zinc: {
		50: '#fafafa',
		100: '#f4f4f5',
		200: '#e4e4e7',
		300: '#d4d4d8',
		400: '#a1a1aa',
		500: '#71717a',
		600: '#52525b',
		700: '#3f3f46',
		800: '#27272a',
		900: '#18181b',
		950: '#09090b',
	},

	// Emerald (Greens - for positive/success)
	emerald: {
		50: '#ecfdf5',
		100: '#d1fae5',
		200: '#a7f3d0',
		300: '#6ee7b7',
		400: '#34d399',
		500: '#10b981',
		600: '#059669',
		700: '#047857',
		800: '#065f46',
		900: '#064e3b',
	},

	// Red (for negative/error)
	red: {
		50: '#fef2f2',
		100: '#fee2e2',
		200: '#fecaca',
		300: '#fca5a5',
		400: '#f87171',
		500: '#ef4444',
		600: '#dc2626',
		700: '#b91c1c',
		800: '#991b1b',
		900: '#7f1d1d',
	},

	// Blue (for charts/info)
	blue: {
		50: '#eff6ff',
		100: '#dbeafe',
		200: '#bfdbfe',
		300: '#93c5fd',
		400: '#60a5fa',
		500: '#3b82f6',
		600: '#2563eb',
		700: '#1d4ed8',
		800: '#1e40af',
		900: '#1e3a8a',
	},

	// Violet
	violet: {
		50: '#f5f3ff',
		100: '#ede9fe',
		200: '#ddd6fe',
		300: '#c4b5fd',
		400: '#a78bfa',
		500: '#8b5cf6',
		600: '#7c3aed',
		700: '#6d28d9',
		800: '#5b21b6',
		900: '#4c1d95',
	},

	// Amber (for warnings)
	amber: {
		50: '#fffbeb',
		100: '#fef3c7',
		200: '#fde68a',
		300: '#fcd34d',
		400: '#fbbf24',
		500: '#f59e0b',
		600: '#d97706',
		700: '#b45309',
		800: '#92400e',
		900: '#78350f',
	},

	// Cyan
	cyan: {
		50: '#ecfeff',
		100: '#cffafe',
		200: '#a5f3fc',
		300: '#67e8f9',
		400: '#22d3ee',
		500: '#06b6d4',
		600: '#0891b2',
		700: '#0e7490',
		800: '#155e75',
		900: '#164e63',
	},

	// Pink
	pink: {
		50: '#fdf2f8',
		100: '#fce7f3',
		200: '#fbcfe8',
		300: '#f9a8d4',
		400: '#f472b6',
		500: '#ec4899',
		600: '#db2777',
		700: '#be185d',
		800: '#9d174d',
		900: '#831843',
	},

	// Lime
	lime: {
		50: '#f7fee7',
		100: '#ecfccb',
		200: '#d9f99d',
		300: '#bef264',
		400: '#a3e635',
		500: '#84cc16',
		600: '#65a30d',
		700: '#4d7c0f',
		800: '#3f6212',
		900: '#365314',
	},

	// Orange
	orange: {
		50: '#fff7ed',
		100: '#ffedd5',
		200: '#fed7aa',
		300: '#fdba74',
		400: '#fb923c',
		500: '#f97316',
		600: '#ea580c',
		700: '#c2410c',
		800: '#9a3412',
		900: '#7c2d12',
	},

	// Indigo
	indigo: {
		50: '#eef2ff',
		100: '#e0e7ff',
		200: '#c7d2fe',
		300: '#a5b4fc',
		400: '#818cf8',
		500: '#6366f1',
		600: '#4f46e5',
		700: '#4338ca',
		800: '#3730a3',
		900: '#312e81',
	},
} as const;

// Portfolio-specific color aliases
export const portfolioColors = {
	positive: colors.emerald[500],
	positiveLight: colors.emerald[50],
	negative: colors.red[500],
	negativeLight: colors.red[50],
	chartLine: colors.blue[500],
	chartFill: colors.blue[500],
	balanceLine: colors.emerald[500],
	balanceFill: colors.emerald[500],
} as const;

// Allocation chart colors (for pie charts)
export const allocationColors = [
	colors.emerald[500], // Cash
	colors.blue[500],
	colors.violet[500],
	colors.amber[500],
	colors.red[500],
	colors.cyan[500],
	colors.pink[500],
	colors.lime[500],
	colors.orange[500],
	colors.indigo[500],
] as const;

/**
 * Get a color by name and shade
 * @example getColor('emerald', 500) // '#10b981'
 */
export function getColor(
	colorName: keyof typeof colors,
	shade: keyof (typeof colors)[typeof colorName]
): string {
	return colors[colorName][shade];
}

/**
 * Get allocation color by index (cycles through colors)
 * @example getAllocationColor(0) // emerald for cash
 * @example getAllocationColor(5) // cyan
 */
export function getAllocationColor(index: number): string {
	return allocationColors[index % allocationColors.length];
}

/**
 * Get positive or negative color based on value
 * @example getPnLColor(100) // emerald green
 * @example getPnLColor(-50) // red
 */
export function getPnLColor(value: number): string {
	return value >= 0 ? portfolioColors.positive : portfolioColors.negative;
}

/**
 * Get positive or negative background color based on value
 * @example getPnLBgColor(100) // light emerald
 * @example getPnLBgColor(-50) // light red
 */
export function getPnLBgColor(value: number): string {
	return value >= 0
		? portfolioColors.positiveLight
		: portfolioColors.negativeLight;
}
