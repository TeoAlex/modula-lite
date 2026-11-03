/*
 * Seam: a visitor clicking the filter bar. Clicking the filter that is already
 * current keeps it, as the classic gallery does; only All goes back to every
 * image.
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import { Provider } from 'react-redux';
import FilterBar from './FilterBar';
import { createPreviewStore } from '../utils/previewStoreFactory';
import { setFiltering } from '../store/slices/filteringSlice';

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

const items = [
	{ id: 1, src: 'one.jpg', filters: ['Beach'] },
	{ id: 2, src: 'two.jpg', filters: ['Mountains'] },
	{ id: 3, src: 'three.jpg', filters: ['Mountains'] },
];

describe('FilterBar: clicking the current filter', () => {
	let mount;
	let root;
	let store;

	/** @return {string|undefined} The current chip's label, without its count. */
	function currentChip() {
		return mount
			.querySelector('.modula_menu__link.selected')
			?.textContent.replace(/\s*\(\d+\)$/, '')
			.trim();
	}

	/** @return {number} How many images the gallery displays. */
	function displayedCount() {
		const state = store.getState().items;
		return (state.filteredItems ?? state.items).length;
	}

	/** @param {string} filter The chip's `data-filter`. */
	function clickChip(filter) {
		act(() => {
			mount
				.querySelector(`.modula_menu__link[data-filter="${filter}"]`)
				.dispatchEvent(
					new window.MouseEvent('click', {
						bubbles: true,
						cancelable: true,
					})
				);
		});
	}

	beforeEach(() => {
		mount = document.createElement('div');
		document.body.appendChild(mount);
		root = createRoot(mount);
		store = createPreviewStore({
			bootstrap: { items, metadata: { galleryId: 7 } },
			groupedSettings: {
				general: { type: 'grid' },
				filters: {
					filters: ['Beach', 'Mountains'],
					showFilterBar: true,
				},
			},
			previewViewport: 'desktop',
		});
		store.dispatch(
			setFiltering({ enabled: true, type: 'client', activeFilters: [] })
		);
		act(() => {
			root.render(
				createElement(Provider, { store }, createElement(FilterBar))
			);
		});
	});

	afterEach(() => {
		act(() => {
			root.unmount();
		});
		mount.remove();
	});

	it('keeps the filter and its images on a second click', () => {
		clickChip('Mountains');
		expect(currentChip()).toBe('Mountains');
		expect(displayedCount()).toBe(2);

		clickChip('Mountains');
		expect(currentChip()).toBe('Mountains');
		expect(displayedCount()).toBe(2);
	});

	it('goes back to every image from All', () => {
		clickChip('Mountains');

		clickChip('all');
		expect(currentChip()).toBe('All');
		expect(displayedCount()).toBe(3);
	});

	it('moves to another filter', () => {
		clickChip('Mountains');

		clickChip('Beach');
		expect(currentChip()).toBe('Beach');
		expect(displayedCount()).toBe(1);
	});
});
