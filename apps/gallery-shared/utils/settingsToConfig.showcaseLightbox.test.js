/**
 * Seam: settings→config — Showcase uses shared lightbox mode.
 *
 * @jest-environment node
 */

import {
	mapShowcaseClickBehaviorToLightbox,
	settingsToConfig,
} from './settingsToConfig';

describe('Showcase shared lightbox (settings→config)', () => {
	/**
	 * @param {Object} [overrides]
	 * @return {Object}
	 */
	function showcaseSettings(overrides = {}) {
		const {
			lightbox: lightboxOver = {},
			showcase: showcaseOver = {},
			...rest
		} = overrides;
		return {
			general: { type: 'showcase' },
			lightbox: { lightbox: 'fancybox', ...lightboxOver },
			showcase: { clickBehavior: 'item-link', ...showcaseOver },
			...rest,
		};
	}

	it('maps legacy clickBehavior values to shared lightbox modes', () => {
		expect(mapShowcaseClickBehaviorToLightbox('lightbox')).toBe('fancybox');
		expect(mapShowcaseClickBehaviorToLightbox('none')).toBe('no-link');
		expect(mapShowcaseClickBehaviorToLightbox('item-link')).toBe(
			'external-url'
		);
		expect(mapShowcaseClickBehaviorToLightbox('')).toBeNull();
		expect(mapShowcaseClickBehaviorToLightbox(undefined)).toBeNull();
	});

	it('uses shared Fancybox even when legacy clickBehavior is item-link', () => {
		const config = settingsToConfig(
			showcaseSettings({
				lightbox: { lightbox: 'fancybox' },
				showcase: { clickBehavior: 'item-link' },
			})
		);
		expect(config.lightbox).toBe('fancybox');
	});

	it('uses shared no-link for Showcase', () => {
		const config = settingsToConfig(
			showcaseSettings({
				lightbox: { lightbox: 'no-link' },
				showcase: { clickBehavior: 'lightbox' },
			})
		);
		expect(config.lightbox).toBe('no-link');
	});

	it('coerces legacy direct to fancybox for Showcase', () => {
		expect(
			settingsToConfig(
				showcaseSettings({ lightbox: { lightbox: 'direct' } })
			).lightbox
		).toBe('fancybox');
	});

	it('uses shared external-url / attachment-page for Showcase', () => {
		expect(
			settingsToConfig(
				showcaseSettings({ lightbox: { lightbox: 'external-url' } })
			).lightbox
		).toBe('external-url');
		expect(
			settingsToConfig(
				showcaseSettings({
					lightbox: { lightbox: 'attachment-page' },
				})
			).lightbox
		).toBe('attachment-page');
	});

	it('falls back to mapped clickBehavior when shared lightbox mode is missing', () => {
		expect(
			settingsToConfig(
				showcaseSettings({
					lightbox: { lightbox: '' },
					showcase: { clickBehavior: 'lightbox' },
				})
			).lightbox
		).toBe('fancybox');
		expect(
			settingsToConfig(
				showcaseSettings({
					lightbox: { lightbox: '' },
					showcase: { clickBehavior: 'none' },
				})
			).lightbox
		).toBe('no-link');
		expect(
			settingsToConfig(
				showcaseSettings({
					lightbox: { lightbox: '' },
					showcase: { clickBehavior: 'item-link' },
				})
			).lightbox
		).toBe('external-url');
		expect(
			settingsToConfig(
				showcaseSettings({
					lightbox: { lightbox: '' },
					showcase: { clickBehavior: '' },
				})
			).lightbox
		).toBe('external-url');
	});

	it('does not clear lightbox when type is Showcase vs a grid type', () => {
		const fancy = { lightbox: { lightbox: 'fancybox' } };
		expect(
			settingsToConfig({
				general: { type: 'showcase' },
				...fancy,
			}).lightbox
		).toBe('fancybox');
		expect(
			settingsToConfig({
				general: { type: 'creative-gallery' },
				...fancy,
			}).lightbox
		).toBe('fancybox');
	});
});
