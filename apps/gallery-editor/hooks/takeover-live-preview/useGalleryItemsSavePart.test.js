/*
 * Seam: the gallery items part of the editor save session (explicit-save
 * ticket 03). Layout, order, lock, sort mode and content block edits change
 * the preview store at once and stay unsaved changes until Save; Save sends
 * the catalog through the existing items endpoint; an edit made while the
 * request is open stays unsaved.
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import { QueryClient } from '@tanstack/react-query';
import {
	EditorSaveSessionProvider,
	useEditorSavePart,
	useEditorSaveSession,
} from 'editor-shell/save-status/EditorSaveSessionContext';
import {
	TakeoverSaveStatusProvider,
	useTakeoverSaveStatus,
} from 'editor-shell/save-status/TakeoverSaveStatusContext';
import {
	createPreviewStore,
	setPreviewGalleryMetadata,
} from 'gallery-shared/utils/previewStoreFactory';
import { commitPreviewCatalog } from 'gallery-shared/utils/commitPreviewCatalog';
import {
	gallerySetSortingMode,
	saveMergedGalleryItems,
} from '../../api/galleryUploadApi';
import {
	GALLERY_SAVE_ORDER,
	GALLERY_FIRST_SAVE_ORDER,
	GALLERY_SAVE_PARTS,
} from '../../constants/gallerySaveParts';
import { applyImageMetadataEditToCatalog } from '../../utils/galleryItemMetadataEdit';
import { getGalleryBootstrapQueryKey } from '../../query/useGalleryBootstrapQuery';
import { removePreviewItemAtStoreIndex } from '../../utils/previewItemsCommit';
import {
	applyItemRemovalOp,
	buildItemRemovalChange,
} from '../../utils/galleryItemRemovalHistory';
import { applyGalleryItemHistoryOp } from '../../utils/galleryItemHistory';
import { EditorRecoveryNotice } from 'editor-shell/recovery/EditorRecoveryCopy';
import {
	readRecoveryCopy,
	writeRecoveryCopy,
} from 'editor-shell/recovery/recoveryCopyStore';
import { useGalleryItemsSavePart } from './useGalleryItemsSavePart';

// The public entries also export every component; these are the pieces the part uses.
jest.mock('gallery-shared/preview', () => ({
	...jest.requireActual('gallery-shared/utils/galleryItemIdentity'),
	...jest.requireActual('gallery-shared/utils/embeddedGalleryItemKinds'),
	...jest.requireActual('gallery-shared/utils/previewStoreFactory'),
	...jest.requireActual('gallery-shared/utils/commitPreviewCatalog'),
	...jest.requireActual('gallery-shared/video/videoGalleryModel'),
	getItemVideoUrl: () => '',
}));
jest.mock('editor-shell', () => ({
	...jest.requireActual('editor-shell/save-status/EditorSaveSessionContext'),
	...jest.requireActual('editor-shell/save-status/TakeoverSaveStatusContext'),
	...jest.requireActual('editor-shell/recovery/EditorRecoveryCopy'),
}));
jest.mock('../../api/galleryUploadApi', () => ({
	saveMergedGalleryItems: jest.fn(),
	gallerySetSortingMode: jest.fn(),
}));
window.IS_REACT_ACT_ENVIRONMENT = true;

const GALLERY_ID = 7;
const STORED_ITEMS = Object.freeze([
	{ id: 1, gridX: 0, gridY: 0, width: 4, height: 3, gridLocked: 0 },
	{ id: 2, gridX: 4, gridY: 0, width: 4, height: 3, gridLocked: 0 },
	{ id: 3, gridX: 8, gridY: 0, width: 4, height: 3, gridLocked: 0 },
]);

async function settle() {
	await act(async () => {
		for (let i = 0; i < 10; i++) {
			await Promise.resolve();
		}
	});
}

/**
 * Each items or sorting request waits until the test answers it.
 *
 * @param {jest.Mock} api      Mocked endpoint.
 * @param {Object[]}  requests Collects `{ args, resolve, reject }`.
 */
function holdRequests(api, requests) {
	api.mockImplementation(
		(...args) =>
			new Promise((resolve, reject) => {
				requests.push({ args, resolve, reject });
			})
	);
}

