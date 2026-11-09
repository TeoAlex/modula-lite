/**
 * Seam: the rendered Bento gallery. Tiles sit where the Bento layout puts the
 * visible items (explicit grid lines, tracks from the column settings), the
 * gallery re-packs when the visible items change, and photos are framed by
 * the focus point the editor stores on the item.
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
import { addItems, setItems } from '../store/slices/itemsSlice';
import BentoLayout from './BentoLayout';

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

/**
 * @param {number} id
 * @param {number} width
 * @param {number} height
 * @param {Object} [extra] More item fields.
 * @return {Object} An image item.
 */
function photo(id, width, height, extra = {}) {
	return {
		id,
		title: `Photo ${id}`,
		src: `https://example.test/photo-${id}.jpg`,
		url: `https://example.test/photo-${id}.jpg`,
		imgAttributes: { width, height },
		...extra,
	};
}

const LANDSCAPE = photo(1, 1600, 1000);
const WIDE = photo(2, 1500, 1000);
const PORTRAIT = photo(3, 800, 1200);
const SQUARE = photo(4, 1000, 1000);
const SQUARE_TWO = photo(12, 1000, 1000);
const CONTENT_BLOCK = {
	id: 'block-5',
	embeddedId: 'block-5',
	itemKind: 'content_block',
	blockBodyHtml: '<p>Opening hours</p>',
};

/**
 * @param {Object[]} items
 * @param {Object}   [options]
 * @param {string}   [options.previewViewport] Forced breakpoint.
 * @param {Object}   [options.settings]        Grouped settings beside the type.
 * @return {Object} Preloaded state of a Bento gallery.
 */
function bentoState(
	items,
	{ previewViewport = 'desktop', settings = {} } = {}
) {
	return buildPreloadedState(
		{
			settings: {
				general: { type: 'bento' },
				layout: { gridType: '4', gutter: 12 },
				responsive: {
					enableResponsive: true,
					tabletColumns: 3,
					mobileColumns: 2,
				},
				...settings,
			},
			items,
			metadata: { galleryId: 'bento-test' },
			previewViewport,
		},
		null
	);
}

