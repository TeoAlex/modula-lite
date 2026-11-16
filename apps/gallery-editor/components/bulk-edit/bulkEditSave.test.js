/*
 * Seam: Bulk edit's "Save all and close" and "Delete selected" (explicit-save
 * ticket 04). Both change the preview store at once, the canvas shows them,
 * and nothing is sent: the editor save stores them with the items.
 *
 * @jest-environment node
 */

jest.mock('gallery-shared/preview', () => ({
	...jest.requireActual('gallery-shared/utils/galleryItemIdentity'),
	...jest.requireActual('gallery-shared/utils/embeddedGalleryItemKinds'),
	...jest.requireActual('gallery-shared/utils/previewStoreFactory'),
	...jest.requireActual('gallery-shared/utils/commitPreviewCatalog'),
}));
// Any request fails the test: nothing here may write.
jest.mock('@wordpress/api-fetch', () =>
	jest.fn(() => {
		throw new Error('unexpected request');
	})
);

import { createPreviewStore } from 'gallery-shared/utils/previewStoreFactory';
import { commitBulkEditDraft } from './bulkEditSave';

function openStore() {
	return createPreviewStore({
		bootstrap: {
			items: [
				{ id: 11, title: 'One', description: 'a', caption: 'a' },
				{ id: 12, title: 'Two', description: 'b', caption: 'b' },
				{ id: 13, title: 'Three', description: 'c', caption: 'c' },
			],
			metadata: {},
		},
		groupedSettings: { general: { type: 'grid' } },
		previewViewport: 'desktop',
	});
}

const items = (store) => store.getState().items.items;

describe('bulk edit commit', () => {
	it('applies the edits to the canvas at once and sends nothing', () => {
		const store = openStore();
		const form = {
			state: { values: { filters: { filters: ['red'] } } },
			setFieldValue: jest.fn(),
		};

		commitBulkEditDraft({
			store,
			localChanges: {
				12: { title: 'Second', description: 'new', filters: ['blue'] },
			},
			form,
		});

		expect(items(store)[1]).toMatchObject({
			id: 12,
			title: 'Second',
			description: 'new',
			caption: 'new',
			filters: 'blue',
		});
		expect(items(store)[0]).toMatchObject({ id: 11, title: 'One' });
		expect(form.setFieldValue).toHaveBeenCalledWith(
			['filters', 'filters'],
			['red', 'blue']
		);
	});

	it('removes the ticked images from the canvas and keeps the others edited', () => {
		const store = openStore();

		commitBulkEditDraft({
			store,
			localChanges: { 13: { title: 'Third' } },
			excludeAttachmentIds: new Set(['11', '12']),
		});

		expect(items(store).map((row) => row.id)).toEqual([13]);
		expect(items(store)[0].title).toBe('Third');
	});
});
