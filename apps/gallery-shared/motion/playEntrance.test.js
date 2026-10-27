/*
 * Seam: the keyframes `playEntrance` hands to `Element.animate`. A Custom grid
 * canvas tile is a react-grid-layout item placed by an inline
 * `transform: translate(…)`; an entrance that animates the tile's `transform`
 * must keep that translate, or every tile starts at the grid origin. A plain
 * block comment: Jest reads the pragma from it, and it is not a JSDoc block.
 *
 * @jest-environment jsdom
 */

import { playEntrance } from './playEntrance';

const rise = [
	{
		target: 'tile',
		keyframes: [
			{ opacity: 0, transform: 'translateY(40px) scale(.96)' },
			{ opacity: 1, transform: 'none' },
		],
		durationMs: { base: 800 },
		delayMs: { index: 80 },
	},
];

/**
 * @param {string} [transform] Inline transform the layout places the tile with.
 * @return {HTMLElement} A tile whose `animate` calls are recorded.
 */
function makeTile(transform) {
	const tile = document.createElement('div');
	if (transform) {
		tile.style.transform = transform;
	}
	tile.animate = jest.fn();
	document.body.appendChild(tile);
	return tile;
}

afterEach(() => {
	document.body.innerHTML = '';
});

describe('playEntrance', () => {
	it('keeps the inline translate of a tile the layout positions', () => {
		const tile = makeTile('translate(545px, 159px)');

		playEntrance([tile], rise, 1);

		const [keyframes] = tile.animate.mock.calls[0];
		expect(keyframes).toEqual([
			{
				opacity: 0,
				transform:
					'translate(545px, 159px) translateY(40px) scale(.96)',
			},
			{ opacity: 1, transform: 'translate(545px, 159px)' },
		]);
	});

	it('plays the catalog transform as is on a tile without an inline transform', () => {
		const tile = makeTile();

		playEntrance([tile], rise, 1);

		const [keyframes] = tile.animate.mock.calls[0];
		expect(keyframes).toEqual(rise[0].keyframes);
	});

	it('leaves the image track and keyframes without transform alone', () => {
		const tile = makeTile('translate(10px, 20px)');
		const image = document.createElement('img');
		image.animate = jest.fn();
		tile.appendChild(image);
		const tracks = [
			{
				target: 'image',
				keyframes: [{ transform: 'scale(1.3)' }, { transform: 'none' }],
				durationMs: { base: 800 },
				delayMs: { base: 0 },
			},
			{
				target: 'tile',
				keyframes: [{ opacity: 0 }, { opacity: 1 }],
				durationMs: { base: 800 },
				delayMs: { base: 0 },
			},
		];

		playEntrance([tile], tracks, 1);

		expect(image.animate.mock.calls[0][0]).toEqual(tracks[0].keyframes);
		expect(tile.animate.mock.calls[0][0]).toEqual(tracks[1].keyframes);
	});
});
