/*
 * Seam: the Filters tab's canvas, as the gallery editor and the Albums editor
 * draw it. The preview never shows or filters the real items; only the
 * visitor filters (maintainer, 2026-10-25, album ticket 28). The static bar
 * sits over a grey block that names the content, and its chips count the
 * items.
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import FiltersPreviewPanel from './FiltersPreviewPanel';

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

/**
 * @param {Object} [filters] Overrides for `filters.*`.
 * @return {Object} Grouped settings with two filter names.
 */
function settings(filters = {}) {
	return {
		filters: {
			filters: ['Beach', 'City'],
			showFilterBar: true,
			defaultActiveFilter: 'Beach',
			hideAllFilter: false,
			...filters,
		},
	};
}

const items = [
	{ id: 1, title: 'Sea', filters: 'Beach' },
	{ id: 2, title: 'Town', filters: 'City' },
	{ id: 3, title: 'Both', filters: 'Beach,City' },
];

describe('FiltersPreviewPanel', () => {
	let mount;
	let root;

	function renderPanel(groupedSettings, props = {}) {
		act(() => {
			root.render(
				createElement(FiltersPreviewPanel, {
					rootId: 7,
					groupedSettings,
					previewViewport: 'desktop',
					items,
					contentLabel: 'Album',
					...props,
				})
			);
		});
	}

	function block() {
		return mount.querySelector(
			'.modula-gallery-takeover__filters-preview-gallery-stub'
		);
	}

	function chipStyle(label) {
		const chip = Array.from(
			mount.querySelectorAll('.modula_menu__link')
		).find((link) => link.textContent.trim() === label);
		expect(chip).toBeDefined();
		return window.getComputedStyle(chip);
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

	it('draws the bar over a grey block named by the editor, inside the visitor root', () => {
		renderPanel(settings());
		const shell = mount.querySelector('#modula-7');
		expect(shell).not.toBeNull();
		expect(shell.querySelector('.filters')).not.toBeNull();
		expect(block().textContent).toBe('Album');
		expect(block().getAttribute('aria-hidden')).toBe('true');
	});

	it('shows none of the items, whatever the current chip', () => {
		renderPanel(settings());
		expect(mount.textContent).not.toMatch(/Sea|Town|Both/);
		expect(block().children).toHaveLength(1);
	});

	it('counts every item on the chips', () => {
		renderPanel(settings({ showFilterCount: true }));
		const chips = Array.from(
			mount.querySelectorAll('.modula_menu__link')
		).map((chip) => chip.textContent.replace(/\s+/g, ' ').trim());
		expect(chips).toEqual(['All (3)', 'Beach (2)', 'City (2)']);
	});

	it('draws the chips in the set Color, and the current one in Color on hover, as the visitor does', () => {
		renderPanel(
			settings({
				showFilterCount: false,
				filterLinkColor: '#0a141e',
				filterLinkHoverColor: '#1e140a',
			})
		);
		expect(chipStyle('City').color).toBe('rgb(10, 20, 30)');
		expect(chipStyle('Beach').color).toBe('rgb(30, 20, 10)');
		// jsdom keeps a border colour as written; it resolves `color` only.
		expect(chipStyle('Beach').borderBottomColor).toBe('#1e140a');
	});

	it('draws the current chip in Color when Color on hover is unset', () => {
		renderPanel(
			settings({ showFilterCount: false, filterLinkColor: '#0a141e' })
		);
		expect(chipStyle('Beach').color).toBe('rgb(10, 20, 30)');
	});

	it('leaves the chips in the default ink with no colour set', () => {
		renderPanel(settings({ showFilterCount: false }));
		expect(mount.querySelector('style')).toBeNull();
		expect(chipStyle('City').color).toBe('');
	});

	// The tablet and phone stack side bars by it, as the canvas (Lite ticket 101).
	it.each([
		['desktop', undefined],
		['tablet', 'tablet'],
		['mobile', 'mobile'],
	])(
		'on the %s device, marks the filter layout %p',
		(previewViewport, mark) => {
			renderPanel(settings({ filterPositioning: 'left_right' }), {
				previewViewport,
			});
			const layout = mount.querySelector('.modula-gallery-filter-layout');
			expect(layout.className).toContain(
				'modula-gallery-filter-layout--left-right'
			);
			expect(layout.dataset.previewViewport).toBe(mark);
		}
	);

	it('names the bar for the editor', () => {
		renderPanel(settings(), { barAriaLabel: 'Album filters' });
		expect(
			mount.querySelector('[aria-label="Album filters"]')
		).not.toBeNull();
	});

	it('shows the hint and the block, without the bar, while the bar is hidden', () => {
		renderPanel(settings({ showFilterBar: false }));
		expect(
			mount.querySelector(
				'.modula-gallery-takeover__filters-preview-hint'
			)
		).not.toBeNull();
		expect(mount.querySelector('.filters')).toBeNull();
		expect(block().textContent).toBe('Album');
	});

	// Collapse on phones shows on the tablet and phone canvas (Lite ticket 106).
	it('with Collapse on phones on the desktop device, hints to switch to Phone or Tablet', () => {
		renderPanel(settings({ enableCollapsibleFilters: true }));
		expect(
			mount.querySelector(
				'.modula-gallery-takeover__filters-preview-hint'
			).textContent
		).toContain('Switch the canvas to Phone or Tablet');
	});

	it.each(['tablet', 'mobile'])(
		'with Collapse on phones on the %s device, shows the toggle and no hint',
		(previewViewport) => {
			renderPanel(settings({ enableCollapsibleFilters: true }), {
				previewViewport,
			});
			expect(
				mount.querySelector(
					'.modula-gallery-takeover__filters-preview-hint'
				)
			).toBeNull();
			expect(
				mount.querySelector('.filters__collapse-toggle')
			).not.toBeNull();
		}
	);
});
