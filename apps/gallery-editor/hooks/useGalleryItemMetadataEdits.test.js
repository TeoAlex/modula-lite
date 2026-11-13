/*
 * Seam: the Image panel's item metadata edits (explicit-save ticket 05). An
 * edit changes the preview store, so the canvas shows it at once, and sends
 * nothing: the editor save stores it with the items.
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import apiFetch from '@wordpress/api-fetch';
import { createPreviewStore } from 'gallery-shared/utils/previewStoreFactory';
import { useImageMetadataForm } from '../form/useImageMetadataForm';
import { setGalleryPreviewReduxStore } from '../utils/previewReduxStoreRef';
import { usePreviewReduxStoreItems } from './usePreviewReduxStoreItems';
import { useGalleryItemMetadataEdits } from './useGalleryItemMetadataEdits';

// The public entry also exports every component; these are the pieces the hook uses.
jest.mock('gallery-shared/preview', () => ({
	...jest.requireActual('gallery-shared/utils/galleryItemIdentity'),
	...jest.requireActual('gallery-shared/utils/embeddedGalleryItemKinds'),
	...jest.requireActual('gallery-shared/utils/previewStoreFactory'),
	...jest.requireActual('gallery-shared/utils/commitPreviewCatalog'),
	...jest.requireActual('gallery-shared/video/videoGalleryModel'),
}));
// Any request fails the test: an item metadata edit writes nothing.
jest.mock('@wordpress/api-fetch', () =>
	jest.fn(() => {
		throw new Error('unexpected request');
	})
);
jest.mock('./useModulaSettingsEditorConfig', () => ({
	useModulaSettingsEditorConfig: () => ({
		isPro: true,
		extensionEntitlements: {
			'modula-video': { available: true, enabled: true },
			'modula-exif': { available: true, enabled: true },
		},
	}),
}));
const mockSettingsForm = {
	state: {
		values: { exif: { enableExif: true }, filters: { filters: [] } },
	},
	setFieldValue: jest.fn((path, value) => {
		mockSettingsForm.state.values.filters.filters = value;
	}),
};
jest.mock('../form/GallerySettingsFormContext', () => ({
	useGallerySettingsFormBundle: () => ({ form: mockSettingsForm }),
}));
window.IS_REACT_ACT_ENVIRONMENT = true;

const ATTACHMENT_ID = 42;
const STORED_ROW = Object.freeze({
	id: ATTACHMENT_ID,
	title: 'Old title',
	alt: 'Old alt',
	description: 'Old caption',
	caption: 'Old caption',
	link: '',
	target: 0,
	filters: '',
});

/**
 * Open the Image panel on the first tile. The attachment's media data is
 * already cached unless `media` is null, so opening sends no request either.
 *
 * @param {{ media?: Object|null, row?: Object }} [options] Cached media REST object; stored row overrides.
 * @return {Object} Panel handle.
 */
