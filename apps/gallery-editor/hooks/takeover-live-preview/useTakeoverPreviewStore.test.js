/*
 * Seam: preview store hydration under the explicit editor save (ticket 03).
 * The store hydrates its catalog on open and when the stored catalog is
 * fetched again; it keeps unsaved items over a fetched catalog, and a
 * settings change or a save never re-hydrates it.
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import { commitPreviewCatalog } from 'gallery-shared/utils/commitPreviewCatalog';
import { useTakeoverPreviewStore } from './useTakeoverPreviewStore';

// The public preview entry also exports React components; these are the store helpers.
jest.mock('gallery-shared/preview', () => ({
	...jest.requireActual('gallery-shared/utils/galleryItemIdentity'),
	...jest.requireActual('gallery-shared/utils/embeddedGalleryItemKinds'),
	...jest.requireActual('gallery-shared/utils/previewStoreFactory'),
	...jest.requireActual('gallery-shared/utils/commitPreviewCatalog'),
	...jest.requireActual('gallery-shared/utils/getLayoutPolicy'),
	...jest.requireActual('gallery-shared/utils/resolveGalleryWidthCss'),
	...jest.requireActual('gallery-shared/constants/galleryLayoutDefaults'),
	...jest.requireActual('gallery-shared/utils/uniformGridColumns'),
	getItemVideoUrl: () => '',
}));
// The public shell entry also exports every component; the form needs its history.
jest.mock('editor-shell', () => ({
	...jest.requireActual('editor-shell/history/editorHistoryStack'),
}));
window.IS_REACT_ACT_ENVIRONMENT = true;

const SETTINGS = Object.freeze({ general: { type: 'custom-grid' } });
const STORED_ITEMS = Object.freeze([
	{ id: 1, gridX: 0, gridY: 0, width: 4, height: 3 },
	{ id: 2, gridX: 4, gridY: 0, width: 4, height: 3 },
]);

function bootstrapWith(items) {
	return { items: items.map((row) => ({ ...row })), metadata: {} };
}

/**
 * Mount the preview store over a stored gallery, with a stand-in items part.
 *
 * @return {Object} Preview handle.
 */
function openPreview() {
	const handle = {
		unsaved: false,
		adopted: 0,
		props: {
			bootstrap: bootstrapWith(STORED_ITEMS),
			groupedSettings: SETTINGS,
		},
	};
	const itemsBaselineRef = {
		current: {
			hasUnsavedChanges: () => handle.unsaved,
			adoptStoredItems: () => {
				handle.adopted++;
			},
		},
	};
	function Probe({ bootstrap, groupedSettings }) {
		handle.store = useTakeoverPreviewStore({
			galleryId: 7,
			bootstrap,
			groupedSettings,
			previewViewport: 'desktop',
			itemsBaselineRef,
		}).store;
		return null;
	}
	const root = createRoot(document.createElement('div'));
	handle.render = (props) => {
		handle.props = { ...handle.props, ...props };
		act(() => root.render(createElement(Probe, handle.props)));
	};
	handle.render({});
	handle.items = () => handle.store.getState().items.items;
	handle.close = () => act(() => root.unmount());
	return handle;
}

describe('takeover preview store hydration', () => {
	it('hydrates the catalog on open', () => {
		const preview = openPreview();
		expect(preview.items().map((row) => row.id)).toEqual([1, 2]);
		preview.close();
	});

	it('keeps the catalog object through a settings change', () => {
		const preview = openPreview();
		const before = preview.items();
		preview.render({
			groupedSettings: {
				general: { type: 'custom-grid' },
				layout: { gutter: 20 },
			},
		});
		expect(preview.items()).toBe(before);
		preview.close();
	});

	it('keeps unsaved items when the stored catalog is fetched again', () => {
		const preview = openPreview();
		act(() =>
			commitPreviewCatalog(preview.store, [
				{ ...STORED_ITEMS[0], gridX: 8 },
				STORED_ITEMS[1],
			])
		);
		preview.unsaved = true;
		preview.render({ bootstrap: bootstrapWith(STORED_ITEMS) });
		expect(preview.items()[0]).toMatchObject({ id: 1, gridX: 8 });
		expect(preview.adopted).toBe(0);
		preview.close();
	});

	it('hydrates a fetched catalog without unsaved items and makes it the stored baseline', () => {
		const preview = openPreview();
		const added = [...STORED_ITEMS, { id: 3, gridX: 8, gridY: 0 }];
		preview.render({ bootstrap: bootstrapWith(added) });
		expect(preview.items().map((row) => row.id)).toEqual([1, 2, 3]);
		expect(preview.adopted).toBe(1);
		preview.close();
	});
});
