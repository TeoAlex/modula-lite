/**
 * Seam: Video max-height raw setting → safe CSS length (vh / px only).
 *
 * @jest-environment node
 */

import { resolveVideoMaxHeightCss } from './resolveVideoMaxHeightCss';

describe('resolveVideoMaxHeightCss', () => {
	it('defaults missing or empty values to 100vh', () => {
		expect(resolveVideoMaxHeightCss(undefined)).toBe('100vh');
		expect(resolveVideoMaxHeightCss(null)).toBe('100vh');
		expect(resolveVideoMaxHeightCss('')).toBe('100vh');
		expect(resolveVideoMaxHeightCss('   ')).toBe('100vh');
	});

	it('keeps valid vh and px lengths', () => {
		expect(resolveVideoMaxHeightCss('100vh')).toBe('100vh');
		expect(resolveVideoMaxHeightCss('80vh')).toBe('80vh');
		expect(resolveVideoMaxHeightCss('720px')).toBe('720px');
		expect(resolveVideoMaxHeightCss(' 900PX ')).toBe('900px');
	});

	it('treats bare numbers as px', () => {
		expect(resolveVideoMaxHeightCss(800)).toBe('800px');
		expect(resolveVideoMaxHeightCss('640')).toBe('640px');
	});

	it('rejects unsafe or non vh/px units and falls back to 100vh', () => {
		expect(resolveVideoMaxHeightCss('100%')).toBe('100vh');
		expect(resolveVideoMaxHeightCss('10rem')).toBe('100vh');
		expect(resolveVideoMaxHeightCss('expression(alert(1))')).toBe('100vh');
		expect(resolveVideoMaxHeightCss('100vh;color:red')).toBe('100vh');
		expect(resolveVideoMaxHeightCss(`${'9'.repeat(70)}px`)).toBe('100vh');
	});
});
