/*
 * Seam: the gallery as the settings editor's canvas draws it, on every tab but
 * Filters (Lite ticket 96). With the filters on, the canvas draws the Filters
 * tab's static bar (`CanvasFiltersPreviewBar`, tickets 85 and 87) where the
 * visitor's bar goes, around every tile: nothing in it can be clicked or
 * focused, and nothing filters. The editor opts in through
 * `GalleryPreviewFilterBarContext`; without it the canvas draws no bar.
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import { Provider, useSelector } from 'react-redux';
import Gallery from './Gallery';
import { GalleryPreviewEagerLayoutsContext } from '../context/GalleryPreviewEagerLayoutsContext';
import { GalleryPreviewFilterBarContext } from '../context/GalleryPreviewFilterBarContext';
import CanvasFiltersPreviewBar from '../filters-preview/CanvasFiltersPreviewBar';
import { FILTERS_PREVIEW_BAR_CLASS } from '../filters-preview/FiltersPreviewBar';
import {
	createPreviewStore,
	updatePreviewStore,
} from '../utils/previewStoreFactory';

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

const items = [
	{ id: 1, src: 'one.jpg', filters: 'Beach,City' },
	{ id: 2, src: 'two.jpg', filters: 'Mountains' },
	{ id: 3, src: 'three.jpg', filters: '' },
];

const INTERACTIVE =
	'a, input, button:not([disabled]), select:not([disabled]), [tabindex]';

/**
 * @param {Object} [filters] Overrides for `filters.*`.
 * @return {Object} Grouped settings of a grid gallery with three filters.
 */
function settings(filters = {}) {
	return {
		general: { type: 'grid' },
		filters: {
			filters: ['Beach', 'Mountains', 'City'],
			showFilterBar: true,
			defaultActiveFilter: 'Mountains',
			filterPositioning: 'top',
			...filters,
		},
	};
}

/** Stands in for the layout: one tile per item the gallery displays. */
function StubLayout() {
	const displayed = useSelector(
		(state) => state.items.filteredItems ?? state.items.items
	);
	return createElement(
		'div',
		{ className: 'stub-layout' },
		displayed.map((item) =>
			createElement('span', { key: item.id, className: 'stub-tile' })
		)
	);
}

const LAYOUTS = { grid: StubLayout, slider: StubLayout };