/**
 * Open the editor over a stored Custom grid gallery.
 *
 * @param {{
 *   sorting?: string,
 *   stored?: Object[],
 *   settingsPart?: { hasUnsavedChanges: () => boolean, save: () => Promise<void> },
 * }} [options] Stored sort mode and catalog; a stand-in settings part.
 * @return {Object} Editor handle.
 */
function openEditor({
	sorting = 'manual',
	stored = STORED_ITEMS,
	settingsPart = null,
	recovery = null,
} = {}) {
	const itemRequests = [];
	const sortingRequests = [];
	holdRequests(saveMergedGalleryItems, itemRequests);
	holdRequests(gallerySetSortingMode, sortingRequests);
	const store = createPreviewStore({
		bootstrap: {
			items: stored.map((row) => ({ ...row })),
			metadata: { gallerySorting: sorting },
		},
		groupedSettings: { general: { type: 'custom-grid' } },
		previewViewport: 'desktop',
	});
	const queryClient = new QueryClient();
	queryClient.setQueryData(getGalleryBootstrapQueryKey(GALLERY_ID), {
		items: stored,
		metadata: { gallerySorting: sorting },
	});
	const handle = {
		store,
		itemRequests,
		sortingRequests,
		queryClient,
		commitItemsStep: jest.fn(),
	};
	function SettingsPart() {
		useEditorSavePart({
			key: GALLERY_SAVE_PARTS.settings,
			...settingsPart,
		});
		return null;
	}
	function Probe() {
		handle.part = useGalleryItemsSavePart({
			galleryId: GALLERY_ID,
			store,
			queryClient,
			commitItemsStep: handle.commitItemsStep,
		});
		handle.session = useEditorSaveSession();
		handle.queue = useTakeoverSaveStatus();
		return null;
	}
	const container = document.createElement('div');
	document.body.appendChild(container);
	const root = createRoot(container);
	act(() => {
		root.render(
			createElement(
				TakeoverSaveStatusProvider,
				null,
				createElement(
					EditorSaveSessionProvider,
					{
						order: GALLERY_SAVE_ORDER,
						firstSaveOrder: GALLERY_FIRST_SAVE_ORDER,
						isFirstSave: () => false,
						recovery,
					},
					createElement(Probe),
					settingsPart ? createElement(SettingsPart) : null,
					recovery ? createElement(EditorRecoveryNotice) : null
				)
			)
		);
	});
	handle.clickButton = (name) =>
		act(() => {
			Array.from(container.querySelectorAll('button'))
				.find((button) => button.textContent === name)
				.click();
		});
	handle.items = () => store.getState().items.items;
	handle.edit = (rows) =>
		act(() => {
			commitPreviewCatalog(store, rows);
		});
	handle.moveFirstTile = (patch) =>
		handle.edit(
			handle
				.items()
				.map((row, i) => (i === 0 ? { ...row, ...patch } : row))
		);
	handle.save = () => {
		let run;
		act(() => {
			run = handle.session.save();
		});
		return run;
	};
	handle.close = () => {
		act(() => root.unmount());
		container.remove();
	};
	return handle;
}

