/**
 * Seam: buildPreloadedState — settings-editor preview catalog vs visitor page slice.
 *
 * @package
 */

import { SETTINGS_EDITOR_PREVIEW } from './displayContext';
import { buildPreloadedState } from './preloadState';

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

describe('buildPreloadedState', () => {
	it('settings-editor preview catalog has no fake divider rows when pagination is on', () => {
		const state = buildPreloadedState(
			{
				items: catalogOf(25),
				settings: paginationOnTen,
				metadata: { displayContext: SETTINGS_EDITOR_PREVIEW },
			},
			null
		);
		const items = state.items.items;
		expect(items).toHaveLength(25);
		expect(items.every((row) => !row.editorPageBreak)).toBe(true);
	});

	it('settings-editor preview drops leftover divider rows from bootstrap items', () => {
		const state = buildPreloadedState(
			{
				items: [
					...catalogOf(10),
					{ editorPageBreak: true },
					...catalogOf(15).map((row) => ({
						...row,
						id: row.id + 10,
					})),
				],
				settings: paginationOnTen,
				metadata: { displayContext: SETTINGS_EDITOR_PREVIEW },
			},
			null
		);
		const items = state.items.items;
		expect(items).toHaveLength(25);
		expect(items.every((row) => !row.editorPageBreak)).toBe(true);
	});

	it('visitor gallery still slices the first page when pagination is on', () => {
		const state = buildPreloadedState(
			{
				items: catalogOf(25),
				settings: paginationOnTen,
				metadata: {},
			},
			null
		);
		const items = state.items.items;
		expect(items).toHaveLength(10);
		expect(items.every((row) => !row.editorPageBreak)).toBe(true);
		expect(state.pagination.enabled).toBe(true);
		expect(state.pagination.totalItems).toBe(25);
	});
});
