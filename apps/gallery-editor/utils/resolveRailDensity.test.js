/**
 * Seam: takeover sidebar rail density from hypothetical canvas leftover.
 *
 * @package
 */

import { parseCssPx, resolveRailDensity } from './resolveRailDensity';

describe('parseCssPx', () => {
	it('reads a pixel CSS custom property', () => {
		expect(parseCssPx('720px')).toBe(720);
	});

	it('returns null when the value is not a pixel length', () => {
		expect(parseCssPx('')).toBe(null);
		expect(parseCssPx('720')).toBe(null);
	});
});

const COMFORTABLE = {
	railWidth: 232,
	panelWidth: 404,
	stagePaddingX: 24,
	minLeftover: 720,
};

describe('resolveRailDensity', () => {
	it('is compact when hypothetical leftover is below the canvas floor', () => {
		expect(
			resolveRailDensity({
				...COMFORTABLE,
				mountWidth: 1280,
				auxWidth: 0,
			})
		).toBe('compact');
	});

	it('is comfortable when leftover meets the canvas floor', () => {
		expect(
			resolveRailDensity({
				...COMFORTABLE,
				mountWidth: 1440,
				auxWidth: 0,
			})
		).toBe('comfortable');
	});

	it('is comfortable when leftover equals the canvas floor', () => {
		expect(
			resolveRailDensity({
				...COMFORTABLE,
				mountWidth: 1380,
				auxWidth: 0,
			})
		).toBe('comfortable');
	});

	it('counts the auxiliary column against leftover', () => {
		expect(
			resolveRailDensity({
				...COMFORTABLE,
				mountWidth: 1440,
				auxWidth: 320,
			})
		).toBe('compact');
	});

	it('stays comfortable on a wide mount even with aux open', () => {
		expect(
			resolveRailDensity({
				...COMFORTABLE,
				mountWidth: 1920,
				auxWidth: 320,
			})
		).toBe('comfortable');
	});

	it('is compact at the desktop editor minimum width', () => {
		expect(
			resolveRailDensity({
				...COMFORTABLE,
				mountWidth: 1025,
				auxWidth: 0,
			})
		).toBe('compact');
	});

	it('stays comfortable when mount width is not a positive number', () => {
		expect(
			resolveRailDensity({
				...COMFORTABLE,
				mountWidth: 0,
				auxWidth: 0,
			})
		).toBe('comfortable');
	});
});
