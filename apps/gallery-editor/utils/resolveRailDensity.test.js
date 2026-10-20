/**
 * Seam: takeover sidebar layout measurement helpers.
 *
 * Automatic comfortable/compact rail switching is retired; the rail is a fixed
 * 112 CSS px column. These helpers only parse CSS lengths and expose
 * measurement fallbacks that must stay aligned with theme tokens.
 *
 * @package
 */

import { parseCssPx, RAIL_LAYOUT_FALLBACKS } from './resolveRailDensity';

describe('parseCssPx', () => {
	it('reads a pixel CSS custom property', () => {
		expect(parseCssPx('720px')).toBe(720);
	});

	it('returns null when the value is not a pixel length', () => {
		expect(parseCssPx('')).toBe(null);
		expect(parseCssPx('720')).toBe(null);
	});
});

describe('RAIL_LAYOUT_FALLBACKS', () => {
	it('uses the fixed rail width for measurement fallbacks', () => {
		expect(RAIL_LAYOUT_FALLBACKS.railWidth).toBe(112);
	});

	it('keeps the settings panel width for leftover math', () => {
		expect(RAIL_LAYOUT_FALLBACKS.panelWidth).toBe(400);
		expect(RAIL_LAYOUT_FALLBACKS.stagePaddingX).toBeGreaterThan(0);
	});
});
