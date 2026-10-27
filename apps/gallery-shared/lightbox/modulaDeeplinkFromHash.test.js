/**
 * Seam: deeplink index resolves against the full gallery order, not the filtered view.
 */

import {
	listDeeplinkItems,
	resolveDeeplinkStartIndex,
	resolveDeeplinkTargetItemId,
	withDeeplinkHashes,
} from './modulaDeeplinkFromHash';
import { buildModulaLightboxSlidesFromItems } from './buildModulaLightboxSlidesFromItems';

const config = { lightbox: 'fancybox' };
const image = (id, filters) => ({
	id,
	src: `https://example.com/${id}.jpg`,
	filters,
});
// Gallery order 1..4: Munte, Nor, Munte, Nor.
const catalog = [
	image(20, 'Munte'),
	image(17, 'Nor'),
	image(19, 'Munte'),
	image(18, 'Nor'),
];
const filteredNor = [catalog[1], catalog[3]];

describe('listDeeplinkItems', () => {
	it('skips rows that do not open in the Fancybox lightbox', () => {
		const rows = [
			image(1),
			{ ...image(2), togglelightbox: 1 },
			{ ...image(3), lightbox: 'no-link' },
			image(4),
		];
		expect(listDeeplinkItems(rows, config).map((row) => row.id)).toEqual([
			1, 4,
		]);
	});
});

describe('resolveDeeplinkTargetItemId', () => {
	it('names the image at that position in the full gallery', () => {
		expect(resolveDeeplinkTargetItemId('2', catalog, config)).toBe('17');
		expect(resolveDeeplinkTargetItemId('3', catalog, config)).toBe('19');
	});

	it('returns empty for a ref that is not a gallery position', () => {
		expect(resolveDeeplinkTargetItemId('0', catalog, config)).toBe('');
		expect(resolveDeeplinkTargetItemId('5', catalog, config)).toBe('');
		expect(resolveDeeplinkTargetItemId('2', undefined, config)).toBe('');
	});
});

describe('resolveDeeplinkStartIndex', () => {
	const filteredSlides = buildModulaLightboxSlidesFromItems(
		filteredNor,
		{},
		config
	);

	it('opens the linked image inside a filtered slide list', () => {
		const target = resolveDeeplinkTargetItemId('2', catalog, config);
		expect(resolveDeeplinkStartIndex('2', filteredSlides, target)).toBe(0);
	});

	it('reports -1 when the filter hides the linked image', () => {
		const target = resolveDeeplinkTargetItemId('3', catalog, config);
		expect(resolveDeeplinkStartIndex('3', filteredSlides, target)).toBe(-1);
	});

	it('keeps positional lookup without a target id', () => {
		expect(resolveDeeplinkStartIndex('2', filteredSlides)).toBe(1);
	});
});

describe('withDeeplinkHashes', () => {
	const deeplinkConfig = { ...config, galleryId: 25, modula_deeplink: 1 };
	const filteredSlides = buildModulaLightboxSlidesFromItems(
		filteredNor,
		{},
		deeplinkConfig
	);

	it('gives filtered slides the hash of their full-gallery position', () => {
		expect(
			withDeeplinkHashes(filteredSlides, catalog, {}, deeplinkConfig).map(
				(slide) => slide.modulaDeeplinkHash
			)
		).toEqual(['#modulagallery-25-2', '#modulagallery-25-4']);
	});

	it('leaves slides alone when deeplinks are off', () => {
		expect(withDeeplinkHashes(filteredSlides, catalog, {}, config)).toBe(
			filteredSlides
		);
	});
});
