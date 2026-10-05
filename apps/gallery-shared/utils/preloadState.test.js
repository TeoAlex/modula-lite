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

const filteredCatalog = {
	items: [
		{ id: 1, filters: 'Blue' },
		{ id: 2, filters: 'Red' },
		{ id: 3, filters: 'Blue' },
		{ id: 4, filters: 'Red' },
	],
	settings: { filters: { defaultActiveFilter: ' red ' } },
	filtering: {
		enabled: true,
		type: 'client',
		availableFilters: ['Red', 'Blue'].map((value) => ({
			key: 'category',
			value,
			label: value,
		})),
	},
};

test.each(['page', 'load-more', 'infinite-scroll'])(
	'saved named default filters the initial visitor catalog before client %s pagination',
	(mode) => {
		const state = buildPreloadedState(
			{
				...filteredCatalog,
				settings: {
					...filteredCatalog.settings,
					pagination: {
						enablePagination: true,
						maxImagesCount: 1,
						enableLoadMore: mode === 'load-more',
						enableInfiniteScroll: mode === 'infinite-scroll',
					},
				},
			},
			null
		);
		expect(state.filtering.activeFilters).toEqual([
			{ key: 'category', value: 'Red' },
		]);
		expect(state.items.items.map((item) => item.id)).toEqual([2]);
		expect(state.items.filteredItems.map((item) => item.id)).toEqual([
			2, 4,
		]);
		expect(state.items.originalItems).toHaveLength(4);
		expect(state.pagination.mode).toBe(mode);
		expect(state.pagination.hasMore).toBe(mode !== 'page');
		expect(state.pagination.totalItems).toBe(2);
		expect(state.pagination.totalPages).toBe(2);
	}
);

test.each(['All', '', 'Unavailable'])(
	'default %s safely keeps the full client catalog',
	(defaultActiveFilter) => {
		const state = buildPreloadedState(
			{
				...filteredCatalog,
				settings: { filters: { defaultActiveFilter } },
			},
			null
		);
		expect(state.filtering.activeFilters).toEqual([]);
		expect(state.items.items.map((item) => item.id)).toEqual([1, 2, 3, 4]);
	}
);

test('a default filter does not narrow the settings-editor preview catalog', () => {
	const state = buildPreloadedState(
		{
			...filteredCatalog,
			metadata: { displayContext: SETTINGS_EDITOR_PREVIEW },
			settings: {
				filters: {
					defaultActiveFilter: 'Red',
					filters: ['Red', 'Blue'],
				},
			},
		},
		null
	);
	expect(state.items.items).toHaveLength(4);
	expect(state.filtering.activeFilters).toEqual([]);
});

test('a default filter does not narrow layouts without filter controls', () => {
	const state = buildPreloadedState(
		{
			...filteredCatalog,
			settings: {
				...filteredCatalog.settings,
				general: { type: 'slider' },
			},
		},
		null
	);
	expect(state.items.items).toHaveLength(4);
	expect(state.filtering.enabled).toBe(false);
});
