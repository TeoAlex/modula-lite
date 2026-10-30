/*
 * The layout miniature a gallery made of content blocks shows as its cover
 * (content-page ticket 12).
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import { readListingMiniature } from './listingMiniatureDrawing';
import { ListingMiniature } from './ListingMiniature';
import { ListingCover } from './ListingCover';

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

let mount;
let root;

beforeEach(() => {
	mount = document.createElement('div');
	root = createRoot(mount);
});

afterEach(() => {
	act(() => root.unmount());
});

/**
 * @param {Function} component
 * @param {Object}   props
 * @return {string} The rendered markup.
 */
function renderMarkup(component, props) {
	act(() => {
		root.render(createElement(component, props));
	});
	return mount.innerHTML;
}

const CHARMANDER_TOP = {
	columns: 24,
	rows: 18,
	fills: ['#1A1A1A', '#F15A24'],
	images: [],
	tiles: [
		[5, 0, 4, 1, 0, -1],
		[5, 1, 4, 1, 1, -1],
	],
};

describe('readListingMiniature', () => {
	it('reads tiles in paint order with their colours from the palette', () => {
		expect(readListingMiniature(CHARMANDER_TOP)).toEqual({
			columns: 24,
			rows: 18,
			tiles: [
				{ x: 5, y: 0, w: 4, h: 1, fill: '#1A1A1A', image: '' },
				{ x: 5, y: 1, w: 4, h: 1, fill: '#F15A24', image: '' },
			],
		});
	});

	it('reads a background image and an item it cannot show', () => {
		const drawing = readListingMiniature({
			columns: 3,
			rows: 1,
			fills: ['rgba(0,0,0,0.45)'],
			images: ['bg-thumb.jpg'],
			tiles: [
				[0, 0, 1, 1, 0, 0],
				[1, 0, 1, 1, -1, -1],
			],
		});
		expect(drawing.tiles).toEqual([
			{
				x: 0,
				y: 0,
				w: 1,
				h: 1,
				fill: 'rgba(0,0,0,0.45)',
				image: 'bg-thumb.jpg',
			},
			{ x: 1, y: 0, w: 1, h: 1, fill: '', image: '' },
		]);
	});

	it('drops malformed tiles and unknown palette indices', () => {
		const drawing = readListingMiniature({
			columns: 24,
			rows: 2,
			fills: ['#fff'],
			images: [],
			tiles: [
				[0, 0, 0, 1, 0, -1],
				[-1, 0, 1, 1, 0, -1],
				'x',
				[0, 0, 1.5, 1, 0, -1],
				[2, 1, 1, 1, 7, 3],
			],
		});
		expect(drawing.tiles).toEqual([
			{ x: 2, y: 1, w: 1, h: 1, fill: '', image: '' },
		]);
	});

	it('has nothing to draw without a size or a tile', () => {
		expect(readListingMiniature(null)).toBeNull();
		expect(readListingMiniature({ ...CHARMANDER_TOP, rows: 0 })).toBeNull();
		expect(
			readListingMiniature({ ...CHARMANDER_TOP, tiles: [] })
		).toBeNull();
	});
});

describe('ListingMiniature', () => {
	it('draws each tile at its cells, the image under its colour', () => {
		const markup = renderMarkup(ListingMiniature, {
			drawing: {
				columns: 24,
				rows: 18,
				tiles: [
					{ x: 5, y: 0, w: 4, h: 1, fill: '#1A1A1A', image: '' },
					{
						x: 0,
						y: 1,
						w: 2,
						h: 2,
						fill: 'rgba(0,0,0,0.45)',
						image: 'bg.jpg',
					},
					{ x: 3, y: 3, w: 1, h: 1, fill: '', image: '' },
				],
			},
		});
		expect(markup).toContain('viewBox="0 0 24 18"');
		expect(markup).toContain(
			'<rect x="5" y="0" width="4" height="1" fill="#1A1A1A"></rect>'
		);
		expect(markup).toMatch(
			/<image x="0" y="1" width="2" height="2" href="bg.jpg"[^>]*><\/image><rect x="0" y="1" width="2" height="2" fill="rgba\(0,0,0,0.45\)">/
		);
		expect(markup).toContain(
			'<rect x="3" y="3" width="1" height="1" class="is-unknown"></rect>'
		);
	});
});

describe('ListingCover', () => {
	const cover = (value) =>
		renderMarkup(ListingCover, {
			item: { status: 'publish', cover: value },
		});

	it('shows the miniature when no item has a thumbnail', () => {
		const markup = cover({
			url: '',
			isVideo: false,
			miniature: CHARMANDER_TOP,
		});
		expect(markup).toContain('modula-content-page__miniature');
		expect(markup).not.toContain('is-empty');
	});

	it('keeps the first thumbnail when there is one', () => {
		const markup = cover({
			url: 'img-11.jpg',
			isVideo: false,
			miniature: null,
		});
		expect(markup).toContain('src="img-11.jpg"');
		expect(markup).not.toContain('modula-content-page__miniature');
	});

	it('shows the empty frame without thumbnail or content block', () => {
		expect(cover({ url: '', isVideo: false })).toContain('is-empty');
	});
});
