/*
 * Seam: the extension point for an immediate action from inside the gallery
 * editor (explicit-save ticket 12, decisions 25 and 26: Pro Instagram import
 * and content galleries). With unsaved changes the action waits for "Save and
 * continue"; the editor never saves on its own; after the action's write the
 * editor takes the stored gallery as saved state.
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import apiFetch from '@wordpress/api-fetch';
import {
	EditorSaveSessionProvider,
	useEditorSavePart,
} from 'editor-shell/save-status/EditorSaveSessionContext';
import { readRecoveryCopy } from 'editor-shell/recovery/recoveryCopyStore';
import { useImmediateGalleryAction } from './useImmediateGalleryAction';

jest.mock('@wordpress/api-fetch', () => jest.fn());
// The public shell entry also exports every component; these are the pieces the hook uses.
jest.mock('editor-shell', () => ({
	...jest.requireActual('editor-shell/save-status/EditorSaveSessionContext'),
	...jest.requireActual('editor-shell/recovery/EditorRecoveryCopy'),
}));
window.IS_REACT_ACT_ENVIRONMENT = true;

const GALLERY_ID = 7;
const identity = {
	site: 'https://example.test/',
	user: 1,
	documentType: 'gallery',
	documentId: GALLERY_ID,
};

async function settle() {
	await act(async () => {
		await new Promise((resolve) => setTimeout(resolve, 10));
	});
}

/**
 * An editor with one fake part (`settings`) whose unsaved state and save the
 * test drives, and a dialog that renders the hook's notice.
 *
 * @param {Object}  [options]
 * @param {boolean} [options.neverSaved] The gallery is a new auto-draft; its first save stores it.
 * @return {Object} Editor handle.
 */
function openEditor({ neverSaved = false } = {}) {
	const handle = {
		unsaved: false,
		neverSaved,
		saveResult: () => Promise.resolve(),
		saves: 0,
	};
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false } },
	});
	function FakeSettingsPart() {
		handle.notifyChange = useEditorSavePart({
			key: 'settings',
			hasUnsavedChanges: () => handle.unsaved,
			save: async () => {
				handle.saves += 1;
				await handle.saveResult();
				handle.unsaved = false;
				handle.neverSaved = false;
			},
			// Like the post fields: every first save stores it.
			saveOnFirstSave: true,
			getRecoverySnapshot: () => ({ edited: true }),
			restoreRecoverySnapshot: () => {},
		});
		return null;
	}
	function Dialog() {
		handle.action = useImmediateGalleryAction(GALLERY_ID);
		return handle.action.notice;
	}
	const container = document.createElement('div');
	document.body.appendChild(container);
	const root = createRoot(container);
	act(() => {
		root.render(
			createElement(
				QueryClientProvider,
				{ client: queryClient },
				createElement(
					EditorSaveSessionProvider,
					{
						order: ['settings'],
						firstSaveOrder: ['settings'],
						isFirstSave: () => handle.neverSaved,
						recovery: { identity, savedState: 'm1' },
					},
					createElement(FakeSettingsPart),
					createElement(Dialog)
				)
			)
		);
	});
	handle.container = container;
	handle.edit = () =>
		act(() => {
			handle.unsaved = true;
			handle.notifyChange();
		});
	handle.button = (name) =>
		Array.from(container.querySelectorAll('button')).find(
			(button) => button.textContent === name
		);
	handle.click = async (name) => {
		await act(async () => handle.button(name).click());
		await settle();
	};
	handle.close = () => {
		act(() => root.unmount());
		container.remove();
		queryClient.clear();
	};
	return handle;
}

describe('an immediate action from inside the gallery editor', () => {
	beforeEach(() => {
		window.localStorage.clear();
	});

	afterEach(() => {
		apiFetch.mockReset();
	});

	it('starts at once when nothing is unsaved', () => {
		const editor = openEditor();
		const action = jest.fn();

		act(() => editor.action.run(action));

		expect(action).toHaveBeenCalledTimes(1);
		expect(editor.container.textContent).toBe('');
		editor.close();
	});

	it('with unsaved changes it waits and asks to save first; nothing is saved on its own', async () => {
		const editor = openEditor();
		editor.edit();
		const action = jest.fn();

		act(() => editor.action.run(action));
		await settle();

		expect(action).not.toHaveBeenCalled();
		expect(editor.saves).toBe(0);
		expect(editor.button('Save and continue')).toBeTruthy();
		editor.close();
	});

	it('"Save and continue" saves, then starts the action once', async () => {
		const editor = openEditor();
		editor.edit();
		const action = jest.fn();
		act(() => editor.action.run(action));

		await editor.click('Save and continue');

		expect(editor.saves).toBe(1);
		expect(action).toHaveBeenCalledTimes(1);
		expect(editor.button('Save and continue')).toBeUndefined();
		editor.close();
	});

	it('a failed save does not start the action and keeps the offer', async () => {
		const editor = openEditor();
		editor.edit();
		editor.saveResult = () =>
			Promise.reject(new Error('Server unavailable'));
		const action = jest.fn();
		act(() => editor.action.run(action));

		await editor.click('Save and continue');

		expect(action).not.toHaveBeenCalled();
		expect(editor.button('Save and continue')).toBeTruthy();
		expect(editor.container.textContent).toContain('Server unavailable');
		editor.close();
	});

	it('on a never-saved gallery without edits it waits for the first save', async () => {
		const editor = openEditor({ neverSaved: true });
		const action = jest.fn();

		act(() => editor.action.run(action));
		await settle();
		expect(action).not.toHaveBeenCalled();
		expect(editor.saves).toBe(0);

		await editor.click('Save and continue');

		expect(editor.saves).toBe(1);
		expect(action).toHaveBeenCalledTimes(1);
		editor.close();
	});

	it('Cancel drops the waiting action', async () => {
		const editor = openEditor();
		editor.edit();
		const action = jest.fn();
		act(() => editor.action.run(action));

		await editor.click('Cancel');

		expect(editor.button('Save and continue')).toBeUndefined();
		expect(action).not.toHaveBeenCalled();
		expect(editor.saves).toBe(0);
		editor.close();
	});

	it('after the write, the stored gallery is the saved state: a later copy is not "saved elsewhere"', async () => {
		const editor = openEditor();
		apiFetch.mockResolvedValue({ items: [], savedState: 'm2' });

		await act(async () => editor.action.adoptStoredGallery());
		editor.edit();
		act(() => window.dispatchEvent(new Event('pagehide')));

		expect(apiFetch).toHaveBeenCalledWith({
			path: `modula/v2/gallery/${GALLERY_ID}/bootstrap?context=settings_editor`,
		});
		expect(readRecoveryCopy(identity, 'm2')).toMatchObject({
			savedMarker: 'm2',
			savedElsewhere: false,
		});
		editor.close();
	});
});
