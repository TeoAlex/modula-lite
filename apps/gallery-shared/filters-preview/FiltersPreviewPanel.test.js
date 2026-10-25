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
});
