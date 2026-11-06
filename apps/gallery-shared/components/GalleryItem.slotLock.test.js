/*
 * Seam: the image area of a tile whose caption sits below the image.
 * A slot height the layout gives a tile (Custom Grid, Creative, Justified)
 * locks that area's height. A height the tile measured from its own image
 * area (Uniform Grid, Fit Grid) must not: the area's CSS aspect-ratio sizes
 * it, and a lock would freeze the first measure, such as a 1px pre-boot one.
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
import GalleryItem from './GalleryItem';

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

const MEDIA_CLASS = 'modula-uniform-grid__media';

const item = {
	id: 7,
	title: 'Haus',
	src: 'https://example.test/haus-300x300.jpg',
	url: 'https://example.test/haus.jpg',
	imgAttributes: { width: 300, height: 300 },
};

/**
 * @param {string} type Gallery type.
 * @return {Object} Preloaded state of a gallery whose caption sits below the image.
 */
function captionBelowState(type) {
	return buildPreloadedState(
		{
			settings: {
				general: { type },
				captions: { contentPlacement: 'below-image' },
			},
			items: [item],
			metadata: { galleryId: 'slot-lock-test' },
		},
		null
	);
}

/** Size every element reports from getBoundingClientRect. */
let measuredRect = { width: 0, height: 0 };
/** @type {Array<Function>} */
let resizeCallbacks = [];

class FakeResizeObserver {
	constructor(callback) {
		this.callback = callback;
		resizeCallbacks.push(callback);
	}

	observe() {}

	disconnect() {
		resizeCallbacks = resizeCallbacks.filter(
			(callback) => callback !== this.callback
		);
	}
}

/**
 * @param {number} width
 * @param {number} height
 */
function resizeSlotTo(width, height) {
	measuredRect = { width, height };
	act(() => {
		resizeCallbacks.forEach((callback) => callback([]));
	});
}

describe('GalleryItem caption-below image area height', () => {
	let mount;
	let root;
	let originalRect;
	let originalRaf;
	let originalResizeObserver;

	/**
	 * @param {Object} state     Preloaded state.
	 * @param {Object} slotProps Slot props the layout gives the tile.
	 */
	function renderTile(state, slotProps) {
		act(() => {
			root.render(
				createElement(
					Provider,
					{ store: createGalleryStore(state) },
					createElement(GalleryItem, {
						itemData: item,
						catalogIndex: 0,
						config: state.gallery.config,
						...slotProps,
					})
				)
			);
		});
	}

	/** @return {HTMLElement|null} The tile's image area. */
	function imageArea() {
		return mount.querySelector('.modula-item-image-area');
	}

	beforeEach(() => {
		measuredRect = { width: 0, height: 0 };
		resizeCallbacks = [];
		originalRect = window.Element.prototype.getBoundingClientRect;
		originalRaf = window.requestAnimationFrame;
		originalResizeObserver = window.ResizeObserver;
		window.Element.prototype.getBoundingClientRect = () => ({
			...measuredRect,
			top: 0,
			left: 0,
			right: measuredRect.width,
			bottom: measuredRect.height,
		});
		window.requestAnimationFrame = (callback) => {
			callback();
			return 1;
		};
		window.ResizeObserver = FakeResizeObserver;
		mount = document.createElement('div');
		document.body.appendChild(mount);
		root = createRoot(mount);
	});

	afterEach(() => {
		act(() => root.unmount());
		mount.remove();
		window.Element.prototype.getBoundingClientRect = originalRect;
		window.requestAnimationFrame = originalRaf;
		window.ResizeObserver = originalResizeObserver;
	});

	it('leaves a self-measured Uniform Grid image area to its CSS aspect ratio, from a 1px first measure to its laid-out size', () => {
		measuredRect = { width: 1, height: 1 };
		renderTile(captionBelowState('uniform-grid'), {
			fillSlot: true,
			imageWrapperClass: MEDIA_CLASS,
		});
		expect(imageArea().classList.contains(MEDIA_CLASS)).toBe(true);
		expect(imageArea().style.height).toBe('');

		resizeSlotTo(335, 335);
		expect(imageArea().style.height).toBe('');
	});

	it('locks the image area to the slot height a layout gives the tile, as a widened Justified Grid tile', () => {
		renderTile(captionBelowState('justified-grid'), {
			fillSlot: true,
			slotWidth: 320,
			slotHeight: 240,
			style: { width: '320px' },
		});
		expect(imageArea().style.height).toBe('240px');
	});

	it('locks the image area to a layout-given slot height even while the slot width is still measured', () => {
		measuredRect = { width: 1, height: 1 };
		renderTile(captionBelowState('justified-grid'), {
			fillSlot: true,
			slotHeight: 240,
			style: { width: '320px' },
		});
		expect(imageArea().style.height).toBe('240px');
	});
});
