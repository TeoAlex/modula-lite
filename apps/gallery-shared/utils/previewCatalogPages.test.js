/**
 * Seam: previewCatalogPages — page groups for the settings-editor preview catalog.
 *
 * @package
 */

import { SETTINGS_EDITOR_PREVIEW } from './displayContext';
import { previewCatalogPages } from './previewCatalogPages';

/**
 * @param {number} n
 * @return {Object[]} Catalog of n gallery items.
 */
function catalogOf(n) {
	return Array.from({ length: n }, (_, i) => ({ id: i + 1 }));
}

const paginationOnTen = {
	pagination: { enablePagination: true, maxImagesCount: 10 },
};

const paginationOff = {
	pagination: { enablePagination: false, maxImagesCount: 10 },
};

const previewMeta = { displayContext: SETTINGS_EDITOR_PREVIEW };

describe('previewCatalogPages', () => {
	it('visitor gallery is one chunk even when pagination is on', () => {
		const chunks = previewCatalogPages(catalogOf(25), {
			settings: paginationOnTen,
			metadata: {},
			layoutType: 'grid',
		});
		expect(chunks).toHaveLength(1);
		expect(chunks[0]).toHaveLength(25);
	});

	it('settings-editor preview with pagination off is one chunk', () => {
		const chunks = previewCatalogPages(catalogOf(25), {
			settings: paginationOff,
			metadata: previewMeta,
			layoutType: 'grid',
		});
		expect(chunks).toHaveLength(1);
		expect(chunks[0]).toHaveLength(25);
	});

	it('settings-editor preview with pagination on splits 25 items at 10 per page', () => {
		const chunks = previewCatalogPages(catalogOf(25), {
			settings: paginationOnTen,
			metadata: previewMeta,
			layoutType: 'grid',
		});
		expect(chunks.map((c) => c.length)).toEqual([10, 10, 5]);
		expect(chunks[0][0].id).toBe(1);
		expect(chunks[2][4].id).toBe(25);
	});

	it.each(['slider', 'story', 'bnb', 'parallax-masonry', 'template'])(
		'settings-editor preview %s layout is one chunk',
		(layoutType) => {
			const chunks = previewCatalogPages(catalogOf(25), {
				settings: paginationOnTen,
				metadata: previewMeta,
				layoutType,
			});
			expect(chunks).toHaveLength(1);
			expect(chunks[0]).toHaveLength(25);
		}
	);

	it('uses mobile per-page when preview viewport is mobile', () => {
		const chunks = previewCatalogPages(catalogOf(25), {
			settings: {
				pagination: {
					enablePagination: true,
					maxImagesCount: 10,
					maxImagesCountMobile: 6,
				},
			},
			metadata: previewMeta,
			layoutType: 'grid',
			previewViewport: 'mobile',
		});
		expect(chunks.map((c) => c.length)).toEqual([6, 6, 6, 6, 1]);
	});
});
