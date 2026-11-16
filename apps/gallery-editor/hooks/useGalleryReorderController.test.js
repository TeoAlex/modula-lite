/*
 * Seam: the canvas Sort popover and the Reorder dialog under the explicit
 * editor save (ticket 03). Choosing a sort mode or saving a manual order
 * changes the preview store at once and sends no write; the items part of
 * the editor save stores both on Save.
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createPreviewStore } from 'gallery-shared/utils/previewStoreFactory';
import {
	gallerySetSortingMode,
	saveMergedGalleryItems,
} from '../api/galleryUploadApi';
import { fetchAttachmentSortFields } from '../api/wpRestMediaBatchApi';
import { setGalleryPreviewReduxStore } from '../utils/previewReduxStoreRef';
import { readPreviewSortingMode } from '../utils/previewSortingMode';
import {
	useGalleryReorderController,
	useGallerySortMode,
} from './useGalleryReorderController';

jest.mock('gallery-shared/preview', () => ({
	...jest.requireActual('gallery-shared/utils/galleryItemIdentity'),
	...jest.requireActual('gallery-shared/utils/embeddedGalleryItemKinds'),
	...jest.requireActual('gallery-shared/utils/previewStoreFactory'),
	...jest.requireActual('gallery-shared/utils/commitPreviewCatalog'),
	...jest.requireActual('gallery-shared/constants/galleryLayoutDefaults'),
	getItemVideoUrl: () => '',
}));
const mockToast = { show: jest.fn() };
jest.mock('editor-shell', () => ({
	...jest.requireActual('editor-shell/canvas/useReorderDraft'),
	...jest.requireActual('editor-shell/save-status/TakeoverSaveStatusContext'),
	useTakeoverToast: () => mockToast,
}));
jest.mock('../api/galleryUploadApi', () => ({
	gallerySetSortingMode: jest.fn(),
	saveMergedGalleryItems: jest.fn(),
}));
jest.mock('../api/wpRestMediaBatchApi', () => ({
	fetchAttachmentSortFields: jest.fn(),
}));
jest.mock('../hooks/useModulaSettingsEditorConfig', () => ({
	useModulaSettingsEditorConfig: () => ({ isPro: true }),
}));
jest.mock('../context/GalleryItemEditSidebarContext', () => ({
	useGalleryItemEditSidebar: () => null,
}));
window.IS_REACT_ACT_ENVIRONMENT = true;

const GALLERY_ID = 7;
const STORED_ITEMS = [
	{ id: 11, title: 'Beta' },
	{ id: 12, title: 'Alpha' },
	{ id: 13, title: 'Gamma' },
];

async function settle() {
	await act(async () => {
		await new Promise((resolve) => setTimeout(resolve, 10));
	});
}

function openToolbar() {
	const store = createPreviewStore({
		bootstrap: {
			items: STORED_ITEMS.map((row) => ({ ...row })),
			metadata: { gallerySorting: 'manual' },
		},
		groupedSettings: { general: { type: 'grid' } },
		previewViewport: 'desktop',
	});
	setGalleryPreviewReduxStore(store);
	const queryClient = new QueryClient();
	const handle = { store, onClose: jest.fn() };
	function Probe() {
		handle.sort = useGallerySortMode({
			galleryId: GALLERY_ID,
			onManualSorting: () => {},
		});
		handle.reorder = useGalleryReorderController({
			galleryId: GALLERY_ID,
			onClose: handle.onClose,
		});
		return null;
	}
	const root = createRoot(document.createElement('div'));
	act(() => {
		root.render(
			createElement(
				QueryClientProvider,
				{ client: queryClient },
				createElement(Probe)
			)
		);
	});
	handle.ids = () => store.getState().items.items.map((row) => row.id);
	handle.close = () => {
		act(() => root.unmount());
		setGalleryPreviewReduxStore(null);
		queryClient.clear();
	};
	return handle;
}

function expectNoWrites() {
	expect(saveMergedGalleryItems).not.toHaveBeenCalled();
	expect(gallerySetSortingMode).not.toHaveBeenCalled();
}

describe('sort mode and manual order', () => {
	beforeEach(() => {
		jest.clearAllMocks();
		fetchAttachmentSortFields.mockResolvedValue({});
	});

	it('a sort mode sorts the canvas and changes the mode without a write', async () => {
		const toolbar = openToolbar();
		act(() => toolbar.sort.handleSortOptionClick('titleAZ'));
		await settle();

		expect(toolbar.ids()).toEqual([12, 11, 13]);
		expect(readPreviewSortingMode(toolbar.store)).toBe('titleAZ');
		expect(toolbar.sort.currentMode).toBe('titleAZ');
		expectNoWrites();
		toolbar.close();
	});

	it('a sort that cannot read the images says so in the editor and keeps the order and mode', async () => {
		fetchAttachmentSortFields.mockRejectedValue(new Error('Server down'));
		const toolbar = openToolbar();

		act(() => toolbar.sort.handleSortOptionClick('titleAZ'));
		await settle();

		expect(mockToast.show).toHaveBeenCalledWith({
			message: expect.stringContaining('Server down'),
			tone: 'error',
		});
		expect(toolbar.ids()).toEqual([11, 12, 13]);
		expect(readPreviewSortingMode(toolbar.store)).toBe('manual');
		toolbar.close();
	});

	it('a saved manual order reorders the canvas and sets manual sorting without a write', async () => {
		const toolbar = openToolbar();
		act(() =>
			toolbar.reorder.moveOrderKey(
				toolbar.reorder.orderedRows[0].sortKey,
				1
			)
		);
		act(() => toolbar.reorder.applyManualOrder());
		await settle();

		expect(toolbar.ids()).toEqual([12, 11, 13]);
		expect(readPreviewSortingMode(toolbar.store)).toBe('manual');
		expectNoWrites();
		toolbar.close();
	});
});
