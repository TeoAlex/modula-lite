/*
 * Seam: the settings-editor tile chrome a host drives through
 * `GalleryPreviewAdminActionsContext`. A click on a tile selects it and tells
 * the host whether Shift was held, so a host (Pro's Albums editor) can start
 * its Select multiple from a Shift+click; a host's labels draw on every tile.
 * The gallery editor passes no labels and ignores the click details, so its
 * tiles do not change.
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import { Provider } from 'react-redux';
import { createGalleryStore } from '../store';
import { buildPreloadedState } from '../utils/preloadState';
import { SETTINGS_EDITOR_PREVIEW } from '../utils/displayContext';
import { GalleryPreviewAdminActionsContext } from '../context/GalleryPreviewAdminActionsContext';
import GalleryPreviewItemAdminToolbar from './GalleryPreviewItemAdminToolbar';

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

const items = [
	{ id: 5, title: 'Sea', src: 'https://example.test/sea.jpg' },
	{ id: 6, title: 'Hill', src: 'https://example.test/hill.jpg' },
];

/**
 * @return {Object} Store of a grid gallery in the settings-editor preview.
 */
function previewStore() {
	return createGalleryStore(
		buildPreloadedState(
			{
				settings: { general: { type: 'grid' } },
				items,
				metadata: {
					galleryId: 'admin-test',
					displayContext: SETTINGS_EDITOR_PREVIEW,
				},
			},
			null
		)
	);
}

/**
 * @param {{ storeIndex: number, itemData: Object }} props
 */
function HostLabels({ storeIndex, itemData }) {
	return createElement(
		'span',
		{ className: 'host-labels' },
		`${storeIndex}:${itemData.title}`
	);
}

describe('GalleryPreviewItemAdminToolbar', () => {
	let mount;
	let root;

	/**
	 * @param {Object} actions Host admin actions.
	 */
	function renderTiles(actions) {
		act(() => {
			root.render(
				createElement(
					Provider,
					{ store: previewStore() },
					createElement(
						GalleryPreviewAdminActionsContext.Provider,
						{ value: actions },
						items.map((itemData, index) =>
							createElement(GalleryPreviewItemAdminToolbar, {
								key: itemData.id,
								itemData,
								catalogIndex: index,
							})
						)
					)
				)
			);
		});
	}

	/**
	 * @param {number}  index    Tile.
	 * @param {boolean} shiftKey Whether Shift is held.
	 */
	function clickTile(index, shiftKey) {
		const hit = mount.querySelectorAll(
			'.modula-gallery-preview-item-admin__select-hit'
		)[index];
		act(() => {
			hit.dispatchEvent(
				new window.MouseEvent('click', { bubbles: true, shiftKey })
			);
		});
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

	it('selects the clicked tile and says whether Shift was held', () => {
		const selectItem = jest.fn();
		renderTiles({ selectItem, isItemSelected: () => false });

		clickTile(1, false);
		clickTile(0, true);

		expect(selectItem.mock.calls).toEqual([
			[1, { shiftKey: false }],
			[0, { shiftKey: true }],
		]);
	});

	it("draws a host's labels on every tile, selected or not", () => {
		renderTiles({
			selectItem: jest.fn(),
			isItemSelected: (index) => index === 0,
			TileLabels: HostLabels,
		});

		const labels = [...mount.querySelectorAll('.host-labels')];
		expect(labels.map((label) => label.textContent)).toEqual([
			'0:Sea',
			'1:Hill',
		]);
		expect(
			labels.every((label) =>
				label.parentElement.classList.contains(
					'modula-gallery-preview-item-admin'
				)
			)
		).toBe(true);
	});

	it("names the select hit and the trash in a host's words", () => {
		renderTiles({
			selectItem: jest.fn(),
			isItemSelected: () => false,
			removeItem: jest.fn(),
			tileCopy: (itemData) => ({
				select: `Edit ${itemData.title}`,
				removeTitle: 'Remove from album',
				remove: `Remove ${itemData.title} from album`,
			}),
		});

		const hit = mount.querySelector(
			'.modula-gallery-preview-item-admin__select-hit'
		);
		const trash = mount.querySelector(
			'.modula-gallery-preview-item-admin__trash'
		);
		expect(hit.getAttribute('aria-label')).toBe('Edit Sea');
		expect(trash.getAttribute('title')).toBe('Remove from album');
		expect(trash.getAttribute('aria-label')).toBe('Remove Sea from album');
	});

	it("keeps the gallery's words without a host's", () => {
		renderTiles({
			selectItem: jest.fn(),
			isItemSelected: () => false,
			removeItem: jest.fn(),
		});

		expect(
			mount
				.querySelector('.modula-gallery-preview-item-admin__select-hit')
				.getAttribute('aria-label')
		).toBe('Select image to edit');
		expect(
			mount
				.querySelector('.modula-gallery-preview-item-admin__trash')
				.getAttribute('aria-label')
		).toBe('Remove Sea from gallery');
	});

	it('draws no labels for a host without them (the gallery editor)', () => {
		renderTiles({ selectItem: jest.fn(), isItemSelected: () => false });

		expect(
			mount.querySelectorAll('.modula-gallery-preview-item-admin')
		).toHaveLength(2);
		expect(mount.querySelector('.host-labels')).toBeNull();
	});
});