describe('Gallery in the settings-editor canvas: the static filter bar', () => {
	let mount;
	let root;
	let store;

	function renderGallery({
		groupedSettings = settings(),
		previewViewport = 'desktop',
		filterBar = CanvasFiltersPreviewBar,
	} = {}) {
		store = createPreviewStore({
			bootstrap: { items, metadata: { galleryId: 7 } },
			groupedSettings,
			previewViewport,
		});
		const gallery = createElement(
			Provider,
			{ store },
			createElement(
				GalleryPreviewEagerLayoutsContext.Provider,
				{ value: LAYOUTS },
				createElement(Gallery)
			)
		);
		const tree =
			filterBar === null
				? gallery
				: createElement(
						GalleryPreviewFilterBarContext.Provider,
						{ value: filterBar },
						gallery
					);
		act(() => {
			root.render(tree);
		});
	}

	/** @return {string[]} What the filter layout holds, in order. */
	function layoutOrder() {
		const shell = mount.querySelector('.modula-gallery-filter-layout');
		return Array.from(shell.children).map((child) =>
			child.classList.contains('filters') ? 'bar' : 'tiles'
		);
	}

	/** @return {string|undefined} The current chip's label, without its count. */
	function currentChip() {
		return mount
			.querySelector('.modula_menu__link.selected')
			?.textContent.replace(/\s*\(\d+\)$/, '')
			.trim();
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

	test('filters on: the bar sits above every tile, unfiltered', () => {
		renderGallery();

		expect(layoutOrder()).toEqual(['bar', 'tiles']);
		expect(mount.querySelectorAll('.stub-tile')).toHaveLength(3);
		expect(
			mount.querySelector('.modula-gallery-filter-layout').className
		).toContain('modula-gallery-filter-layout--top');
	});

	test('the bar follows the position setting', () => {
		renderGallery({
			groupedSettings: settings({ filterPositioning: 'bottom' }),
		});
		expect(layoutOrder()).toEqual(['tiles', 'bar']);

		act(() => {
			updatePreviewStore(store, {
				groupedSettings: settings({ filterPositioning: 'top_bottom' }),
				previewViewport: 'desktop',
			});
		});
		expect(layoutOrder()).toEqual(['bar', 'tiles', 'bar']);
	});

	test('nothing in the bar can be clicked or focused, and nothing filters', () => {
		renderGallery();

		const bar = mount.querySelector('.filters');
		// The class the canvas keeps the tile selection on, and styles static by.
		expect(bar.classList.contains(FILTERS_PREVIEW_BAR_CLASS)).toBe(true);
		expect(bar.querySelectorAll(INTERACTIVE)).toHaveLength(0);
		expect(bar.querySelectorAll('.modula_menu__link')).toHaveLength(4);
		expect(
			Array.from(bar.querySelectorAll('.modula_menu__link')).every(
				(chip) => chip.tagName === 'SPAN'
			)
		).toBe(true);

		act(() => {
			bar.querySelector('[data-filter="Beach"]').click();
		});
		expect(store.getState().filtering.activeFilters).toEqual([]);
		expect(mount.querySelectorAll('.stub-tile')).toHaveLength(3);
	});

	test('the chips open as the visitor opens and count every item', () => {
		renderGallery();

		expect(currentChip()).toBe('Mountains');
		expect(
			mount.querySelector('[data-filter="all"]').textContent
		).toContain('(3)');
		expect(
			mount.querySelector('[data-filter="Beach"]').textContent
		).toContain('(1)');
	});

	test('the bar follows the settings live', () => {
		renderGallery();

		act(() => {
			updatePreviewStore(store, {
				groupedSettings: settings({
					defaultActiveFilter: 'All',
					filters: ['Beach', 'City'],
				}),
				previewViewport: 'desktop',
			});
		});

		expect(currentChip()).toBe('All');
		expect(mount.querySelector('[data-filter="Mountains"]')).toBeNull();
	});

	test('the bar carries the alignment and colours the canvas draws it in', () => {
		renderGallery({
			groupedSettings: settings({
				filterTextAlignment: 'center',
				filterLinkColor: '#ff0000',
			}),
		});

		const { style } = mount.querySelector('.filters');
		expect(style.getPropertyValue('--modula-canvas-filters-align')).toBe(
			'center'
		);
		expect(style.getPropertyValue('--modula-canvas-filters-link')).toBe(
			'#ff0000'
		);
	});

	// The tablet and phone canvas stack side bars by it (Lite ticket 101).
	test.each([
		['desktop', undefined],
		['tablet', 'tablet'],
		['mobile', 'mobile'],
	])(
		'the filter layout on the %s canvas is marked %p',
		(previewViewport, mark) => {
			renderGallery({
				groupedSettings: settings({ filterPositioning: 'left_right' }),
				previewViewport,
			});

			expect(
				mount.querySelector('.modula-gallery-filter-layout').dataset
					.previewViewport
			).toBe(mark);
		}
	);

	test('the filter layout follows the device the canvas switches to', () => {
		renderGallery({
			groupedSettings: settings({ filterPositioning: 'left' }),
		});

		act(() => {
			updatePreviewStore(store, {
				groupedSettings: settings({ filterPositioning: 'left' }),
				previewViewport: 'mobile',
			});
		});
		expect(
			mount.querySelector('.modula-gallery-filter-layout').dataset
				.previewViewport
		).toBe('mobile');
	});

	test('Collapse on phones: closed on the phone preview', () => {
		renderGallery({
			groupedSettings: settings({ enableCollapsibleFilters: true }),
			previewViewport: 'mobile',
		});

		const bar = mount.querySelector('.filters');
		const toggle = bar.querySelector('.filters__collapse-toggle');
		expect(bar.className).toContain('filters--collapsed');
		expect(toggle.disabled).toBe(true);
	});

	// The tablet canvas is a phone for the bar, as a visitor at 768px is; its
	// side bars still stack by the layout mark (Lite tickets 101, 106).
	test.each([
		['Dropdown on phones', { enableMobileDropdownFilters: true }, 'select'],
		[
			'Collapse on phones',
			{ enableCollapsibleFilters: true },
			'.filters__collapse-toggle',
		],
	])(
		'%s: shown on the tablet canvas, with side bars stacked',
		(mode, filters, selector) => {
			renderGallery({
				groupedSettings: settings({
					...filters,
					filterPositioning: 'left_right',
				}),
				previewViewport: 'tablet',
			});

			const layout = mount.querySelector('.modula-gallery-filter-layout');
			expect(layout.dataset.previewViewport).toBe('tablet');
			const bars = layout.querySelectorAll(':scope > .filters');
			expect(bars).toHaveLength(2);
			bars.forEach((bar) => {
				expect(bar.querySelector(selector)).not.toBeNull();
			});
		}
	);

	test('filters off: no bar', () => {
		renderGallery({
			groupedSettings: settings({ showFilterBar: false }),
		});

		expect(mount.querySelector('.filters')).toBeNull();
		expect(mount.querySelectorAll('.stub-tile')).toHaveLength(3);
	});

	test('a layout without filters draws no bar', () => {
		renderGallery({
			groupedSettings: { ...settings(), general: { type: 'slider' } },
		});

		expect(mount.querySelector('.filters')).toBeNull();
	});

	test('an editor that provides no static bar draws none', () => {
		renderGallery({ filterBar: null });

		expect(mount.querySelector('.filters')).toBeNull();
		expect(mount.querySelectorAll('.stub-tile')).toHaveLength(3);
	});
});