describe('gallery items save part', () => {
	afterEach(() => {
		saveMergedGalleryItems.mockReset();
		gallerySetSortingMode.mockReset();
	});

	it('keeps a Custom grid move unsaved and sends nothing until Save, which sends the catalog once', async () => {
		const editor = openEditor();
		expect(editor.session.status).toBe('saved');

		editor.moveFirstTile({ gridX: 8, gridY: 3 });
		await settle();
		expect(editor.session.status).toBe('unsaved');
		expect(editor.itemRequests).toHaveLength(0);

		const run = editor.save();
		await settle();
		expect(editor.session.status).toBe('saving');
		expect(editor.itemRequests).toHaveLength(1);
		const [galleryId, sent] = editor.itemRequests[0].args;
		expect(galleryId).toBe(GALLERY_ID);
		expect(sent[0]).toMatchObject({ id: 1, gridX: 8, gridY: 3 });
		expect(editor.sortingRequests).toHaveLength(0);

		await act(async () => editor.itemRequests[0].resolve({ ok: true }));
		await expect(run).resolves.toBe('saved');
		expect(editor.session.status).toBe('saved');
		editor.close();
	});

	it('adopts the sent catalog and keeps a move made during the save unsaved', async () => {
		const editor = openEditor();
		editor.moveFirstTile({ gridX: 8, gridY: 3 });
		const run = editor.save();
		await settle();

		editor.moveFirstTile({ width: 6 });
		await act(async () => editor.itemRequests[0].resolve({ ok: true }));
		await expect(run).resolves.toBe('unsaved');
		// The canvas keeps the newer move; the save did not touch the store.
		expect(editor.items()[0]).toMatchObject({ gridX: 8, width: 6 });

		editor.save();
		await settle();
		expect(editor.itemRequests).toHaveLength(2);
		expect(editor.itemRequests[1].args[1][0]).toMatchObject({
			gridX: 8,
			width: 6,
		});
		editor.close();
	});

	it('reads saved again when the catalog returns to the stored one, before and after a save', async () => {
		const editor = openEditor();
		editor.moveFirstTile({ gridLocked: 1 });
		await settle();
		expect(editor.session.status).toBe('unsaved');
		editor.moveFirstTile({ gridLocked: 0 });
		await settle();
		expect(editor.session.status).toBe('saved');

		editor.moveFirstTile({ gridLocked: 1 });
		editor.save();
		await settle();
		await act(async () => editor.itemRequests[0].resolve({ ok: true }));
		await settle();
		// Undo past the save point is unsaved; back to it is saved.
		editor.moveFirstTile({ gridLocked: 0 });
		await settle();
		expect(editor.session.status).toBe('unsaved');
		editor.moveFirstTile({ gridLocked: 1 });
		await settle();
		expect(editor.session.status).toBe('saved');
		editor.close();
	});

	it('a watermark burn shown on a tile (watermarkApplied, cache-busted URLs) is not an unsaved change and is not sent', async () => {
		const editor = openEditor();
		const burned = (row) => ({
			...row,
			watermarkApplied: true,
			url: `https://example.test/${row.id}_w.webp?modula_wm=1`,
			src: `https://example.test/${row.id}_w-300x200.webp?modula_wm=1`,
		});
		editor.edit(editor.items().map(burned));
		await settle();
		expect(editor.session.status).toBe('saved');

		editor.moveFirstTile({ gridX: 8 });
		editor.save();
		await settle();
		const sent = editor.itemRequests[0].args[1][0];
		expect(sent).toMatchObject({ id: 1, gridX: 8 });
		expect(sent).not.toHaveProperty('watermarkApplied');
		expect(sent).not.toHaveProperty('url');
		editor.close();
	});

	it('counts a reorder and a content block edit as unsaved changes', async () => {
		const editor = openEditor();
		const [first, second, third] = editor.items();
		editor.edit([second, first, third]);
		await settle();
		expect(editor.session.status).toBe('unsaved');
		editor.edit([first, second, third]);
		await settle();
		expect(editor.session.status).toBe('saved');

		editor.edit([
			first,
			second,
			third,
			{
				id: 'cb-1',
				embeddedId: 'cb-1',
				itemKind: 'content_block',
				blockBodyHtml: '<p>Hi</p>',
			},
		]);
		editor.save();
		await settle();
		await act(async () => editor.itemRequests[0].resolve({ ok: true }));
		await settle();
		expect(editor.session.status).toBe('saved');

		const withBlock = editor.items();
		editor.edit(
			withBlock.map((row) =>
				row.embeddedId === 'cb-1'
					? { ...row, blockBodyHtml: '<p>Hello</p>' }
					: row
			)
		);
		await settle();
		expect(editor.session.status).toBe('unsaved');
		expect(editor.itemRequests).toHaveLength(1);
		editor.close();
	});

	it('stores only the sort mode when only the sort mode changed', async () => {
		const editor = openEditor();
		act(() =>
			setPreviewGalleryMetadata(editor.store, {
				gallerySorting: 'random',
			})
		);
		await settle();
		expect(editor.session.status).toBe('unsaved');

		const run = editor.save();
		await settle();
		expect(editor.itemRequests).toHaveLength(0);
		expect(editor.sortingRequests).toHaveLength(1);
		expect(editor.sortingRequests[0].args).toEqual([GALLERY_ID, 'random']);
		await act(async () => editor.sortingRequests[0].resolve({ ok: true }));
		await expect(run).resolves.toBe('saved');
		editor.close();
	});

	it('stores the sorted catalog before its sort mode; a failed sort mode is all Retry sends', async () => {
		const editor = openEditor();
		const [first, second, third] = editor.items();
		act(() => {
			commitPreviewCatalog(editor.store, [third, second, first]);
			setPreviewGalleryMetadata(editor.store, {
				gallerySorting: 'titleZA',
			});
		});
		const run = editor.save();
		await settle();
		expect(editor.itemRequests).toHaveLength(1);
		expect(editor.sortingRequests).toHaveLength(0);
		await act(async () => editor.itemRequests[0].resolve({ ok: true }));
		await settle();
		expect(editor.sortingRequests).toHaveLength(1);
		await act(async () =>
			editor.sortingRequests[0].reject(new Error('Sorting failed.'))
		);
		await expect(run).resolves.toBe('error');
		expect(editor.session.errorMessage).toBe('Sorting failed.');

		let retry;
		act(() => {
			retry = editor.session.retry();
		});
		await settle();
		expect(editor.itemRequests).toHaveLength(1);
		expect(editor.sortingRequests).toHaveLength(2);
		await act(async () => editor.sortingRequests[1].resolve({ ok: true }));
		await expect(retry).resolves.toBe('saved');
		editor.close();
	});

	it('keeps a removal unsaved until Save; Undo puts the item back at its position and reads saved', async () => {
		const editor = openEditor();
		const before = editor.items();
		const change = buildItemRemovalChange(before, 1);
		act(() => removePreviewItemAtStoreIndex(editor.store, 1));
		await settle();
		expect(editor.items().map((row) => row.id)).toEqual([1, 3]);
		expect(editor.session.status).toBe('unsaved');
		expect(editor.itemRequests).toHaveLength(0);

		editor.edit(
			applyItemRemovalOp(editor.items(), { direction: 'undo', change })
		);
		await settle();
		expect(editor.items().map((row) => row.id)).toEqual([1, 2, 3]);
		expect(editor.session.status).toBe('saved');

		editor.edit(
			applyItemRemovalOp(editor.items(), { direction: 'redo', change })
		);
		const run = editor.save();
		await settle();
		expect(editor.itemRequests).toHaveLength(1);
		expect(editor.itemRequests[0].args[1].map((row) => row.id)).toEqual([
			1, 3,
		]);
		await act(async () => editor.itemRequests[0].resolve({ ok: true }));
		await expect(run).resolves.toBe('saved');
		editor.close();
	});

	it('counts an added item and a replaced image as unsaved changes, stored by Save', async () => {
		const editor = openEditor();
		const [first, second, third] = editor.items();
		editor.edit([first, second, third, { id: 40, title: 'New' }]);
		await settle();
		expect(editor.session.status).toBe('unsaved');
		editor.edit([first, second, third]);
		await settle();
		expect(editor.session.status).toBe('saved');

		editor.edit([first, { ...second, id: 41 }, third]);
		await settle();
		expect(editor.session.status).toBe('unsaved');
		expect(editor.itemRequests).toHaveLength(0);
		const run = editor.save();
		await settle();
		expect(editor.itemRequests[0].args[1].map((row) => row.id)).toEqual([
			1, 41, 3,
		]);
		await act(async () => editor.itemRequests[0].resolve({ ok: true }));
		await expect(run).resolves.toBe('saved');
		editor.close();
	});

	it('stores unsaved items before a write that still changes items on its own, then reads saved', async () => {
		const editor = openEditor();
		editor.moveFirstTile({ gridX: 8 });
		const removal = jest.fn(() => {
			// The write's own change, e.g. a removal by stored row index.
			commitPreviewCatalog(editor.store, editor.items().slice(1));
		});
		let write;
		act(() => {
			write = editor.queue.runPersistTask(removal, 'item-remove:7:2');
		});
		await settle();
		expect(removal).not.toHaveBeenCalled();
		expect(editor.itemRequests).toHaveLength(1);
		expect(editor.itemRequests[0].args[1][0]).toMatchObject({ gridX: 8 });

		await act(async () => editor.itemRequests[0].resolve({ ok: true }));
		await write;
		expect(removal).toHaveBeenCalledTimes(1);
		await settle();
		expect(editor.items()).toHaveLength(2);
		expect(editor.session.status).toBe('saved');
		const bootstrap = editor.queryClient.getQueryData(
			getGalleryBootstrapQueryKey(GALLERY_ID)
		);
		expect(bootstrap.items.map((row) => row.id)).toEqual([2, 3]);
		editor.close();
	});

	it('does not store unsaved items before a title and status write', async () => {
		const editor = openEditor();
		editor.moveFirstTile({ gridX: 8 });
		const titleWrite = jest.fn(() => Promise.resolve());
		await act(async () => {
			await editor.queue.runPersistTask(titleWrite, 'post-fields');
		});
		expect(titleWrite).toHaveBeenCalledTimes(1);
		expect(editor.itemRequests).toHaveLength(0);
		expect(editor.session.status).toBe('unsaved');
		editor.close();
	});

	it('an Image panel metadata edit is an unsaved change, sends nothing, and Save stores it with the catalog', async () => {
		const editor = openEditor();
		const stored = editor.items();
		editor.edit(
			applyImageMetadataEditToCatalog(
				stored,
				1,
				{
					title: 'Dunes',
					alt: 'Sand dunes',
					description: '<em>At dusk</em>',
					link: 'https://example.com',
				},
				{ filters: false, video: false, exif: false }
			)
		);
		await settle();
		expect(editor.session.status).toBe('unsaved');
		expect(editor.itemRequests).toHaveLength(0);

		const run = editor.save();
		await settle();
		expect(editor.itemRequests).toHaveLength(1);
		expect(editor.itemRequests[0].args[1][1]).toMatchObject({
			id: 2,
			title: 'Dunes',
			alt: 'Sand dunes',
			description: '<em>At dusk</em>',
			link: 'https://example.com',
		});
		await act(async () => editor.itemRequests[0].resolve({ ok: true }));
		await expect(run).resolves.toBe('saved');
		editor.close();
	});

	it('stores a caption cleared in this save with the items before the settings save starts', async () => {
		// The settings write moves row-only captions from the stored rows into
		// an empty Media Library Caption: run first, it would bring the
		// cleared caption back (ADR 0059, spec decision 8).
		const settingsSave = jest.fn(() => Promise.resolve());
		const editor = openEditor({
			stored: [{ id: 1, title: 'Dunes', description: 'Row only' }],
			settingsPart: {
				hasUnsavedChanges: () => settingsSave.mock.calls.length === 0,
				save: settingsSave,
			},
		});
		editor.edit(
			applyImageMetadataEditToCatalog(
				editor.items(),
				0,
				{ description: '' },
				{ filters: false, video: false, exif: false }
			)
		);
		const run = editor.save();
		await settle();
		expect(editor.itemRequests).toHaveLength(1);
		expect(editor.itemRequests[0].args[1][0]).toMatchObject({
			id: 1,
			description: '',
		});
		expect(settingsSave).not.toHaveBeenCalled();

		await act(async () => editor.itemRequests[0].resolve({ ok: true }));
		await expect(run).resolves.toBe('saved');
		expect(settingsSave).toHaveBeenCalledTimes(1);
		editor.close();
	});

	it('a catalog change derived on open (Freeform occurrence ids) is not an unsaved change', async () => {
		const editor = openEditor();
		act(() =>
			editor.part.commitDerivedItems(
				editor.items().map((row) => ({
					...row,
					freeformId: `${row.id}:0`,
				}))
			)
		);
		await settle();
		expect(editor.items()[0].freeformId).toBe('1:0');
		expect(editor.session.status).toBe('saved');
		expect(editor.session.hasUnsavedChanges).toBe(false);
		editor.close();
	});
});

