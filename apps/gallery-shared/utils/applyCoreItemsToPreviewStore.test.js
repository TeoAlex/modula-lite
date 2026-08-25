/**
 * Seam: applyCoreItemsToPreviewStore — preview catalog is gallery items only.
 *
 * @package
 */

import { createGalleryStore } from '../store';
import { setGallery } from '../store/slices/gallerySlice';
import { SETTINGS_EDITOR_PREVIEW } from './displayContext';
import { applyCoreItemsToPreviewStore } from './applyCoreItemsToPreviewStore';

/**
 * @param {number} n Item count.
 * @return {Object[]} Catalog of n gallery items.
 */
function catalogOf(n) {
	return Array.from({ length: n }, (_, i) => ({ id: i + 1 }));
}

const paginationOnTen = {
	pagination: { enablePagination: true, maxImagesCount: 10 },
};

describe('applyCoreItemsToPreviewStore', () => {
	it('settings-editor preview catalog has no fake divider rows when pagination is on', () => {
		const store = createGalleryStore();
		store.dispatch(
			setGallery({
				settings: paginationOnTen,
				config: { type: 'grid' },
				metadata: { displayContext: SETTINGS_EDITOR_PREVIEW },
			})
		);
		applyCoreItemsToPreviewStore(store, catalogOf(25));
		const items = store.getState().items.items;
		expect(items).toHaveLength(25);
		expect(items.every((row) => !row.editorPageBreak)).toBe(true);
	});

	it('drops leftover divider rows from the written catalog', () => {
		const store = createGalleryStore();
		store.dispatch(
			setGallery({
				settings: paginationOnTen,
				config: { type: 'grid' },
				metadata: { displayContext: SETTINGS_EDITOR_PREVIEW },
			})
		);
		applyCoreItemsToPreviewStore(store, [
			...catalogOf(10),
			{ editorPageBreak: true },
			...catalogOf(15).map((row) => ({ ...row, id: row.id + 10 })),
		]);
		const items = store.getState().items.items;
		expect(items).toHaveLength(25);
		expect(items.every((row) => !row.editorPageBreak)).toBe(true);
	});
});
