import {
	allocationColors,
	colors,
	getAllocationColor,
	getColor,
	getPnLBgColor,
	getPnLColor,
	portfolioColors,
} from '@/lib/colors';
import { describe, expect, it } from 'vitest';

describe('colors', () => {
	describe('color constants', () => {
		it('should have all expected color palettes', () => {
			expect(colors.zinc).toBeDefined();
			expect(colors.emerald).toBeDefined();
			expect(colors.red).toBeDefined();
			expect(colors.blue).toBeDefined();
			expect(colors.violet).toBeDefined();
			expect(colors.amber).toBeDefined();
			expect(colors.cyan).toBeDefined();
			expect(colors.pink).toBeDefined();
			expect(colors.lime).toBeDefined();
			expect(colors.orange).toBeDefined();
			expect(colors.indigo).toBeDefined();
		});

		it('should have valid hex color values', () => {
			const hexColorRegex = /^#[0-9a-fA-F]{6}$/;

			expect(colors.emerald[500]).toMatch(hexColorRegex);
			expect(colors.red[500]).toMatch(hexColorRegex);
			expect(colors.blue[500]).toMatch(hexColorRegex);
		});

		it('should have shade range from 50 to 900/950', () => {
			expect(colors.emerald[50]).toBeDefined();
			expect(colors.emerald[100]).toBeDefined();
			expect(colors.emerald[500]).toBeDefined();
			expect(colors.emerald[900]).toBeDefined();

			// Zinc has 950
			expect(colors.zinc[950]).toBeDefined();
		});
	});

	describe('portfolioColors', () => {
		it('should have positive colors', () => {
			expect(portfolioColors.positive).toBe(colors.emerald[500]);
			expect(portfolioColors.positiveLight).toBe(colors.emerald[50]);
		});

		it('should have negative colors', () => {
			expect(portfolioColors.negative).toBe(colors.red[500]);
			expect(portfolioColors.negativeLight).toBe(colors.red[50]);
		});

		it('should have chart colors', () => {
			expect(portfolioColors.chartLine).toBe(colors.blue[500]);
			expect(portfolioColors.chartFill).toBe(colors.blue[500]);
			expect(portfolioColors.balanceLine).toBe(colors.emerald[500]);
			expect(portfolioColors.balanceFill).toBe(colors.emerald[500]);
		});
	});

	describe('allocationColors', () => {
		it('should have 10 colors', () => {
			expect(allocationColors.length).toBe(10);
		});

		it('should start with emerald (cash)', () => {
			expect(allocationColors[0]).toBe(colors.emerald[500]);
		});

		it('should contain distinct colors', () => {
			const uniqueColors = new Set(allocationColors);
			expect(uniqueColors.size).toBe(allocationColors.length);
		});
	});

	describe('getColor', () => {
		it('should return correct color by name and shade', () => {
			expect(getColor('emerald', 500)).toBe('#10b981');
			expect(getColor('red', 500)).toBe('#ef4444');
			expect(getColor('blue', 500)).toBe('#3b82f6');
		});

		it('should return light shades', () => {
			expect(getColor('emerald', 50)).toBe('#ecfdf5');
			expect(getColor('red', 50)).toBe('#fef2f2');
		});

		it('should return dark shades', () => {
			expect(getColor('emerald', 900)).toBe('#064e3b');
			expect(getColor('red', 900)).toBe('#7f1d1d');
		});

		it('should return zinc grays', () => {
			expect(getColor('zinc', 100)).toBe('#f4f4f5');
			expect(getColor('zinc', 800)).toBe('#27272a');
		});
	});

	describe('getAllocationColor', () => {
		it('should return correct color for valid index', () => {
			expect(getAllocationColor(0)).toBe(colors.emerald[500]);
			expect(getAllocationColor(1)).toBe(colors.blue[500]);
			expect(getAllocationColor(2)).toBe(colors.violet[500]);
		});

		it('should cycle through colors for index >= 10', () => {
			// Index 10 should wrap to 0
			expect(getAllocationColor(10)).toBe(getAllocationColor(0));
			expect(getAllocationColor(11)).toBe(getAllocationColor(1));
			expect(getAllocationColor(15)).toBe(getAllocationColor(5));
		});

		it('should handle large indices', () => {
			expect(getAllocationColor(100)).toBe(getAllocationColor(0));
			expect(getAllocationColor(103)).toBe(getAllocationColor(3));
		});
	});

	describe('getPnLColor', () => {
		it('should return positive color for positive values', () => {
			expect(getPnLColor(100)).toBe(portfolioColors.positive);
			expect(getPnLColor(0.01)).toBe(portfolioColors.positive);
			expect(getPnLColor(999999)).toBe(portfolioColors.positive);
		});

		it('should return positive color for zero', () => {
			expect(getPnLColor(0)).toBe(portfolioColors.positive);
		});

		it('should return negative color for negative values', () => {
			expect(getPnLColor(-100)).toBe(portfolioColors.negative);
			expect(getPnLColor(-0.01)).toBe(portfolioColors.negative);
			expect(getPnLColor(-999999)).toBe(portfolioColors.negative);
		});
	});

	describe('getPnLBgColor', () => {
		it('should return positive background color for positive values', () => {
			expect(getPnLBgColor(100)).toBe(portfolioColors.positiveLight);
			expect(getPnLBgColor(0.01)).toBe(portfolioColors.positiveLight);
		});

		it('should return positive background color for zero', () => {
			expect(getPnLBgColor(0)).toBe(portfolioColors.positiveLight);
		});

		it('should return negative background color for negative values', () => {
			expect(getPnLBgColor(-100)).toBe(portfolioColors.negativeLight);
			expect(getPnLBgColor(-0.01)).toBe(portfolioColors.negativeLight);
		});
	});
});
