/*
 * Seam: choosing a Template layout seeds its content blocks into the preview
 * store at once and sends nothing; the editor save stores them
 * (explicit-save ticket 04).
 *
 * @jest-environment node
 */

jest.mock('gallery-shared/preview', () => ({
	...jest.requireActual('gallery-shared/utils/galleryItemIdentity'),
	...jest.requireActual('gallery-shared/utils/embeddedGalleryItemKinds'),
	...jest.requireActual('gallery-shared/utils/previewStoreFactory'),
	...jest.requireActual('gallery-shared/utils/commitPreviewCatalog'),
	...jest.requireActual(
		'gallery-shared/layouts/template/templateDefinitions'
	),
}));
// The full entry also loads every component; nothing here needs them.
jest.mock('editor-shell', () => ({}));
// Any request fails the test: nothing here may write.
jest.mock('@wordpress/api-fetch', () =>
	jest.fn(() => {
		throw new Error('unexpected request');
	})
);

import { createPreviewStore } from 'gallery-shared/utils/previewStoreFactory';
import {
	seedTemplateContentBlocksForLayout,
	templateLayoutNeedsReconcile,
} from './applyTemplateLayoutSideEffects';

describe('template layout seed', () => {
	it('adds the layout content blocks to the store and reports the change', () => {
		const store = createPreviewStore({
			bootstrap: { items: [{ id: 1 }, { id: 2 }], metadata: {} },
			groupedSettings: { general: { type: 'template' } },
			previewViewport: 'desktop',
		});
		const items = () => store.getState().items.items;
		expect(templateLayoutNeedsReconcile(items(), 'editorial-hero')).toBe(
			true
		);

		expect(
			seedTemplateContentBlocksForLayout(store, 'editorial-hero')
		).toBe(true);

		expect(templateLayoutNeedsReconcile(items(), 'editorial-hero')).toBe(
			false
		);
		expect(items().filter((row) => row.id === 1)).toHaveLength(1);
		expect(
			seedTemplateContentBlocksForLayout(store, 'editorial-hero')
		).toBe(false);
	});
});
