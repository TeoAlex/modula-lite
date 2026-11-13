/**
 * Seam: adding and replacing images through the item-rows route changes the
 * preview store only (explicit-save ticket 11). The rows come from the route,
 * nothing is written, each action is one history step, and a failed route
 * call changes nothing.
 *
 * @jest-environment node
 */
import { createPreviewStore } from 'gallery-shared/utils/previewStoreFactory';
import { asGalleryItemList } from 'gallery-shared/utils/galleryItemIdentity';
import { fetchGalleryItemRows } from '../api/galleryItemRowsApi';
import * as galleryUploadApi from '../api/galleryUploadApi';
import { applyGalleryItemHistoryOp } from './galleryItemHistory';
import {
	addAttachmentsToPreviewCatalog,
	addBuiltItemsToPreviewCatalog,
	replaceAttachmentsInPreviewCatalog,
} from './galleryItemRowsCommit';

jest.mock('gallery-shared/preview', () => ({
	...jest.requireActual('gallery-shared/utils/galleryItemIdentity'),
	...jest.requireActual('gallery-shared/utils/embeddedGalleryItemKinds'),
	...jest.requireActual('gallery-shared/utils/previewStoreFactory'),
	...jest.requireActual('gallery-shared/utils/commitPreviewCatalog'),
	...jest.requireActual('gallery-shared/video/videoGalleryModel'),
	getItemVideoUrl: () => '',
}));
// `previewItemsCommit` reaches the full shell entry, which Jest cannot parse; nothing here uses it.
jest.mock('editor-shell', () => ({}));
jest.mock('../api/galleryItemRowsApi', () => ({
	fetchGalleryItemRows: jest.fn(),
}));
jest.mock('../api/galleryUploadApi', () => ({
	galleryUploadPost: jest.fn(),
	saveMergedGalleryItems: jest.fn(),
}));

const GALLERY_ID = 7;
const LAYOUT = { type: 'custom-grid', columns: 12 };

/**
 * The route's answer for an attachment: the stored row and the editor item.
 *
 * @param {number} id
 * @return {{ row: Object, item: Object }} Entry.
 */
function entryFor(id) {
	return {
		row: {
			id: String(id),
			title: `Image ${id}`,
			description: '',
			alt: '',
			link: '',
			width: 3,
			height: 2,
			gridX: '',
			gridY: '',
		},
		item: {
			id,
			title: `Image ${id}`,
			src: `https://example.test/${id}.jpg`,
			thumbnail: `https://example.test/${id}-thumb.jpg`,
			width: 3,
			height: 2,
		},
	};
}

function openStore() {
	return createPreviewStore({
		bootstrap: {
			items: [
				{
					id: 1,
					title: 'Alps',
					src: 'https://example.test/1.jpg',
					gridX: 0,
					gridY: 0,
					width: 4,
					height: 3,
				},
				{
					id: 2,
					title: 'Porsche',
					src: 'https://example.test/2.jpg',
					gridX: 4,
					gridY: 0,
					width: 4,
					height: 3,
				},
			],
			metadata: {},
		},
		groupedSettings: { general: { type: 'custom-grid' } },
		previewViewport: 'desktop',
	});
}

/** @param {Object} store */
function ids(store) {
	return asGalleryItemList(store.getState().items.items).map((row) =>
		Number(row.id)
	);
}

beforeEach(() => {
	fetchGalleryItemRows.mockReset();
	fetchGalleryItemRows.mockImplementation((galleryId, attachmentIds) =>
		Promise.resolve(attachmentIds.map(entryFor))
	);
	galleryUploadApi.galleryUploadPost.mockReset();
	galleryUploadApi.saveMergedGalleryItems.mockReset();
});

