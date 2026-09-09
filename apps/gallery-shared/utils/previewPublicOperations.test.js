/**
 * Seam: preview store factory + preview catalog commit + layout policy.
 *
 * @package
 */

import { SETTINGS_EDITOR_PREVIEW } from './displayContext';
import { commitPreviewCatalog } from './commitPreviewCatalog';
import { getLayoutPolicy } from './getLayoutPolicy';
import { createPreviewStore, updatePreviewStore } from './previewStoreFactory';
import {
	POLAROID_DEFAULT_SHADOW_COLOR,
	POLAROID_DEFAULT_SHADOW_SIZE,
} from './polaroidFrameShadow';

/**
 * @param {number} n Item count.
 * @return {Object[]} Catalog of n gallery items.
 */
function catalogOf(n) {
	return Array.from({ length: n }, (_, i) => ({ id: i + 1 }));
}

const paginationOnTen = {
	general: { type: 'grid', height: [800, 800, 800] },
	pagination: { enablePagination: true, maxImagesCount: 10 },
};

describe('createPreviewStore', () => {
	it('sets display context and clones bootstrap item refs', () => {
		const imgAttributes = { alt: 'before' };
		const bootstrap = {
			items: [{ id: 1, imgAttributes }],
			metadata: { galleryId: 'modula-9' },
		};
		const store = createPreviewStore({
			bootstrap,
			groupedSettings: paginationOnTen,
			previewViewport: 'desktop',
			galleryTitle: 'Studio',
		});
		const state = store.getState();
		expect(state.gallery.metadata.displayContext).toBe(
			SETTINGS_EDITOR_PREVIEW
		);
		expect(state.gallery.metadata.galleryTitle).toBe('Studio');
		expect(state.gallery.config.previewViewport).toBe('desktop');
		expect(state.items.items).toHaveLength(1);
		imgAttributes.alt = 'after';
		expect(state.items.items[0].imgAttributes.alt).toBe('before');
	});
});

describe('updatePreviewStore', () => {
	it('updates settings and viewport without replacing the preview catalog', () => {
		const store = createPreviewStore({
			bootstrap: { items: catalogOf(3) },
			groupedSettings: paginationOnTen,
			previewViewport: 'desktop',
		});
		const beforeItems = store.getState().items.items;
		updatePreviewStore(store, {
			groupedSettings: {
				...paginationOnTen,
				general: { ...paginationOnTen.general, type: 'uniform-grid' },
			},
			previewViewport: 'mobile',
		});
		const state = store.getState();
		expect(state.items.items).toBe(beforeItems);
		expect(state.gallery.config.previewViewport).toBe('mobile');
		expect(state.gallery.config.type).toBe('uniform-grid');
	});

	it('does not keep a stale gallery config type after grouped settings change', () => {
		const store = createPreviewStore({
			bootstrap: { items: catalogOf(2) },
			groupedSettings: {
				...paginationOnTen,
				general: { ...paginationOnTen.general, type: 'story' },
			},
			previewViewport: 'desktop',
		});
		expect(store.getState().gallery.config.type).toBe('story');
		updatePreviewStore(store, {
			groupedSettings: paginationOnTen,
			previewViewport: 'desktop',
		});
		expect(store.getState().gallery.config.type).toBe('grid');
	});
});

describe('commitPreviewCatalog', () => {
	it('writes the catalog and pagination totals', () => {
		const store = createPreviewStore({
			bootstrap: { items: catalogOf(2) },
			groupedSettings: paginationOnTen,
			previewViewport: 'desktop',
		});
		commitPreviewCatalog(store, catalogOf(25));
		const state = store.getState();
		expect(state.items.items).toHaveLength(25);
		expect(state.items.originalItems).toHaveLength(25);
		expect(state.pagination.totalItems).toBe(25);
		expect(state.pagination.perPage).toBe(10);
		expect(state.pagination.totalPages).toBe(3);
	});
});

describe('getLayoutPolicy', () => {
	it('returns capabilities, derived values, and clampWidth bound to type', () => {
		const story = getLayoutPolicy({ general: { type: 'story' } });
		expect(story.capabilities.lightbox).toBe(false);
		expect(story.capabilities.captionsBelow).toBe(false);
		expect(story.capabilities.compactCaptionPopover).toBe(false);
		expect(story.derived.tileAspectCss).toBe('9 / 16');

		const grid = getLayoutPolicy({ general: { type: 'grid' } });
		expect(grid.capabilities.lightbox).toBe(true);
		expect(grid.clampWidth('130%')).toBe('100%');
		expect(grid.derived.polaroidShadowSize).toBe(
			POLAROID_DEFAULT_SHADOW_SIZE
		);
		expect(grid.derived.polaroidShadowColor).toBe(
			POLAROID_DEFAULT_SHADOW_COLOR
		);

		const fit = getLayoutPolicy({
			general: { type: 'fit-grid' },
			layout: { fitGridImageAlign: 'top' },
		});
		expect(fit.capabilities.imageFocus).toBe(false);
		expect(fit.derived.fitGridAlign).toBe('top');
	});
});
