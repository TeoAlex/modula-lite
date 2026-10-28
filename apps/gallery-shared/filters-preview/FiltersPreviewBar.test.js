/*
 * Seam: the Filters tab preview's filter bar, as the gallery editor and the
 * Albums editor draw it. The bar is a preview only (maintainer, 2026-10-25,
 * Lite ticket 85): nothing in it can be clicked or focused. It opens as the
 * visitor's bar does (Lite ticket 87): the current chip follows the filters
 * the visitor starts with (`resolveFilterBarInitialActiveFilters`).
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import FiltersPreviewBar from './FiltersPreviewBar';

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

/**
 * @param {Object} [filters] Overrides for `filters.*`.
 * @return {Object} Grouped settings with three filter names.
 */
function settings(filters = {}) {
	return {
		filters: {
			filters: ['Beach', 'Mountains', 'City'],
			showFilterBar: true,
			defaultActiveFilter: 'All',
			hideAllFilter: false,
			...filters,
		},
	};
}

const items = [
	{ id: 1, filters: 'Beach,City' },
	{ id: 2, filters: 'Mountains' },
];

const INTERACTIVE =
	'a, input, button:not([disabled]), select:not([disabled]), [tabindex]';

describe('FiltersPreviewBar', () => {
	let mount;
	let root;

	function renderBar(groupedSettings, previewViewport = 'desktop') {
		act(() => {
			root.render(
				createElement(FiltersPreviewBar, {
					groupedSettings,
					previewViewport,
					items,
				})
			);
		});
	}

	function chipLabels(selector) {
		return Array.from(mount.querySelectorAll(selector)).map((chip) =>
			chip.textContent.replace(/\s*\(\d+\)$/, '').trim()
		);
	}

	beforeEach(() => {
		mount = document.createElement('div');
		document.body.appendChild(mount);
		root = createRoot(mount);
	});

	afterEach(() => {
		act(() => root.unmount());
		mount.remove();
	});

	it('draws every chip with nothing to click or focus', () => {
		renderBar(settings());
		expect(chipLabels('.modula_menu__link')).toEqual([
			'All',
			'Beach',
			'Mountains',
			'City',
		]);
		expect(mount.querySelectorAll(INTERACTIVE)).toHaveLength(0);
	});

	it('shows All as the current chip when All is the default', () => {
		renderBar(settings());
		expect(chipLabels('.modula_menu__item--current')).toEqual(['All']);
		expect(chipLabels('.modula_menu__link.selected')).toEqual(['All']);
	});

	it('shows the Selected-by-default filter as the current chip', () => {
		renderBar(settings({ defaultActiveFilter: 'mountains' }));
		expect(chipLabels('.modula_menu__item--current')).toEqual([
			'Mountains',
		]);
		expect(chipLabels('.modula_menu__link.selected')).toEqual([
			'Mountains',
		]);
	});

	it('shows All as the current chip for a default that is not in the list, as the visitor does', () => {
		renderBar(settings({ defaultActiveFilter: 'Snow' }));
		expect(chipLabels('.modula_menu__item--current')).toEqual(['All']);
	});

	it('shows no current chip with All hidden and an All default, as the visitor does', () => {
		renderBar(settings({ hideAllFilter: true }));
		expect(chipLabels('.modula_menu__link')).toEqual([
			'Beach',
			'Mountains',
			'City',
		]);
		expect(chipLabels('.modula_menu__item--current')).toEqual([]);
		expect(chipLabels('.modula_menu__link.selected')).toEqual([]);
		expect(mount.querySelectorAll('[aria-current]')).toHaveLength(0);
	});

	it('shows no current chip with All hidden and a default that is not in the list', () => {
		renderBar(
			settings({ hideAllFilter: true, defaultActiveFilter: 'Snow' })
		);
		expect(chipLabels('.modula_menu__item--current')).toEqual([]);
	});

	it('shows the Selected-by-default filter as the current chip with All hidden', () => {
		renderBar(
			settings({ hideAllFilter: true, defaultActiveFilter: 'City' })
		);
		expect(chipLabels('.modula_menu__item--current')).toEqual(['City']);
	});

	it('follows a new default without a click', () => {
		renderBar(settings({ defaultActiveFilter: 'Beach' }));
		renderBar(settings({ defaultActiveFilter: 'City' }));
		expect(chipLabels('.modula_menu__item--current')).toEqual(['City']);
	});

	it('shows the dropdown on its opening option, not changeable', () => {
		renderBar(
			settings({ dropdownFilters: true, defaultActiveFilter: 'City' })
		);
		const select = mount.querySelector('select');
		expect(select.disabled).toBe(true);
		expect(select.options[select.selectedIndex].textContent).toMatch(
			/^City/
		);
		expect(mount.querySelectorAll(INTERACTIVE)).toHaveLength(0);
	});

	it('shows the dropdown on All for a default that only starts a filter name', () => {
		renderBar(
			settings({ dropdownFilters: true, defaultActiveFilter: 'Mount' })
		);
		const select = mount.querySelector('select');
		expect(select.options[select.selectedIndex].textContent).toMatch(
			/^All/
		);
	});

	it('shows the dropdown on "Select a filter" with All hidden and an All default, as the visitor does', () => {
		renderBar(settings({ dropdownFilters: true, hideAllFilter: true }));
		const select = mount.querySelector('select');
		expect(select.value).toBe('');
		expect(select.options[select.selectedIndex].textContent).toBe(
			'Select a filter'
		);
		expect(select.options[select.selectedIndex].disabled).toBe(true);
	});

	it('shows Collapse on phones closed, as the visitor opens it, with no toggle to press', () => {
		renderBar(settings({ enableCollapsibleFilters: true }), 'mobile');
		expect(
			mount
				.querySelector('.filters')
				.classList.contains('filters--collapsed')
		).toBe(true);
		expect(mount.querySelector('.filters__collapse-toggle')).not.toBeNull();
		expect(mount.querySelectorAll(INTERACTIVE)).toHaveLength(0);
	});

	// A visitor at 768px gets the "on phones" modes (782px and below), so
	// the tablet canvas shows them too (Lite ticket 106).
	it.each(['tablet', 'mobile'])(
		'shows Dropdown on phones on the %s canvas',
		(previewViewport) => {
			renderBar(
				settings({ enableMobileDropdownFilters: true }),
				previewViewport
			);
			expect(
				mount.querySelector('select.filters__select')
			).not.toBeNull();
		}
	);

	it.each(['tablet', 'mobile'])(
		'shows Collapse on phones on the %s canvas',
		(previewViewport) => {
			renderBar(
				settings({ enableCollapsibleFilters: true }),
				previewViewport
			);
			expect(
				mount.querySelector('.filters__collapse-toggle')
			).not.toBeNull();
		}
	);

	it('keeps the chips on the desktop canvas with the "on phones" modes on', () => {
		renderBar(
			settings({
				enableMobileDropdownFilters: true,
				enableCollapsibleFilters: true,
			})
		);
		expect(mount.querySelector('select')).toBeNull();
		expect(mount.querySelector('.filters__collapse-toggle')).toBeNull();
		expect(chipLabels('.modula_menu__link')).toHaveLength(4);
	});
});
