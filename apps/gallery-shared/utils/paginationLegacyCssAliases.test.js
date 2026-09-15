/**
 * Seam: dual-class aliases for pre-3.0 pagination CSS selectors.
 *
 * @jest-environment node
 */

import {
	buildPaginationEdgeButtonClassName,
	buildPaginationNavClassName,
	buildPaginationPageButtonClassName,
} from './paginationLegacyCssAliases';

describe('pagination legacy CSS aliases', () => {
	it('keeps modula-pagination and adds classic modula-navigation on the nav', () => {
		expect(buildPaginationNavClassName({})).toBe(
			'modula-pagination modula-navigation'
		);
	});

	it('appends position and load-more modifiers without dropping legacy nav classes', () => {
		expect(
			buildPaginationNavClassName({
				position: 'right',
				loadMore: true,
			})
		).toBe(
			'modula-pagination modula-pagination--load-more modula-pagination--right modula-navigation'
		);
	});

	it('aliases page buttons with page-numbers and current alongside active', () => {
		expect(buildPaginationPageButtonClassName(false)).toBe('page-numbers');
		expect(buildPaginationPageButtonClassName(true)).toBe(
			'page-numbers active current'
		);
	});

	it('aliases prev/next edges with classic page-numbers hooks', () => {
		expect(buildPaginationEdgeButtonClassName('prev')).toBe(
			'prev page-numbers'
		);
		expect(buildPaginationEdgeButtonClassName('next')).toBe(
			'next page-numbers'
		);
	});
});
