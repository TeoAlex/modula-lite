/**
 * Seam: status bar / shell consumers learn when the preview Redux store is registered.
 *
 * @jest-environment node
 */

import {
	getGalleryPreviewReduxStore,
	setGalleryPreviewReduxStore,
	subscribeGalleryPreviewReduxStore,
} from './previewReduxStoreRef';

describe('previewReduxStoreRef', () => {
	afterEach(() => {
		setGalleryPreviewReduxStore(null);
	});

	it('notifies subscribers when the store ref is set after mount', () => {
		const seen = [];
		const unsubscribe = subscribeGalleryPreviewReduxStore(() => {
			seen.push(getGalleryPreviewReduxStore());
		});

		const fakeStore = { subscribe: () => () => {} };
		setGalleryPreviewReduxStore(fakeStore);

		expect(seen).toEqual([fakeStore]);
		unsubscribe();
	});

	it('notifies subscribers when the store ref is cleared', () => {
		const fakeStore = { subscribe: () => () => {} };
		setGalleryPreviewReduxStore(fakeStore);

		let cleared = false;
		const unsubscribe = subscribeGalleryPreviewReduxStore(() => {
			cleared = getGalleryPreviewReduxStore() === null;
		});

		setGalleryPreviewReduxStore(null);
		expect(cleared).toBe(true);
		unsubscribe();
	});
});
