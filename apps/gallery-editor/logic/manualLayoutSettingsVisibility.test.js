/**
 * Seam: what the editor offers on a manual layout (Custom grid, Freeform),
 * where the author places every tile: no Randomize images, and the type rule
 * the canvas toolbar reads to drop Sort.
 *
 * @jest-environment jsdom
 */

import { isManualLayoutGalleryType } from 'gallery-shared/layoutRules';
import { patchModulaSettingsEditorConfig } from '../config/modulaSettingsEditorConfig';
import { getEnrichedFieldByGroupedPath } from '../data/formSchema';
import { isFieldVisible } from './fieldVisibility';

/**
 * @param {string} type Gallery type id.
 * @return {boolean} Whether Randomize images shows for a gallery of that type.
 */
function showsRandomize(type) {
	const { field } = getEnrichedFieldByGroupedPath('general.shuffle');
	return isFieldVisible(field, { general: { type } });
}

describe('manual layouts', () => {
	beforeAll(() => {
		patchModulaSettingsEditorConfig({ isPro: true });
	});

	afterAll(() => {
		window.modulaSettingsEditor = {};
	});

	it.each(['custom-grid', 'freeform'])('%s is a manual layout', (type) => {
		expect(isManualLayoutGalleryType(type)).toBe(true);
		expect(showsRandomize(type)).toBe(false);
	});

	it.each(['grid', 'creative-gallery', 'justified-grid', 'polaroid'])(
		'%s is not, and keeps Randomize images',
		(type) => {
			expect(isManualLayoutGalleryType(type)).toBe(false);
			expect(showsRandomize(type)).toBe(true);
		}
	);

	it.each([undefined, null, ''])('no type (%s) is not manual', (type) => {
		expect(isManualLayoutGalleryType(type)).toBe(false);
	});
});
