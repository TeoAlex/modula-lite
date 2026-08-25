/**
 * Seam: splitCustomGridDisplayChunks — preview catalog pages vs visitor append pages.
 *
 * @package
 */

import { SETTINGS_EDITOR_PREVIEW } from './displayContext';
import { splitCustomGridDisplayChunks } from './customGridDisplayChunks';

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

const previewMeta = { displayContext: SETTINGS_EDITOR_PREVIEW };

describe('splitCustomGridDisplayChunks', () => {
	it('settings-editor preview chunks by per-page without fake divider rows', () => {
		const chunks = splitCustomGridDisplayChunks(catalogOf(25), {
			settings: paginationOnTen,
			metadata: previewMeta,
			config: { type: 'custom-grid' },
		});
		expect(chunks.map((c) => c.length)).toEqual([10, 10, 5]);
	});

	it('settings-editor preview ignores leftover divider rows', () => {
		const withLeftovers = [
			...catalogOf(10),
			{ editorPageBreak: true },
			...catalogOf(10).map((row) => ({ ...row, id: row.id + 10 })),
			{ editorPageBreak: true },
			...catalogOf(5).map((row) => ({ ...row, id: row.id + 20 })),
		];
		const chunks = splitCustomGridDisplayChunks(withLeftovers, {
			settings: paginationOnTen,
			metadata: previewMeta,
			config: { type: 'custom-grid' },
		});
		expect(chunks.map((c) => c.length)).toEqual([10, 10, 5]);
	});

	it('visitor append pagination still chunks by per-page', () => {
		const chunks = splitCustomGridDisplayChunks(catalogOf(25), {
			pagination: { enabled: true, mode: 'load-more', perPage: 10 },
			metadata: {},
		});
		expect(chunks.map((c) => c.length)).toEqual([10, 10, 5]);
	});
});