describe('BentoLayout', () => {
	let mount;
	let root;
	let store;

	/**
	 * @param {Object} state Preloaded state.
	 */
	function renderGallery(state) {
		store = createGalleryStore(state);
		act(() => {
			root.render(
				createElement(Provider, { store }, createElement(BentoLayout))
			);
		});
	}

	/** @return {HTMLElement[]} Tiles in DOM order. */
	function tiles() {
		return [...mount.querySelectorAll('.modula-bento-tile')];
	}

	/**
	 * @param {HTMLElement} tile
	 * @return {[string, string]} Its grid column and grid row.
	 */
	function placement(tile) {
		return [tile.style.gridColumn, tile.style.gridRow];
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

	it('places each visible item on explicit grid lines and closes the grid', () => {
		renderGallery(
			bentoState([LANDSCAPE, WIDE, PORTRAIT, SQUARE, CONTENT_BLOCK])
		);

		// Worked by hand on 4 tracks: large hero, wide, tall, small, then the
		// content block (wide) closes the grid; the tall tile beside it is
		// shortened to end above the last row, the block widens to all tracks.
		expect(tiles().map(placement)).toEqual([
			['1 / span 2', '1 / span 2'],
			['3 / span 2', '1 / span 1'],
			['3 / span 1', '2 / span 1'],
			['4 / span 1', '2 / span 1'],
			['1 / span 4', '3 / span 1'],
		]);
		const grid = mount.querySelector('.modula-bento');
		expect(grid.style.gridTemplateColumns).toBe(
			'repeat(4, minmax(0, 1fr))'
		);
		expect(grid.getAttribute('data-bento-rows')).toBe('3');
	});

	it('renders the content block with its existing tile content', () => {
		renderGallery(bentoState([LANDSCAPE, CONTENT_BLOCK]));

		const blockTile = tiles()[1];
		expect(blockTile.textContent).toContain('Opening hours');
	});

	it('uses the mobile column setting as tracks on a phone, never fewer than two', () => {
		renderGallery(
			bentoState([LANDSCAPE, WIDE, PORTRAIT, SQUARE], {
				previewViewport: 'mobile',
				settings: {
					responsive: {
						enableResponsive: true,
						tabletColumns: 3,
						mobileColumns: 1,
					},
				},
			})
		);

		const grid = mount.querySelector('.modula-bento');
		expect(grid.style.gridTemplateColumns).toBe(
			'repeat(2, minmax(0, 1fr))'
		);
		expect(placement(tiles()[0])).toEqual(['1 / span 2', '1 / span 2']);
		expect(placement(tiles()[1])).toEqual(['1 / span 2', '3 / span 1']);
	});

	it('re-packs a filtered view with the large tile on its first item', () => {
		renderGallery(bentoState([LANDSCAPE, WIDE, PORTRAIT, SQUARE]));

		act(() => {
			store.dispatch(setItems([SQUARE, WIDE, PORTRAIT]));
		});

		expect(tiles().map(placement)).toEqual([
			['1 / span 2', '1 / span 2'],
			['3 / span 2', '1 / span 1'],
			['3 / span 2', '2 / span 1'],
		]);
		expect(tiles()[0].querySelector('img').getAttribute('src')).toContain(
			'photo-4'
		);
	});

	it('keeps the tiles already shown in place, same element, when more load', () => {
		const firstPage = [
			LANDSCAPE,
			WIDE,
			PORTRAIT,
			SQUARE,
			photo(6, 1000, 1000),
			photo(7, 1000, 1000),
			photo(8, 1600, 1000),
			photo(9, 1000, 1000),
		];
		renderGallery(bentoState(firstPage));
		const shownBefore = tiles();
		const placementsBefore = shownBefore.map(placement);

		act(() => {
			store.dispatch(
				addItems([photo(10, 1000, 1000), photo(11, 800, 1200)])
			);
		});

		const shownAfter = tiles();
		expect(shownAfter).toHaveLength(10);
		// Hero, wide and the first row's neighbours are far from the tail.
		for (const index of [0, 1, 2, 3]) {
			expect(shownAfter[index]).toBe(shownBefore[index]);
			expect(placement(shownAfter[index])).toEqual(
				placementsBefore[index]
			);
		}
	});

	it('lays out each page on its own in the editor preview, the rhythm restarting per page', () => {
		const state = buildPreloadedState(
			{
				settings: {
					general: { type: 'bento' },
					layout: { gridType: '4' },
					pagination: { enablePagination: true, maxImagesCount: 2 },
				},
				items: [SQUARE, WIDE, PORTRAIT, SQUARE_TWO],
				metadata: {
					galleryId: 'bento-test',
					displayContext: 'settings-editor-preview',
				},
				previewViewport: 'desktop',
			},
			null
		);
		renderGallery(state);

		const grids = [...mount.querySelectorAll('.modula-bento')];
		expect(grids).toHaveLength(2);
		const firstOfEachPage = grids.map((grid) =>
			grid.querySelector('.modula-bento-tile')
		);
		// Two items on four tracks close as one row: the page's first item
		// takes the hero's two columns, the second widens to the rest.
		expect(firstOfEachPage.map(placement)).toEqual([
			['1 / span 2', '1 / span 1'],
			['1 / span 2', '1 / span 1'],
		]);
	});

	it('in the editor preview, offers no resize handles and leaves the Custom grid cells stored on items untouched', () => {
		const customGridCells = { width: 3, height: 2, gridX: 1, gridY: 4 };
		const items = [
			{ ...LANDSCAPE, ...customGridCells },
			{ ...PORTRAIT, ...customGridCells, gridX: 0, gridY: 0 },
			{ ...CONTENT_BLOCK, width: 2, height: 1 },
		];
		const state = buildPreloadedState(
			{
				settings: {
					general: { type: 'bento' },
					layout: { gridType: '4' },
				},
				items,
				metadata: {
					galleryId: 'bento-test',
					displayContext: 'settings-editor-preview',
				},
				previewViewport: 'desktop',
			},
			null
		);
		const storedCells = (rows) =>
			rows.map(({ width, height, gridX, gridY }) => ({
				width,
				height,
				gridX,
				gridY,
			}));
		renderGallery(state);
		const before = storedCells(store.getState().items.items);

		act(() => {
			store.dispatch(setItems([...store.getState().items.items]));
		});

		expect(tiles()).toHaveLength(3);
		expect(mount.querySelector('.react-resizable-handle')).toBeNull();
		expect(storedCells(store.getState().items.items)).toEqual(before);
		expect(before).toEqual(storedCells(items));
	});

	it('shapes tiles from the photo, not from a file cropped to the grid image size', () => {
		// Grid image size with crop: every loaded file is 800×600; the
		// attachments themselves are landscape, portrait and square.
		const cropped = (id, width, height) =>
			photo(id, 800, 600, { fullImageSize: { width, height } });
		renderGallery(
			bentoState([
				cropped(1, 1000, 1000),
				cropped(2, 1600, 1000),
				cropped(3, 800, 1200),
				cropped(4, 1000, 1000),
				cropped(5, 1000, 1000),
				cropped(6, 1000, 1000),
				cropped(7, 1000, 1000),
			])
		);

		// Large hero, wide, tall, then small tiles: as the photos' own shapes
		// ask, where the cropped files alone would make every tile wide.
		expect(tiles().map(placement).slice(0, 4)).toEqual([
			['1 / span 2', '1 / span 2'],
			['3 / span 2', '1 / span 1'],
			['3 / span 1', '2 / span 2'],
			['4 / span 1', '2 / span 1'],
		]);
	});

	it('frames photos with the focus point stored on the item', () => {
		renderGallery(
			bentoState([
				photo(1, 1600, 1000, { focal_x: 0.2, focal_y: 0.3 }),
				photo(2, 1500, 1000, {
					focal_crop_x: 0.1,
					focal_crop_y: 0,
					focal_crop_w: 0.5,
					focal_crop_h: 1,
				}),
			])
		);

		const [pointImg, cropImg] = tiles().map((tile) =>
			tile.querySelector('img')
		);
		expect(pointImg.classList).toContain('modula-item-img--focal-point');
		expect(pointImg.style.objectPosition).toBe('20% 30%');
		expect(cropImg.classList).toContain('modula-item-img--focal-crop');
	});
});
