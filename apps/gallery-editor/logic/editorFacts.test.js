/*
 * Form-rules `fact` conditions read editor state outside the settings
 * (`EDITOR_FACTS` in fieldVisibility.js). Added for Showcase's Active photo
 * position (editor QA 2026-10-29, ticket 05); kept as an extension point after
 * that setting was removed (ticket 28), so no rule uses `galleryPhotoCount` now.
 *
 * @jest-environment node
 */

import { evaluateWhen } from './fieldVisibility';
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
const onePhoto = { fact: 'galleryPhotoCount', eq: 1 };

afterEach(() => {
	setGalleryPreviewReduxStore(null);
});

describe('galleryPhotoCount', () => {
	it('matches the photos on the live canvas', () => {
		registerPreviewItems([photo(1)]);
		expect(evaluateWhen(onePhoto, {})).toBe(true);
		registerPreviewItems([photo(1), photo(2)]);
		expect(evaluateWhen(onePhoto, {})).toBe(false);
	});

	it('does not match before the preview store registers', () => {
		expect(evaluateWhen(onePhoto, {})).toBe(false);
	});

	it('combines with path conditions', () => {
		registerPreviewItems([photo(1)]);
		const when = {
			all: [{ path: 'general.type', eq: 'showcase' }, onePhoto],
		};
		expect(evaluateWhen(when, { general: { type: 'showcase' } })).toBe(
			true
		);
		expect(evaluateWhen(when, { general: { type: 'slider' } })).toBe(false);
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
