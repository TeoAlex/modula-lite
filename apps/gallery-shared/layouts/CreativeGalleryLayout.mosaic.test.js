/**
 * Seam: the Creative gallery picks its tile engine from
 * `config.creativeEngine`; the Mosaic engine paints Jetpack-style rows of
 * columns whose integer sizes fill the container exactly.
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
import CreativeGalleryLayout from './CreativeGalleryLayout';
import CreativeMosaicChunk from './CreativeMosaicChunk';

window.IS_REACT_ACT_ENVIRONMENT = true;

/** jsdom has no matchMedia; the responsive gutter hook subscribes to two queries. */
let previousMatchMedia;
beforeAll(() => {
	previousMatchMedia = window.matchMedia;
	window.matchMedia = (query) => ({
		matches: false,
		media: query,
		addEventListener() {},
		removeEventListener() {},
	});
});
afterAll(() => {
	window.matchMedia = previousMatchMedia;
});

/** Jetpack's fixture ratios as 1000px-wide photos: rows [1] [1] [1,1,1,1] [1,1] [1,2] [2,1]. */
const RATIOS = [
	4, 2.26056338028169, 0.6676143094053542, 0.75, 0.7444409646100846,
	0.6666666666666666, 0.8000588062334607, 3.6392174704276616,
	1.335559265442404, 1.509433962264151, 1.6, 1.3208430913348945,
	1.3553937789543349, 1.499531396438613,
];

const items = RATIOS.map((ratio, i) => ({
	id: 100 + i,
	title: `Photo ${i}`,
	src: `https://example.test/p${i}.jpg`,
	url: `https://example.test/p${i}.jpg`,
	imgAttributes: { width: 1000, height: Math.round(1000 / ratio) },
}));

/**
 * @param {Object} overrides Config keys to force on the derived config.
 * @param {Object} [settings] Extra grouped settings.
 * @return {Object} Preloaded state of a Creative gallery.
 */
function creativeState(overrides, settings = {}) {
	const state = buildPreloadedState(
		{
			settings: {
				general: { type: 'creative-gallery', gutter: 10 },
				...settings,
			},
			items,
			metadata: { galleryId: 'mosaic-test' },
		},
		null
	);
	state.gallery.config = { ...state.gallery.config, ...overrides };
	return state;
}

describe('CreativeGalleryLayout engine branch', () => {
	let mount;
	let root;

	beforeEach(() => {
		mount = document.createElement('div');
		document.body.appendChild(mount);
		root = createRoot(mount);
	});

	afterEach(() => {
		act(() => root.unmount());
		mount.remove();
	});

	/**
	 * @param {Object} state
	 */
	function renderLayout(state) {
		act(() => {
			root.render(
				createElement(
					Provider,
					{ store: createGalleryStore(state) },
					createElement(CreativeGalleryLayout)
				)
			);
		});
	}

	it('stays on packery without the key', () => {
		renderLayout(creativeState({}));
		const gallery = mount.querySelector('.modula-creative-gallery');
		expect(gallery).not.toBeNull();
		expect(
			gallery.classList.contains('modula-creative-gallery--mosaic')
		).toBe(false);
	});

	it('paints the mosaic root for the mosaic engine', () => {
		renderLayout(creativeState({ creativeEngine: 'mosaic' }));
		expect(
			mount.querySelector('.modula-creative-gallery--mosaic')
		).not.toBeNull();
	});
});

describe('CreativeMosaicChunk', () => {
	let mount;
	let root;

	beforeEach(() => {
		mount = document.createElement('div');
		document.body.appendChild(mount);
		root = createRoot(mount);
	});

	afterEach(() => {
		act(() => root.unmount());
		mount.remove();
	});

	/**
	 * @param {Object} props Chunk props except `chunk` and `chunkIndex`.
	 * @param {Object} [settings]
	 */
	function renderChunk(props, settings) {
		const state = creativeState({ creativeEngine: 'mosaic' }, settings);
		act(() => {
			root.render(
				createElement(
					Provider,
					{ store: createGalleryStore(state) },
					createElement(CreativeMosaicChunk, {
						chunk: items,
						chunkIndex: 0,
						config: state.gallery.config,
						...props,
					})
				)
			);
		});
	}

	it('renders Jetpack’s row shapes with integer cells that fill the width', () => {
		const gutter = 8;
		renderChunk({ containerWidth: 1000, gutter });
		const rows = Array.from(mount.querySelectorAll('.modula-mosaic-row'));
		expect(
			rows.map((row) => row.getAttribute('data-mosaic-shape'))
		).toEqual(['1', '1', '1,1,1,1', '1,1', '1,2', '2,1']);
		for (const row of rows) {
			const columns = Array.from(
				row.querySelectorAll('.modula-mosaic-column')
			);
			const widths = columns.map((column) =>
				Number(
					column.querySelector('.modula-item-tiled').dataset.tileWidth
				)
			);
			expect(
				widths.reduce((sum, w) => sum + w, 0) +
					gutter * (columns.length - 1)
			).toBe(1000);
		}
		const tiles = mount.querySelectorAll('.modula-item-tiled');
		expect(tiles).toHaveLength(items.length);
		expect(tiles[0].style.height).toBe(`${tiles[0].dataset.tileHeight}px`);
		expect(tiles[0].style.overflow).toBe('hidden');
	});

	it('renders nothing until the container is measured', () => {
		renderChunk({ containerWidth: 0, gutter: 8 });
		expect(mount.querySelector('.modula-mosaic-row')).toBeNull();
	});

	it('lets a caption below the image hang under the computed height', () => {
		renderChunk({
			containerWidth: 1000,
			gutter: 8,
			captionBelowImage: true,
		});
		const tile = mount.querySelector('.modula-item-tiled');
		expect(tile.style.height).toBe('auto');
		expect(tile.style.minHeight).toBe(`${tile.dataset.tileHeight}px`);
		expect(tile.style.overflow).toBe('visible');
	});

	it('paints coloured blocks in debug mode', () => {
		renderChunk({ containerWidth: 1000, gutter: 8, layoutDebug: true });
		expect(mount.querySelector('.modula-item-tiled')).toBeNull();
		const blocks = mount.querySelectorAll('.modula-mosaic-column > div');
		expect(blocks).toHaveLength(items.length);
		expect(blocks[0].textContent).toContain('R0 C0 i0');
	});

	it('uses the wide-only shapes above 1000px', () => {
		const wideItems = [
			1.5,
			1.5,
			0.75,
			1.5,
			1.5,
			...new Array(11).fill(2.5),
		].map((ratio, i) => ({
			id: 200 + i,
			src: `https://example.test/w${i}.jpg`,
			imgAttributes: { width: 1000, height: Math.round(1000 / ratio) },
		}));
		const state = creativeState({ creativeEngine: 'mosaic' });
		act(() => {
			root.render(
				createElement(
					Provider,
					{ store: createGalleryStore(state) },
					createElement(CreativeMosaicChunk, {
						chunk: wideItems,
						chunkIndex: 0,
						config: state.gallery.config,
						containerWidth: 1200,
						gutter: 4,
					})
				)
			);
		});
		expect(
			mount
				.querySelector('.modula-mosaic-row')
				.getAttribute('data-mosaic-shape')
		).toBe('2,1,2');
	});
});
