/**
 * Seam: grouped settings → config → item. "Collapsed on desktop" folds the
 * social icons into the share button, except for a hover whose look is the
 * icons (Social strip). PHP rows fold the stored setting into `hideSocials`,
 * so a row saved before the hover changed (the editor preview) still shows
 * the icons. Data only, no animation output.
 */

import { settingsToConfig } from './settingsToConfig';
import { prepareItemData } from './prepareItemData';

const itemFor = (
	hover,
	socialDesktopCollapsed,
	rowHidesSocials,
	builder = { sourcePresetId: 'zoom' }
) => {
	const config = settingsToConfig({
		general: { type: 'grid' },
		motion: { hover },
		hover: { builder },
		social: {
			enableSocial: true,
			enableFacebook: true,
			socialDesktopCollapsed,
		},
	});
	const item = prepareItemData(
		{ id: 7, title: 'T', hideSocials: rowHidesSocials },
		config
	);
	return {
		hideSocials: item.hideSocials,
		socialDesktopCollapsed: item.socialDesktopCollapsed,
	};
};

describe('social icons with "collapsed on desktop"', () => {
	it('keeps the icons inline for Social strip, collapsed on or off', () => {
		expect(itemFor('social-strip-bottom', true, true)).toEqual({
			hideSocials: false,
			socialDesktopCollapsed: false,
		});
		expect(itemFor('social-strip-bottom', false, false)).toEqual({
			hideSocials: false,
			socialDesktopCollapsed: false,
		});
	});

	it('folds them into the share button for the other hovers', () => {
		for (const hover of ['zoom', 'product-card-clean', 'auto', 'custom']) {
			expect(itemFor(hover, true, true)).toEqual({
				hideSocials: false,
				socialDesktopCollapsed: true,
			});
		}
	});

	it('folds them for a gallery without a Motion hover choice or a builder', () => {
		expect(itemFor(undefined, true, true).socialDesktopCollapsed).toBe(
			true
		);
		// Without a stored builder the gallery plays no preset, so not Social strip's look.
		expect(
			itemFor('social-strip-bottom', true, true, null)
				.socialDesktopCollapsed
		).toBe(true);
	});
});
