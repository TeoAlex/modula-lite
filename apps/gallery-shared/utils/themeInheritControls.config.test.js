/**
 * Seam: grouped settings → gallery config exposes themeInheritControls.
 *
 * @jest-environment node
 */

import { deriveGalleryConfig } from './deriveGalleryConfig';
import { THEME_INHERIT_CONTROLS_CREATE_DEFAULT } from './themeInheritControls';

describe('theme-inherited visitor controls — config exposure', () => {
	it('exposes OFF when the grouped key is absent (existing galleries)', () => {
		const config = deriveGalleryConfig({ pagination: {} });
		expect(config.themeInheritControls).toBe(false);
	});

	it('exposes ON when the grouped key is explicitly true', () => {
		const config = deriveGalleryConfig({
			pagination: { themeInheritControls: true },
		});
		expect(config.themeInheritControls).toBe(true);
	});

	it('exposes ON for the create-default stamp value', () => {
		const config = deriveGalleryConfig({
			pagination: {
				themeInheritControls: THEME_INHERIT_CONTROLS_CREATE_DEFAULT,
			},
		});
		expect(config.themeInheritControls).toBe(true);
	});
});
