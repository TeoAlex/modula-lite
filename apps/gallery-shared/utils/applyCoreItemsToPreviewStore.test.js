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
	it('writes the full catalog when pagination is on in settings-editor preview', () => {
		const store = createGalleryStore();
		store.dispatch(
			setGallery({
				settings: paginationOnTen,
				config: { type: 'grid' },
				metadata: { displayContext: SETTINGS_EDITOR_PREVIEW },
			})
		);
		applyCoreItemsToPreviewStore(store, catalogOf(25));
		expect(store.getState().items.items).toHaveLength(25);
	});
});