describe('gallery items save part: recovery copy', () => {
	const identity = {
		site: 'https://example.test/',
		user: 1,
		documentType: 'gallery',
		documentId: GALLERY_ID,
	};
	const recovery = { identity, savedState: 'm1' };
	// A row the item-rows route built: shown and unsaved, never stored.
	const ADDED_ROW = { id: 40, title: 'New', gridX: 0, gridY: 3 };

	beforeEach(() => {
		window.localStorage.clear();
	});

	afterEach(() => {
		jest.useRealTimers();
		saveMergedGalleryItems.mockReset();
		gallerySetSortingMode.mockReset();
	});

	it('keeps the unsaved catalog and sort mode in the copy, with a row that was never stored', async () => {
		jest.useFakeTimers();
		const editor = openEditor({ recovery });
		editor.edit([...editor.items(), ADDED_ROW]);
		act(() =>
			setPreviewGalleryMetadata(editor.store, {
				gallerySorting: 'titleZA',
			})
		);
		act(() => jest.advanceTimersByTime(2000));

		const copy = readRecoveryCopy(identity, 'm1');
		expect(copy.payload.items.sortingMode).toBe('titleZA');
		expect(copy.payload.items.catalog.map((row) => row.id)).toEqual([
			1, 2, 3, 40,
		]);
		expect(copy.payload.items.catalog[3]).toMatchObject(ADDED_ROW);
		expect(copy.payload.settings).toBeUndefined();
		editor.close();
	});

	it('Restore shows the copied items as unsaved changes and one history step; Save stores them', async () => {
		writeRecoveryCopy(identity, {
			payload: {
				items: {
					catalog: [{ ...STORED_ITEMS[1] }, ADDED_ROW],
					sortingMode: 'manual',
				},
			},
			savedMarker: 'm1',
		});
		const editor = openEditor({ recovery });
		expect(editor.items().map((row) => row.id)).toEqual([1, 2, 3]);
		expect(editor.session.status).toBe('saved');

		editor.clickButton('Restore');
		await settle();

		expect(editor.items().map((row) => row.id)).toEqual([2, 40]);
		expect(editor.session.status).toBe('unsaved');
		expect(editor.commitItemsStep).toHaveBeenCalledTimes(1);
		const [{ change }] = editor.commitItemsStep.mock.calls[0];

		// Undo of that step is the saved catalog again.
		editor.edit(
			applyGalleryItemHistoryOp(editor.items(), {
				direction: 'undo',
				change,
			})
		);
		await settle();
		expect(editor.session.status).toBe('saved');
		editor.edit(
			applyGalleryItemHistoryOp(editor.items(), {
				direction: 'redo',
				change,
			})
		);

		const run = editor.save();
		await settle();
		expect(editor.itemRequests[0].args[1].map((row) => row.id)).toEqual([
			2, 40,
		]);
		await act(async () => editor.itemRequests[0].resolve({ ok: true }));
		await expect(run).resolves.toBe('saved');
		editor.close();
	});

	it('after a save that left an edit, keeps the copy based on the marker the items write returned', async () => {
		const editor = openEditor({ recovery });
		editor.moveFirstTile({ gridX: 8 });
		const run = editor.save();
		await settle();
		editor.moveFirstTile({ width: 6 });

		await act(async () =>
			editor.itemRequests[0].resolve({ ok: true, savedState: 'm2' })
		);
		await expect(run).resolves.toBe('unsaved');

		const copy = readRecoveryCopy(identity, 'm2');
		expect(copy.savedElsewhere).toBe(false);
		expect(copy.payload.items.catalog[0]).toMatchObject({
			gridX: 8,
			width: 6,
		});
		editor.close();
	});

	it.each([
		['a row without an item identity', [{ id: 1 }, { title: 'no id' }]],
		['a row whose id is not an attachment', [{ id: 1 }, { id: -4 }]],
		['an array as a row', [{ id: 1 }, [2]]],
	])('ignores a copied catalog with %s', async (_label, catalog) => {
		writeRecoveryCopy(identity, {
			payload: { items: { catalog, sortingMode: 'manual' } },
			savedMarker: 'm1',
		});
		const editor = openEditor({ recovery });

		editor.clickButton('Restore');
		await settle();

		expect(editor.items().map((row) => row.id)).toEqual([1, 2, 3]);
		expect(editor.commitItemsStep).not.toHaveBeenCalled();
		editor.close();
	});

	it('ignores a copied catalog with an unknown sort mode', async () => {
		writeRecoveryCopy(identity, {
			payload: { items: { catalog: [{ id: 2 }], sortingMode: 'evil' } },
			savedMarker: 'm1',
		});
		const editor = openEditor({ recovery });

		editor.clickButton('Restore');
		await settle();

		expect(editor.items().map((row) => row.id)).toEqual([1, 2, 3]);
		editor.close();
	});

	it('ignores copied items it cannot use', async () => {
		writeRecoveryCopy(identity, {
			payload: { items: { catalog: 'broken' } },
			savedMarker: 'm1',
		});
		const editor = openEditor({ recovery });

		editor.clickButton('Restore');
		await settle();

		expect(editor.items().map((row) => row.id)).toEqual([1, 2, 3]);
		expect(editor.session.status).toBe('saved');
		expect(editor.commitItemsStep).not.toHaveBeenCalled();
		editor.close();
	});
});
