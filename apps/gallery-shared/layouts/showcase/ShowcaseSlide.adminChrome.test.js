/*
 * Seam: the settings-editor tile chrome on a Showcase slide. The slide's hit
 * target (the visitor's link or `modula-showcase__hit`) covers the image; on
 * the canvas the admin mount comes after it, as on grid tiles, so the
 * selected tile's toolbar takes clicks (editor-qa ticket 21). A click on the
 * select hit selects the tile and still moves the strip there. The visitor's
 * slide draws no chrome.
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import { Provider } from 'react-redux';
import { createGalleryStore } from '../../store';
import { buildPreloadedState } from '../../utils/preloadState';
import { SETTINGS_EDITOR_PREVIEW } from '../../utils/displayContext';
import { GalleryPreviewAdminActionsContext } from '../../context/GalleryPreviewAdminActionsContext';
import ShowcaseSlide from './ShowcaseSlide';

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

const item = {
	id: 5,
	title: 'Sea',
	src: 'https://example.test/sea-300x200.jpg',
	url: 'https://example.test/sea.jpg',
	imgAttributes: { width: 300, height: 200 },
};

const MOUNT_SELECTOR = '.modula-item-preview-admin-mount';
const HIT_SELECTOR = '.modula-showcase__hit, .modula-item-link';

/**
 * The editor's toolbar on the selected tile.
 *
 * @param {Object}   props
 * @param {Function} props.onEdit
 */
function SelectedTileToolbar({ onEdit }) {
	return createElement(
		'button',
		{
			type: 'button',
			className: 'modula-tile-toolbar__edit',
			onClick: onEdit,
		},
		'Edit image'
	);
}

/**
 * @param {string} displayContext The gallery's display context; '' for the visitor.
 * @return {Object} Preloaded state of a one-slide Showcase.
 */
function showcaseState(displayContext) {
	return buildPreloadedState(
		{
			settings: { general: { type: 'showcase' } },
			items: [item],
			metadata: { galleryId: 'showcase-chrome-test', displayContext },
		},
		null
	);
}

describe('ShowcaseSlide settings-editor chrome', () => {
	let mount;
	let root;
	let actions;
	let onSelect;
	let onEdit;

	/**
	 * @param {string} [displayContext=SETTINGS_EDITOR_PREVIEW] The gallery's display context; '' for the visitor.
	 */
	async function renderSlide(displayContext = SETTINGS_EDITOR_PREVIEW) {
		const state = showcaseState(displayContext);
		await act(async () => {
			root.render(
				createElement(
					Provider,
					{ store: createGalleryStore(state) },
					createElement(
						GalleryPreviewAdminActionsContext.Provider,
						{ value: actions },
						createElement(ShowcaseSlide, {
							itemKey: '5',
							itemData: item,
							config: state.gallery.config,
							width: 300,
							height: 200,
							isActive: true,
							lazy: false,
							onSelect,
						})
					)
				)
			);
		});
		// The toolbar is a lazy chunk.
		await act(async () => {
			await new Promise((resolve) => setTimeout(resolve, 0));
		});
	}

	beforeEach(() => {
		mount = document.createElement('div');
		document.body.appendChild(mount);
		root = createRoot(mount);
		onSelect = jest.fn();
		onEdit = jest.fn();
		actions = {
			selectItem: jest.fn(),
			removeItem: jest.fn(),
			isItemSelected: () => true,
			SelectedTileToolbar: () =>
				createElement(SelectedTileToolbar, { onEdit }),
		};
	});

	afterEach(() => {
		act(() => root.unmount());
		mount.remove();
	});

	it('draws the chrome in the admin mount, after the hit target', async () => {
		await renderSlide();
		const scale = mount.querySelector('.modula-showcase__scale');
		// Document order: the later of the two paints on top.
		const layers = scale.querySelectorAll(
			`:scope > ${MOUNT_SELECTOR}, :scope > .modula-showcase__hit, :scope > .modula-item-link`
		);
		expect(layers).toHaveLength(2);
		expect(layers[0].matches(HIT_SELECTOR)).toBe(true);
		expect(layers[1].matches(MOUNT_SELECTOR)).toBe(true);
		expect(
			layers[1].querySelector('.modula-tile-toolbar__edit')
		).not.toBeNull();
	});

	it('opens the item from the toolbar without moving the strip', async () => {
		await renderSlide();
		await act(async () => {
			mount.querySelector('.modula-tile-toolbar__edit').click();
		});
		expect(onEdit).toHaveBeenCalledTimes(1);
		expect(onSelect).not.toHaveBeenCalled();
	});

	it('selects the tile and moves the strip on a select-hit click', async () => {
		await renderSlide();
		await act(async () => {
			mount
				.querySelector('.modula-gallery-preview-item-admin__select-hit')
				.click();
		});
		expect(actions.selectItem).toHaveBeenCalledTimes(1);
		expect(onSelect).toHaveBeenCalledTimes(1);
	});

	it('draws no chrome on the visitor slide', async () => {
		await renderSlide('');
		expect(mount.querySelector(MOUNT_SELECTOR)).toBeNull();
		expect(mount.querySelector(HIT_SELECTOR)).not.toBeNull();
	});
});
