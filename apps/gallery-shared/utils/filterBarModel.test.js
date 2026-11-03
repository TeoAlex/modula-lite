/**
 * Seam: the filters the visitor's bar opens with, shared by the visitor's
 * store (`buildPreloadedState`) and the editors' Filters preview.
 *
 * @package
 */

import {
	FILTER_BAR_PHONE_MQ,
	isFilterBarFilterApplied,
	isFilterBarPhoneViewport,
	resolveFilterBarInitialActiveFilters,
	resolveFilterLayoutPreviewViewport,
	shouldShowFilterSelectPlaceholder,
} from './filterBarModel';

const availableFilters = ['Beach', 'Mountains', 'City'].map((value) => ({
	key: 'category',
	label: value,
	value,
}));

describe('resolveFilterBarInitialActiveFilters', () => {
	it.each([['All'], ['all'], [''], ['  '], [undefined], [null]])(
		'applies no filter for the default %p',
		(defaultActive) => {
			expect(
				resolveFilterBarInitialActiveFilters({
					availableFilters,
					defaultActive,
				})
			).toEqual([]);
		}
	);

	it('applies the listed filter named by the default, matched without case or spaces', () => {
		expect(
			resolveFilterBarInitialActiveFilters({
				availableFilters,
				defaultActive: ' mountains ',
			})
		).toEqual([{ key: 'category', value: 'Mountains' }]);
	});

	it('applies no filter for a default that is not listed', () => {
		expect(
			resolveFilterBarInitialActiveFilters({
				availableFilters,
				defaultActive: 'Mount',
			})
		).toEqual([]);
	});

	it('applies no filter when there are no filters', () => {
		expect(
			resolveFilterBarInitialActiveFilters({
				availableFilters: [],
				defaultActive: 'Beach',
			})
		).toEqual([]);
		expect(
			resolveFilterBarInitialActiveFilters({ defaultActive: 'Beach' })
		).toEqual([]);
	});
});

describe('isFilterBarFilterApplied', () => {
	const activeFilters = [{ key: 'category', value: 'City' }];

	it('matches the key and value, or any value when none is given', () => {
		expect(
			isFilterBarFilterApplied(activeFilters, 'category', 'City')
		).toBe(true);
		expect(isFilterBarFilterApplied(activeFilters, 'category')).toBe(true);
		expect(
			isFilterBarFilterApplied(activeFilters, 'category', 'Beach')
		).toBe(false);
		expect(isFilterBarFilterApplied([], 'category')).toBe(false);
	});
});

describe('shouldShowFilterSelectPlaceholder', () => {
	it('shows the placeholder when All is hidden and no filter is applied', () => {
		expect(
			shouldShowFilterSelectPlaceholder({
				hideAllFilter: true,
				activeFilters: [],
			})
		).toBe(true);
	});

	it('shows no placeholder when All is listed or a filter is applied', () => {
		expect(
			shouldShowFilterSelectPlaceholder({
				hideAllFilter: false,
				activeFilters: [],
			})
		).toBe(false);
		expect(
			shouldShowFilterSelectPlaceholder({
				hideAllFilter: true,
				activeFilters: [{ key: 'category', value: 'City' }],
			})
		).toBe(false);
	});
});

describe('resolveFilterLayoutPreviewViewport', () => {
	it.each(['tablet', 'mobile'])(
		'marks the %s canvas, which stacks side bars',
		(previewViewport) => {
			expect(resolveFilterLayoutPreviewViewport(previewViewport)).toBe(
				previewViewport
			);
		}
	);

	it.each([['desktop'], [undefined], [null], ['phone']])(
		'marks nothing for %p: the desktop canvas keeps the visitor’s markup',
		(previewViewport) => {
			expect(
				resolveFilterLayoutPreviewViewport(previewViewport)
			).toBeUndefined();
		}
	);
});

describe('isFilterBarPhoneViewport', () => {
	it.each(['tablet', 'mobile'])(
		'counts the %s canvas as a phone, as the visitor at 782px and below',
		(previewViewport) => {
			expect(isFilterBarPhoneViewport({}, previewViewport)).toBe(true);
			expect(isFilterBarPhoneViewport({ previewViewport })).toBe(true);
		}
	);

	it('keeps the desktop canvas off the phone modes', () => {
		expect(isFilterBarPhoneViewport({}, 'desktop')).toBe(false);
		expect(isFilterBarPhoneViewport({ previewViewport: 'desktop' })).toBe(
			false
		);
	});

	describe('the visitor, with no forced device', () => {
		afterEach(() => {
			delete global.window;
		});

		it.each([
			[true, true],
			[false, false],
		])(
			'follows the phone media query (matches: %p → %p)',
			(matches, expected) => {
				global.window = { matchMedia: jest.fn(() => ({ matches })) };
				expect(isFilterBarPhoneViewport({})).toBe(expected);
				expect(global.window.matchMedia).toHaveBeenCalledWith(
					FILTER_BAR_PHONE_MQ
				);
			}
		);
	});
});
