/**
 * Seam: settings→config — Showcase center scale keeps the saved decimal
 * (canvas and visitor), editor QA 2026-10-29 ticket 02.
 *
 * @jest-environment node
 */

import { settingsToConfig } from './settingsToConfig';

/**
 * @param {*} centerScale Stored showcase.centerScale.
 * @return {number} Config center scale.
 */
function configCenterScale(centerScale) {
	return settingsToConfig({
		general: { type: 'showcase' },
		showcase: { centerScale },
	}).showcase.centerScale;
}

describe('Showcase center scale (settings→config)', () => {
	it('keeps a saved decimal', () => {
		expect(configCenterScale(1.25)).toBe(1.25);
		expect(configCenterScale('1.55')).toBe(1.55);
	});

	it('clamps to the 1.1–1.75 range', () => {
		expect(configCenterScale(1.05)).toBe(1.1);
		expect(configCenterScale(2)).toBe(1.75);
	});

	it('uses the 1.4 default when unset or not a number', () => {
		expect(configCenterScale(undefined)).toBe(1.4);
		expect(configCenterScale(null)).toBe(1.4);
		expect(configCenterScale('')).toBe(1.4);
		expect(configCenterScale('big')).toBe(1.4);
	});
});
