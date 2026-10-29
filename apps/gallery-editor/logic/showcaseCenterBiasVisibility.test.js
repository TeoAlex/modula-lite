/*
 * Showcase "Active photo position" shows only while the gallery has exactly
 * one photo: with two or more the infinite strip keeps the active photo
 * centred (ShowcaseLayout), so the setting has no effect (editor QA
 * 2026-10-29, ticket 05). The stored value is left as it is.
 *
 * @jest-environment node
 */

import { isFieldVisible, evaluateWhen } from './fieldVisibility';
import { countGalleryPhotos } from './liveGalleryPhotoCount';
import { setGalleryPreviewReduxStore } from '../utils/previewReduxStoreRef';

/**
 * @param {Object[]} items Preview `items.items`.
 */
function registerPreviewItems(items) {
	setGalleryPreviewReduxStore({
		getState: () => ({ items: { items } }),
		subscribe: () => () => {},
	});
}

const photo = (id) => ({ id, type: 'image' });
const contentBlock = { id: 'cb', itemKind: 'content_block' };

/**
 * @param {string} type Gallery type.
 * @return {boolean} Whether the Active photo position row shows.
 */
function centerBiasVisible(type = 'showcase') {
	return isFieldVisible(
		{ groupedPath: 'showcase.centerBias' },
		{ general: { type }, showcase: { centerBias: 'left' } }
	);
}

afterEach(() => {
	setGalleryPreviewReduxStore(null);
});

describe('Showcase Active photo position', () => {
	it('shows with exactly one photo', () => {
		registerPreviewItems([photo(1)]);
		expect(centerBiasVisible()).toBe(true);
	});

	it.each([
		['no photos', []],
		['two photos', [photo(1), photo(2)]],
		['three photos', [photo(1), photo(2), photo(3)]],
	])('hides with %s', (_label, items) => {
		registerPreviewItems(items);
		expect(centerBiasVisible()).toBe(false);
	});

	it('follows photos being added and removed', () => {
		registerPreviewItems([photo(1)]);
		expect(centerBiasVisible()).toBe(true);
		registerPreviewItems([photo(1), photo(2)]);
		expect(centerBiasVisible()).toBe(false);
		registerPreviewItems([photo(2)]);
		expect(centerBiasVisible()).toBe(true);
	});

	it('hides before the preview store registers', () => {
		expect(centerBiasVisible()).toBe(false);
	});

	it('stays hidden for other gallery types', () => {
		registerPreviewItems([photo(1)]);
		expect(centerBiasVisible('slider')).toBe(false);
	});

	it('leaves the other Showcase rows to the gallery type alone', () => {
		registerPreviewItems([photo(1), photo(2)]);
		expect(
			isFieldVisible(
				{ groupedPath: 'showcase.centerScale' },
				{ general: { type: 'showcase' } }
			)
		).toBe(true);
	});
});

describe('countGalleryPhotos', () => {
	it('counts the rows the Showcase strip renders', () => {
		expect(countGalleryPhotos([photo(1), contentBlock, null])).toBe(1);
		expect(countGalleryPhotos(undefined)).toBe(0);
	});
});

describe('fact conditions', () => {
	it('fails closed on an unknown fact', () => {
		expect(evaluateWhen({ fact: 'noSuchFact', neq: 'x' }, {})).toBe(false);
	});
});
