/*
 * Seam: the preview items persist coordinator and the Custom Grid editor's
 * gesture-cancel signature, when a slow save meets a held resize (ticket 75).
 * Like the editor layout, the test writes the store only when the gesture is
 * released; RGL buffers the live size until then. A save response recreates
 * the gallery config with the same values, as the bootstrap hydration does.
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import {
	buildCustomGridEditorSections,
	customGridGestureLayoutSignature,
} from 'gallery-shared/utils/customGridEditorSections';
import { saveMergedGalleryItems } from '../../api/galleryUploadApi';
import { usePreviewPersistCoordinator } from './usePreviewPersistCoordinator';
import { PREVIEW_PERSIST_MIN_INTERVAL_MS } from './previewPersistConstants';

// The public preview entry also exports React components; these are its item helpers.
jest.mock('gallery-shared/preview', () => ({
	...jest.requireActual('gallery-shared/utils/galleryItemIdentity'),
	...jest.requireActual('gallery-shared/utils/embeddedGalleryItemKinds'),
	getItemVideoUrl: () => '',
}));
jest.mock('editor-shell', () => {
	const saveStatus = {
		runPersistTask: (task) => task(),
		setDirty: () => {},
	};
	return { useTakeoverSaveStatus: () => saveStatus };
});
jest.mock('@tanstack/react-query', () => {
	const queryClient = {};
	return { useQueryClient: () => queryClient };
});
jest.mock('../../utils/patchBootstrapQueryItems', () => ({
	patchBootstrapQueryItems: () => {},
}));
jest.mock('../../api/galleryUploadApi', () => ({
	saveMergedGalleryItems: jest.fn(),
}));

window.IS_REACT_ACT_ENVIRONMENT = true;

const GRID_WIDTH = 1200;
// A new object each call, the way a save response's hydration recreates it.
const freshConfig = () => ({ type: 'custom-grid', columns: 12, gutter: 8 });
const lockedFirstTile = [
	{ id: 1, gridX: 0, gridY: 0, width: 4, height: 3, gridLocked: 1 },
	{ id: 2, gridX: 4, gridY: 0, width: 4, height: 3, gridLocked: 0 },
	{ id: 3, gridX: 8, gridY: 0, width: 4, height: 3, gridLocked: 0 },
];

function withFirstTile(items, patch) {
	return items.map((item, index) =>
		0 === index ? { ...item, ...patch } : item
	);
}

/**
 * The signature the editor layout compares before cancelling a gesture.
 *
 * @param {Object[]} items         Store items, one page.
 * @param {Object}   galleryConfig Gallery config.
 * @param {number}   [width]       Grid width (px).
 * @param {boolean}  [editable]    Whether tiles can be dragged and resized.
 * @return {string} Gesture layout signature.
 */
function gestureSignature(
	items,
	galleryConfig,
	width = GRID_WIDTH,
	editable = true
) {
	return customGridGestureLayoutSignature(
		width,
		editable,
		buildCustomGridEditorSections([items], width, galleryConfig)
	);
}

async function settle() {
	await act(async () => {
		for (let i = 0; i < 10; i++) {
			await Promise.resolve();
		}
	});
}

async function advance(ms) {
	await act(async () => {
		jest.advanceTimersByTime(ms);
	});
	await settle();
}