describe('adding attachments', () => {
	it('puts the route items at the insert position and writes nothing', async () => {
		const store = openStore();
		const commitItemsStep = jest.fn();

		const added = await addAttachmentsToPreviewCatalog({
			store,
			galleryId: GALLERY_ID,
			attachmentIds: [83, 84],
			position: 'start',
			layout: LAYOUT,
			commitItemsStep,
		});

		expect(added).toBe(2);
		expect(ids(store)).toEqual([83, 84, 1, 2]);
		expect(asGalleryItemList(store.getState().items.items)[0].src).toBe(
			'https://example.test/83.jpg'
		);
		expect(fetchGalleryItemRows).toHaveBeenCalledWith(
			GALLERY_ID,
			[83, 84],
			LAYOUT
		);
		expect(galleryUploadApi.galleryUploadPost).not.toHaveBeenCalled();
		expect(galleryUploadApi.saveMergedGalleryItems).not.toHaveBeenCalled();
	});

	it('is one history step that Undo takes back', async () => {
		const store = openStore();
		const commitItemsStep = jest.fn();

		await addAttachmentsToPreviewCatalog({
			store,
			galleryId: GALLERY_ID,
			attachmentIds: [83, 84],
			position: 'end',
			layout: LAYOUT,
			commitItemsStep,
		});

		expect(commitItemsStep).toHaveBeenCalledTimes(1);
		const { label, change } = commitItemsStep.mock.calls[0][0];
		expect(label).toBe('Add images');
		const undone = applyGalleryItemHistoryOp(
			asGalleryItemList(store.getState().items.items),
			{ direction: 'undo', change }
		);
		expect(undone.map((row) => Number(row.id))).toEqual([1, 2]);
	});

	it('skips attachments already in the gallery', async () => {
		const store = openStore();
		const commitItemsStep = jest.fn();

		const added = await addAttachmentsToPreviewCatalog({
			store,
			galleryId: GALLERY_ID,
			attachmentIds: [2],
			position: 'end',
			layout: LAYOUT,
			commitItemsStep,
		});

		expect(added).toBe(0);
		expect(ids(store)).toEqual([1, 2]);
		expect(commitItemsStep).not.toHaveBeenCalled();
	});

	it('changes nothing when the route fails', async () => {
		const store = openStore();
		const before = store.getState().items.items;
		const commitItemsStep = jest.fn();
		fetchGalleryItemRows.mockRejectedValueOnce(new Error('forbidden'));

		await expect(
			addAttachmentsToPreviewCatalog({
				store,
				galleryId: GALLERY_ID,
				attachmentIds: [83],
				position: 'end',
				layout: LAYOUT,
				commitItemsStep,
			})
		).rejects.toThrow('forbidden');
		expect(store.getState().items.items).toBe(before);
		expect(commitItemsStep).not.toHaveBeenCalled();
	});
});

describe('replacing attachments', () => {
	it('shows the new image at the old position and writes nothing', async () => {
		const store = openStore();
		const commitItemsStep = jest.fn();

		const replaced = await replaceAttachmentsInPreviewCatalog({
			store,
			galleryId: GALLERY_ID,
			replacements: [{ storeIndex: 1, attachmentId: 84 }],
			layout: LAYOUT,
			commitItemsStep,
		});

		expect(replaced).toBe(1);
		expect(ids(store)).toEqual([1, 84]);
		const row = asGalleryItemList(store.getState().items.items)[1];
		expect(row.title).toBe('Image 84');
		expect(row.src).toBe('https://example.test/84.jpg');
		expect(galleryUploadApi.galleryUploadPost).not.toHaveBeenCalled();
	});

	it('keeps from the old row what replace kept before', async () => {
		const store = openStore();

		await replaceAttachmentsInPreviewCatalog({
			store,
			galleryId: GALLERY_ID,
			replacements: [{ storeIndex: 0, attachmentId: 84 }],
			layout: LAYOUT,
			commitItemsStep: jest.fn(),
		});

		// The new row's own fields win (as the stored replace wrote them);
		// position stays.
		const row = asGalleryItemList(store.getState().items.items)[0];
		expect(row.id).toBe('84');
		expect(row.width).toBe(3);
		expect(row.gridX).toBe('');
	});

	it('is one history step that Undo restores', async () => {
		const store = openStore();
		const commitItemsStep = jest.fn();

		await replaceAttachmentsInPreviewCatalog({
			store,
			galleryId: GALLERY_ID,
			replacements: [
				{ storeIndex: 0, attachmentId: 83 },
				{ storeIndex: 1, attachmentId: 84 },
			],
			layout: LAYOUT,
			commitItemsStep,
		});

		expect(commitItemsStep).toHaveBeenCalledTimes(1);
		const { label, change } = commitItemsStep.mock.calls[0][0];
		expect(label).toBe('Replace images');
		const undone = applyGalleryItemHistoryOp(
			asGalleryItemList(store.getState().items.items),
			{ direction: 'undo', change }
		);
		expect(undone.map((row) => Number(row.id))).toEqual([1, 2]);
		expect(undone[0].title).toBe('Alps');
	});

	it('leaves a tile alone when it changed while the route answered', async () => {
		const store = openStore();
		let answer;
		fetchGalleryItemRows.mockImplementationOnce(
			(galleryId, attachmentIds) =>
				new Promise((resolve) => {
					answer = () => resolve(attachmentIds.map(entryFor));
				})
		);

		const pending = replaceAttachmentsInPreviewCatalog({
			store,
			galleryId: GALLERY_ID,
			replacements: [{ storeIndex: 0, attachmentId: 83 }],
			layout: LAYOUT,
			commitItemsStep: jest.fn(),
		});
		const { commitPreviewCatalog } = jest.requireActual(
			'gallery-shared/utils/commitPreviewCatalog'
		);
		commitPreviewCatalog(
			store,
			asGalleryItemList(store.getState().items.items).slice(1)
		);
		answer();

		expect(await pending).toBe(0);
		expect(ids(store)).toEqual([2]);
	});

	it('changes nothing when the route fails', async () => {
		const store = openStore();
		const before = store.getState().items.items;
		fetchGalleryItemRows.mockRejectedValueOnce(new Error('forbidden'));

		await expect(
			replaceAttachmentsInPreviewCatalog({
				store,
				galleryId: GALLERY_ID,
				replacements: [{ storeIndex: 0, attachmentId: 83 }],
				layout: LAYOUT,
				commitItemsStep: jest.fn(),
			})
		).rejects.toThrow('forbidden');
		expect(store.getState().items.items).toBe(before);
	});
});

