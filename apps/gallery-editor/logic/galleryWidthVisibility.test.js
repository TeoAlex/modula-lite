/*
 * Seam: Gallery width is a Layout row on every gallery type, Custom grid
 * included (ticket 100), since the runtime applies it on every type.
 *
 * @jest-environment node
 */

import { getEnrichedFieldByGroupedPath } from '../data/formSchema';
import { isFieldVisible } from './fieldVisibility';

const galleryTypes =
	getEnrichedFieldByGroupedPath('general.type')?.field?.schema?.enum ?? [];
const widthField = getEnrichedFieldByGroupedPath('general.width')?.field;

describe('Gallery width row', () => {
	// Pro, so its gallery types are not hidden behind the Lite gate.
	beforeAll(() => {
		global.window = { modulaSettingsEditor: { isPro: true } };
	});

	afterAll(() => {
		delete global.window;
	});

	it('reads Custom grid among the gallery types', () => {
		expect(galleryTypes).toContain('custom-grid');
	});

	it.each(galleryTypes)('shows on a %s gallery', (type) => {
		expect(isFieldVisible(widthField, { general: { type } })).toBe(true);
	});
});
