/**
 * Seam: settings→config gives a Bento gallery its grid tracks per breakpoint
 * (the existing column settings, at least two), gutter and border radius.
 *
 * @jest-environment node
 */

import { settingsToConfig } from './settingsToConfig';

/**
 * @param {Object} [groups] Grouped settings beside `general.type = bento`.
 * @return {Object} Flat config.
 */
function bentoConfig(groups = {}) {
	return settingsToConfig({ general: { type: 'bento' }, ...groups });
}

describe('Bento (settings→config)', () => {
	it('takes desktop, tablet and mobile tracks from the column settings', () => {
		const config = bentoConfig({
			layout: { gridType: '5' },
			responsive: {
				enableResponsive: true,
				tabletColumns: 3,
				mobileColumns: 2,
			},
		});
		expect(config.columns).toBe(5);
		expect(config.tabletColumns).toBe(3);
		expect(config.mobileColumns).toBe(2);
		expect(config.enableResponsive).toBe(1);
	});

	it('never gives fewer than two tracks', () => {
		const config = bentoConfig({
			layout: { gridType: '1' },
			responsive: {
				enableResponsive: true,
				tabletColumns: 1,
				mobileColumns: 1,
			},
		});
		expect(config.columns).toBe(2);
		expect(config.tabletColumns).toBe(2);
		expect(config.mobileColumns).toBe(2);
	});

	it('uses the column setting default when the gallery has none', () => {
		expect(bentoConfig().columns).toBe(3);
		expect(bentoConfig({ layout: { gridType: 'automatic' } }).columns).toBe(
			3
		);
	});

	it('passes the gutter per breakpoint and the border radius', () => {
		const config = bentoConfig({
			layout: { gutter: 12, tabletGutter: 10, mobileGutter: 8 },
			style: { borderRadius: 16 },
		});
		expect(config.desktopGutter).toBe(12);
		expect(config.tabletGutter).toBe(10);
		expect(config.mobileGutter).toBe(8);
		expect(config.borderRadius).toBe(16);
	});

	it('keeps captions inside the image: a square cell has no room below it', () => {
		const config = bentoConfig({
			captions: { contentPlacement: 'below-image' },
		});
		expect(config.contentPlacement).toBe('inside-image');
	});
});