/**
 * A video row as the Video extension builds it in the browser
 * (`buildVideoTemplateRow`): no attachment, a poster URL.
 *
 * @param {number} n Template number.
 * @return {Object} Row.
 */
function videoRow(n) {
	return {
		id: `video_template_${n}`,
		video_template: '1',
		video_url: `https://youtu.be/v${n}`,
		video_thumbnail: `https://example.test/poster-${n}.jpg`,
		thumbnail: `https://example.test/poster-${n}.jpg`,
		full: `https://example.test/poster-${n}.jpg`,
		title: `Video ${n}`,
		width: 2,
		height: 2,
	};
}

describe('adding rows an extension built', () => {
	it('puts them at the insert position, ready to show, and writes nothing', () => {
		const store = openStore();

		const added = addBuiltItemsToPreviewCatalog({
			store,
			items: [videoRow(0), videoRow(1)],
			position: 'end',
			label: 'Add videos',
			commitItemsStep: jest.fn(),
		});

		expect(added).toBe(2);
		const catalog = asGalleryItemList(store.getState().items.items);
		expect(catalog.map((row) => String(row.id))).toEqual([
			'1',
			'2',
			'video_template_0',
			'video_template_1',
		]);
		expect(catalog[2].src).toBe('https://example.test/poster-0.jpg');
		expect(catalog[2].video_url).toBe('https://youtu.be/v0');
		expect(galleryUploadApi.galleryUploadPost).not.toHaveBeenCalled();
		expect(galleryUploadApi.saveMergedGalleryItems).not.toHaveBeenCalled();
	});

	it('is one history step under the given label that Undo takes back', () => {
		const store = openStore();
		const commitItemsStep = jest.fn();

		addBuiltItemsToPreviewCatalog({
			store,
			items: [videoRow(0)],
			position: 'start',
			label: 'Add video',
			commitItemsStep,
		});

		expect(commitItemsStep).toHaveBeenCalledTimes(1);
		const { label, change } = commitItemsStep.mock.calls[0][0];
		expect(label).toBe('Add video');
		expect(ids(store)[1]).toBe(1);
		const undone = applyGalleryItemHistoryOp(
			asGalleryItemList(store.getState().items.items),
			{ direction: 'undo', change }
		);
		expect(undone.map((row) => Number(row.id))).toEqual([1, 2]);
	});

	it('skips an image already in the gallery and adds nothing for an empty list', () => {
		const store = openStore();
		const commitItemsStep = jest.fn();

		expect(
			addBuiltItemsToPreviewCatalog({
				store,
				items: [{ id: 2, title: 'Porsche again' }],
				position: 'end',
				label: 'Add image',
				commitItemsStep,
			})
		).toBe(0);
		expect(
			addBuiltItemsToPreviewCatalog({
				store,
				items: [],
				position: 'end',
				label: 'Add image',
				commitItemsStep,
			})
		).toBe(0);
		expect(ids(store)).toEqual([1, 2]);
		expect(commitItemsStep).not.toHaveBeenCalled();
	});
});
