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
	it('settings-editor preview catalog is the full item list when pagination is on', () => {
		const state = buildPreloadedState(
			{
				items: catalogOf(25),
				settings: paginationOnTen,
				metadata: { displayContext: SETTINGS_EDITOR_PREVIEW },
			},
			null
		);
		expect(state.items.items).toHaveLength(25);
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
		expect(state.items.items).toHaveLength(10);
		expect(state.pagination.enabled).toBe(true);
		expect(state.pagination.totalItems).toBe(25);
	});

	it('passes through full-catalog filter usage counts from bootstrap filtering', () => {
		const state = buildPreloadedState(
			{
				items: catalogOf(12),
				settings: paginationOnTen,
				metadata: { catalogPaged: true },
				filtering: {
					enabled: true,
					type: 'server',
					availableFilters: [
						{
							key: 'category',
							label: 'hello world',
							value: 'hello world',
						},
					],
					usageCounts: { 'hello world': 40 },
					filterableImageCount: 326,
				},
				pagination: {
					enabled: true,
					type: 'server',
					perPage: 12,
					totalItems: 326,
					totalPages: 28,
				},
			},
			null
		);
		expect(state.filtering.usageCounts).toEqual({ 'hello world': 40 });
		expect(state.filtering.filterableImageCount).toBe(326);
		expect(state.filtering.type).toBe('server');
	});
});