describe('usePreviewPersistCoordinator with a held Custom Grid gesture', () => {
	let container;
	let root;
	let coordinator;
	let state;
	let saves;

	const storeRef = {
		current: {
			getState: () => state,
		},
	};
	const storeItems = () => state.items.items;
	const writeStore = (items) => {
		state = { items: { items } };
	};

	function Host() {
		coordinator = usePreviewPersistCoordinator({
			galleryId: 7,
			storeRef,
		});
		return null;
	}

	beforeEach(() => {
		jest.useFakeTimers();
		jest.setSystemTime(new Date('2026-10-22T12:00:00Z'));
		writeStore(lockedFirstTile);
		saves = [];
		saveMergedGalleryItems.mockReset();
		saveMergedGalleryItems.mockImplementation(
			(_galleryId, items) =>
				new Promise((resolve) => {
					saves.push({ items, resolve });
				})
		);
		container = document.createElement('div');
		document.body.appendChild(container);
		root = createRoot(container);
		act(() => {
			root.render(createElement(Host));
		});
	});

	afterEach(() => {
		act(() => {
			root.unmount();
		});
		container.remove();
		jest.useRealTimers();
	});

	it('holds a save scheduled before the gesture, then saves the unlock and the resize once', async () => {
		writeStore(withFirstTile(lockedFirstTile, { gridLocked: 0 }));
		coordinator.schedulePersistPreviewItems();
		const release = coordinator.holdScheduledPreviewPersist();
		const signatureAtStart = gestureSignature(storeItems(), freshConfig());

		await advance(PREVIEW_PERSIST_MIN_INTERVAL_MS * 2);
		expect(saves).toHaveLength(0);
		expect(coordinator.isPreviewItemsPersistPending()).toBe(true);
		expect(gestureSignature(storeItems(), freshConfig())).toBe(
			signatureAtStart
		);

		// Release: the layout writes the resized cells, then ends the gesture.
		writeStore(withFirstTile(storeItems(), { width: 6, height: 4 }));
		coordinator.schedulePersistPreviewItems();
		release();
		// Autosave keeps its debounce after a gesture, as outside one.
		await advance(PREVIEW_PERSIST_MIN_INTERVAL_MS - 1);
		expect(saves).toHaveLength(0);
		await advance(1);
		expect(saves).toHaveLength(1);
		expect(saves[0].items[0]).toMatchObject({
			width: 6,
			height: 4,
			gridLocked: 0,
		});

		saves[0].resolve({});
		await advance(PREVIEW_PERSIST_MIN_INTERVAL_MS * 2);
		expect(saves).toHaveLength(1);
		expect(coordinator.isPreviewItemsPersistPending()).toBe(false);
	});

	it('lets a save in flight land mid-gesture without cancelling it, then saves the resize', async () => {
		writeStore(withFirstTile(lockedFirstTile, { gridLocked: 0 }));
		coordinator.schedulePersistPreviewItems();
		await advance(PREVIEW_PERSIST_MIN_INTERVAL_MS);
		expect(saves).toHaveLength(1);

		const release = coordinator.holdScheduledPreviewPersist();
		const signatureAtStart = gestureSignature(storeItems(), freshConfig());
		saves[0].resolve({});
		await settle();
		// The response hydrates a new config object with the same values.
		expect(gestureSignature(storeItems(), freshConfig())).toBe(
			signatureAtStart
		);

		writeStore(withFirstTile(storeItems(), { width: 6, height: 4 }));
		coordinator.schedulePersistPreviewItems();
		release();
		await advance(PREVIEW_PERSIST_MIN_INTERVAL_MS);
		expect(saves).toHaveLength(2);
		expect(saves[1].items[0]).toMatchObject({ width: 6, height: 4 });
	});

	it('keeps a resize released while a save is in flight pending past that save', async () => {
		writeStore(withFirstTile(lockedFirstTile, { gridLocked: 0 }));
		coordinator.schedulePersistPreviewItems();
		await advance(PREVIEW_PERSIST_MIN_INTERVAL_MS);
		const release = coordinator.holdScheduledPreviewPersist();
		writeStore(withFirstTile(storeItems(), { width: 6, height: 4 }));
		coordinator.schedulePersistPreviewItems();
		release();

		saves[0].resolve({});
		await settle();
		// Pending items are what keeps bootstrap hydration from replacing the store.
		expect(coordinator.isPreviewItemsPersistPending()).toBe(true);
		await advance(PREVIEW_PERSIST_MIN_INTERVAL_MS);
		expect(saves).toHaveLength(2);
		expect(saves[1].items[0]).toMatchObject({ width: 6, height: 4 });
	});

	it('cancels a gesture only for a real layout change', () => {
		const signature = gestureSignature(lockedFirstTile, freshConfig());
		const echoed = lockedFirstTile.map((item) => ({ ...item }));
		const reordered = [lockedFirstTile[1], lockedFirstTile[0]];
		const narrower = { ...freshConfig(), columns: 8 };

		expect(gestureSignature(echoed, freshConfig())).toBe(signature);
		expect(gestureSignature(reordered, freshConfig())).not.toBe(signature);
		expect(
			gestureSignature(lockedFirstTile.slice(1), freshConfig())
		).not.toBe(signature);
		expect(gestureSignature(lockedFirstTile, narrower)).not.toBe(signature);
		expect(
			gestureSignature(lockedFirstTile, freshConfig(), GRID_WIDTH - 20)
		).not.toBe(signature);
		expect(
			gestureSignature(lockedFirstTile, freshConfig(), GRID_WIDTH, false)
		).not.toBe(signature);
	});
});