function openPanel({ media = {}, row = {} } = {}) {
	const store = createPreviewStore({
		bootstrap: {
			items: [
				{ ...STORED_ROW, ...row },
				{ ...STORED_ROW, id: 43, title: 'Other' },
				// The same attachment again (a duplicate tile).
				{ ...STORED_ROW, ...row },
			],
			metadata: {},
		},
		groupedSettings: { general: { type: 'masonry' } },
		previewViewport: 'desktop',
	});
	setGalleryPreviewReduxStore(store);
	const queryClient = new QueryClient();
	if (media) {
		queryClient.setQueryData(['wp', 'v2', 'media', ATTACHMENT_ID], {
			id: ATTACHMENT_ID,
			title: { raw: 'Old title' },
			alt_text: 'Old alt',
			caption: { raw: 'Old caption' },
			...media,
		});
	}
	jest.spyOn(queryClient, 'refetchQueries');
	jest.spyOn(queryClient, 'invalidateQueries');
	const handle = { store, queryClient };
	function Probe() {
		const items = usePreviewReduxStoreItems(true);
		const item = items[0] || null;
		const { form } = useImageMetadataForm(
			Boolean(item),
			0,
			item,
			ATTACHMENT_ID
		);
		handle.form = form;
		handle.edits = useGalleryItemMetadataEdits({
			storeIndex: 0,
			attachmentId: ATTACHMENT_ID,
			form,
			enabled: Boolean(item),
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
	handle.rows = () => store.getState().items.items;
	handle.type = (name, value) =>
		act(() => {
			handle.form.setFieldValue(name, value);
		});
	handle.waitPastOldAutosave = () =>
		act(() => {
			jest.advanceTimersByTime(5000);
		});
	handle.close = () => {
		act(() => root.unmount());
		setGalleryPreviewReduxStore(null);
		queryClient.clear();
	};
	return handle;
}

describe('item metadata edits in the Image panel', () => {
	beforeEach(() => {
		jest.useFakeTimers();
		apiFetch.mockClear();
		mockSettingsForm.setFieldValue.mockClear();
		mockSettingsForm.state.values.filters.filters = [];
	});
	afterEach(() => {
		jest.useRealTimers();
	});

	it('shows title, alt and caption in the preview at once, on every tile of that attachment, and sends nothing', () => {
		const panel = openPanel();
		panel.type('title', 'New title');
		expect(panel.rows()[0].title).toBe('New title');

		panel.type('alt', 'New alt');
		panel.type('description', '<em>New</em> caption');
		const [edited, other, duplicate] = panel.rows();
		expect(edited).toMatchObject({
			title: 'New title',
			alt: 'New alt',
			description: '<em>New</em> caption',
			caption: '<em>New</em> caption',
		});
		// Attachment text is the attachment's: the duplicate tile follows it.
		expect(duplicate).toMatchObject({
			title: 'New title',
			alt: 'New alt',
			description: '<em>New</em> caption',
		});
		expect(other.title).toBe('Other');

		panel.waitPastOldAutosave();
		expect(apiFetch).not.toHaveBeenCalled();
		panel.close();
	});

	it('a cleared caption is cleared on the tile, not kept from the cached copy', () => {
		const panel = openPanel();
		panel.type('description', '');
		expect(panel.rows()[0]).toMatchObject({ description: '', caption: '' });
		expect(panel.rows()[2]).toMatchObject({ description: '', caption: '' });
		panel.close();
	});

	it('link, filters, video and EXIF change only the edited tile; filters join the gallery list; nothing is refetched', () => {
		const panel = openPanel();
		panel.type('link', 'https://example.com');
		panel.type('target', '1');
		panel.type('filters', 'Nature');
		panel.type('video_url', 'https://www.youtube.com/watch?v=abc123');
		panel.type('loop_video', 'on');
		panel.type('exif_camera', 'Nikon');

		const [edited, , duplicate] = panel.rows();
		expect(edited).toMatchObject({
			link: 'https://example.com',
			target: 1,
			filters: 'Nature',
			video_url: 'https://www.youtube.com/watch?v=abc123',
			videoUrl: 'https://www.youtube.com/watch?v=abc123',
			loop_video: 'on',
			exif_camera: 'Nikon',
		});
		expect(duplicate.link).toBe('');
		expect(duplicate.video_url).toBeUndefined();
		expect(mockSettingsForm.setFieldValue).toHaveBeenCalledWith(
			['filters', 'filters'],
			expect.arrayContaining(['Nature'])
		);

		panel.waitPastOldAutosave();
		expect(apiFetch).not.toHaveBeenCalled();
		expect(panel.queryClient.refetchQueries).not.toHaveBeenCalled();
		expect(panel.queryClient.invalidateQueries).not.toHaveBeenCalled();
		panel.close();
	});

	it('opening the panel changes nothing, even when the media data answers later with text the tile lacks', async () => {
		let answerMedia;
		apiFetch.mockImplementationOnce(
			() =>
				new Promise((resolve) => {
					answerMedia = resolve;
				})
		);
		const panel = openPanel({ row: { title: '' }, media: null });
		const before = panel.rows();
		await act(async () => {
			answerMedia({
				id: ATTACHMENT_ID,
				title: { raw: 'Library title' },
				alt_text: 'Old alt',
				caption: { raw: 'Old caption' },
			});
			// React Query notifies observers on a timer after the promise settles.
			for (let i = 0; i < 5; i++) {
				await Promise.resolve();
				jest.advanceTimersByTime(10);
			}
		});
		expect(panel.form.state.values.title).toBe('Library title');
		panel.waitPastOldAutosave();
		expect(panel.rows()).toBe(before);
		// The media read is the only request.
		expect(apiFetch).toHaveBeenCalledTimes(1);
		panel.close();
	});

	it('editing back to the stored text leaves the tile as stored', () => {
		const panel = openPanel();
		const stored = panel.rows()[0];
		panel.type('title', 'New title');
		panel.type('title', 'Old title');
		expect(panel.rows()[0]).toEqual(stored);
		panel.close();
	});
});
