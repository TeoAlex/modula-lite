/*
 * Seam: the gallery settings part of the editor save session (explicit-save
 * ticket 02). Settings edits stay unsaved changes until Save; Save sends one
 * settings PATCH with the changed fields; the server's normalized values are
 * adopted without dropping an edit made while the request was open.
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
	useEditorSaveSession,
} from 'editor-shell/save-status/EditorSaveSessionContext';
import {
	GALLERY_SAVE_ORDER,
	GALLERY_FIRST_SAVE_ORDER,
} from '../constants/gallerySaveParts';
import { useGallerySettingsForm } from './useGallerySettingsForm';
import { EditorRecoveryNotice } from 'editor-shell/recovery/EditorRecoveryCopy';
import {
	readRecoveryCopy,
	writeRecoveryCopy,
} from 'editor-shell/recovery/recoveryCopyStore';
import { useGallerySettingsSavePart } from './useGallerySettingsSavePart';
import { applyGroupedSettingsAsUnsavedChange } from './applyGroupedSettingsAsUnsavedChange';

jest.mock('@wordpress/api-fetch', () => jest.fn());
// The public preview entry also exports the preview store and components; these are the settings rules.
jest.mock('gallery-shared/preview', () => ({
	...jest.requireActual('gallery-shared/utils/getLayoutPolicy'),
	...jest.requireActual('gallery-shared/constants/galleryLayoutDefaults'),
	...jest.requireActual('gallery-shared/utils/uniformGridColumns'),
}));
// The public shell entry also exports every component; these are the pieces the form uses.
jest.mock('editor-shell', () => ({
	...jest.requireActual('editor-shell/save-status/EditorSaveSessionContext'),
	...jest.requireActual('editor-shell/recovery/EditorRecoveryCopy'),
	...jest.requireActual('editor-shell/history/editorHistoryStack'),
}));
window.IS_REACT_ACT_ENVIRONMENT = true;

const GALLERY_ID = 7;
const STORED = Object.freeze({
	general: { type: 'grid' },
	layout: { gutter: 10 },
});
/** The server's answer after storing a gutter of 24. */
const STORED_GUTTER_24 = Object.freeze({
	general: { type: 'grid' },
	layout: { gutter: 24 },
});

/**
 * Let React Query and the session settle.
 */
async function settle() {
	await act(async () => {
		// React Query notifies observers on a timeout, not a microtask.
		await new Promise((resolve) => setTimeout(resolve, 10));
	});
}

/**
 * Open the editor's settings over a stored gallery. Each PATCH waits until the
 * test answers it with `answer(serverBody)` or `fail(error)`.
 *
 * @param {Object} [options]
 * @param {Object} [options.recovery] The editor's recovery copy options.
 * @return {Object} Editor handle.
 */
function openEditor({ recovery = null } = {}) {
	const requests = [];
	apiFetch.mockImplementation(
		(options) =>
			new Promise((resolve, reject) => {
				requests.push({ ...options, resolve, reject });
			})
	);
	const queryClient = new QueryClient({
		defaultOptions: { mutations: { retry: false } },
	});
	const handle = { requests };
	function Probe() {
		const bundle = useGallerySettingsForm(STORED, GALLERY_ID);
		useGallerySettingsSavePart(bundle);
		handle.form = bundle.form;
		handle.bundle = bundle;
		handle.reconcileDerivedSettings = bundle.reconcileDerivedSettings;
		handle.session = useEditorSaveSession();
		return null;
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
						order: GALLERY_SAVE_ORDER,
						firstSaveOrder: GALLERY_FIRST_SAVE_ORDER,
						isFirstSave: () => false,
						recovery,
					},
					createElement(Probe),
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
	handle.edit = (name, value) =>
		act(() => {
			handle.form.setFieldValue(name, value);
		});
	handle.save = () => {
		let run;
		act(() => {
			run = handle.session.save();
		});
		return run;
	};
	handle.answer = async (body) => {
		await act(async () => {
			requests.at(-1).resolve(body);
		});
		await settle();
	};
	handle.close = () => {
		act(() => root.unmount());
		container.remove();
		queryClient.clear();
	};
	return handle;
}

describe('gallery settings save part', () => {
	afterEach(() => {
		apiFetch.mockReset();
	});

	it('keeps a changed setting unsaved and sends nothing until Save', async () => {
		const editor = openEditor();
		expect(editor.session.status).toBe('saved');
		expect(editor.session.hasUnsavedChanges).toBe(false);

		editor.edit('layout.gutter', 24);
		await settle();

		expect(editor.session.status).toBe('unsaved');
		expect(editor.form.state.values.layout.gutter).toBe(24);
		expect(editor.requests).toHaveLength(0);
		editor.close();
	});

	it('works out the changed fields once per form state', async () => {
		const editor = openEditor();
		editor.edit('layout.gutter', 24);
		await settle();

		const pending = editor.bundle.getPendingSettingsPatch();
		expect(pending).toEqual({ layout: { gutter: 24 } });
		expect(editor.bundle.getPendingSettingsPatch()).toBe(pending);

		editor.edit('layout.gutter', 30);
		expect(editor.bundle.getPendingSettingsPatch()).toEqual({
			layout: { gutter: 30 },
		});
		editor.close();
	});

	it('Save sends one settings PATCH with only the changed fields, then reads saved', async () => {
		const editor = openEditor();
		editor.edit('layout.gutter', 24);

		const run = editor.save();
		await settle();
		expect(editor.session.status).toBe('saving');
		expect(editor.requests).toHaveLength(1);
		expect(editor.requests[0]).toMatchObject({
			path: `modula/v2/gallery/${GALLERY_ID}/settings`,
			method: 'PATCH',
			data: { layout: { gutter: 24 } },
		});

		await editor.answer(STORED_GUTTER_24);
		await expect(run).resolves.toBe('saved');
		expect(editor.session.status).toBe('saved');
		editor.close();
	});

	it('adopts the server normalization and keeps an edit made during the save unsaved', async () => {
		const editor = openEditor();
		editor.edit('layout.gutter', '24');
		const run = editor.save();
		await settle();

		editor.edit('general.type', 'custom-grid');
		// The server normalizes the gutter it was sent as text to a number.
		await editor.answer(STORED_GUTTER_24);
		await expect(run).resolves.toBe('unsaved');

		expect(editor.form.state.values.layout.gutter).toBe(24);
		expect(editor.form.state.values.general.type).toBe('custom-grid');
		expect(editor.session.status).toBe('unsaved');

		editor.save();
		await settle();
		expect(editor.requests).toHaveLength(2);
		expect(editor.requests[1].data).toEqual({
			general: { type: 'custom-grid' },
		});
		editor.close();
	});

	it('returning a setting to its saved value leaves nothing unsaved, before and after a save', async () => {
		const editor = openEditor();
		editor.edit('layout.gutter', 24);
		await settle();
		editor.edit('layout.gutter', 10);
		await settle();
		expect(editor.session.status).toBe('saved');

		editor.edit('layout.gutter', 24);
		editor.save();
		await settle();
		await editor.answer(STORED_GUTTER_24);
		editor.edit('layout.gutter', 10);
		await settle();
		expect(editor.session.status).toBe('unsaved');
		editor.edit('layout.gutter', 24);
		await settle();
		expect(editor.session.status).toBe('saved');
		editor.close();
	});

	it('an invalid value fails the save with its message and sends nothing', async () => {
		const editor = openEditor();
		editor.edit('general.type', 'not-a-gallery-type');

		const run = editor.save();
		await settle();
		await expect(run).resolves.toBe('error');

		expect(editor.requests).toHaveLength(0);
		expect(editor.session.errorMessage).toMatch(/^general\.type: /);
		expect(editor.session.hasUnsavedChanges).toBe(true);
		editor.close();
	});

	it('a normalization derived on open (Freeform placements) is not an unsaved change', async () => {
		const editor = openEditor();
		const placements = [{ id: '1:0', x: 0, y: 0, w: 8, h: 6, z: 1 }];
		act(() =>
			editor.reconcileDerivedSettings('freeform.placements', placements)
		);
		await settle();
		expect(editor.form.state.values.freeform.placements).toEqual(
			placements
		);
		expect(editor.session.status).toBe('saved');
		expect(editor.session.hasUnsavedChanges).toBe(false);

		// A later edit reads unsaved and sends only itself.
		editor.edit('layout.gutter', 24);
		await settle();
		expect(editor.session.status).toBe('unsaved');
		editor.save();
		await settle();
		expect(editor.requests[0].data).toEqual({ layout: { gutter: 24 } });
		editor.close();
	});

	it('a derived normalization of a field with unsaved changes stays unsaved, other fields untouched', async () => {
		const editor = openEditor();
		editor.edit('freeform.placements', [
			{ id: '1:0', x: 2, y: 0, w: 8, h: 6, z: 1 },
		]);
		act(() =>
			editor.reconcileDerivedSettings('freeform.placements', [
				{ id: '1:0', x: 2, y: 0, w: 8, h: 6, z: 1 },
				{ id: '2:0', x: 0, y: 6, w: 8, h: 6, z: 2 },
			])
		);
		await settle();
		expect(editor.session.status).toBe('unsaved');
		editor.save();
		await settle();
		expect(editor.requests[0].data.freeform.placements).toHaveLength(2);
		editor.close();
	});

	it('a failed PATCH keeps the change unsaved and reads error', async () => {
		const editor = openEditor();
		editor.edit('layout.gutter', 24);
		const run = editor.save();
		await settle();

		await act(async () => {
			editor.requests[0].reject(new Error('Server unavailable'));
		});
		await settle();

		await expect(run).resolves.toBe('error');
		expect(editor.session.status).toBe('error');
		expect(editor.session.errorMessage).toBe('Server unavailable');
		expect(editor.session.hasUnsavedChanges).toBe(true);
		editor.close();
	});
});

describe('settings an extension applies (Pro Apply preset)', () => {
	afterEach(() => {
		apiFetch.mockReset();
	});

	const PRESET = {
		general: { type: 'custom-grid' },
		layout: { gutter: 30 },
	};

	it('are one unsaved change and one history step, and nothing is sent', async () => {
		const editor = openEditor();
		const stepsBefore = editor.bundle.undoRedo.undoableCount;

		act(() =>
			applyGroupedSettingsAsUnsavedChange({
				form: editor.form,
				undoRedo: editor.bundle.undoRedo,
				settings: PRESET,
				label: 'Apply preset',
			})
		);
		await settle();

		expect(editor.form.state.values.general.type).toBe('custom-grid');
		expect(editor.form.state.values.layout.gutter).toBe(30);
		expect(editor.session.status).toBe('unsaved');
		expect(editor.requests).toHaveLength(0);
		expect(editor.bundle.undoRedo.undoableCount).toBe(stepsBefore + 1);
		expect(editor.bundle.undoRedo.undoStepLabel).toBe('Apply preset');
		editor.close();
	});

	it('Undo puts the previous settings back and reads saved', async () => {
		const editor = openEditor();
		act(() =>
			applyGroupedSettingsAsUnsavedChange({
				form: editor.form,
				undoRedo: editor.bundle.undoRedo,
				settings: PRESET,
				label: 'Apply preset',
			})
		);
		await settle();

		act(() => editor.bundle.undoRedo.undo());
		await settle();

		expect(editor.form.state.values.general.type).toBe('grid');
		expect(editor.form.state.values.layout.gutter).toBe(10);
		expect(editor.session.status).toBe('saved');
		editor.close();
	});

	it('Save stores the applied settings with one PATCH', async () => {
		const editor = openEditor();
		act(() =>
			applyGroupedSettingsAsUnsavedChange({
				form: editor.form,
				undoRedo: editor.bundle.undoRedo,
				settings: PRESET,
				label: 'Apply preset',
			})
		);
		editor.save();
		await settle();

		expect(editor.requests).toHaveLength(1);
		expect(editor.requests[0].data).toEqual(PRESET);
		editor.close();
	});
});

describe('settings an immediate action stored (Pro proofing lock)', () => {
	afterEach(() => {
		apiFetch.mockReset();
	});

	const LOCKED = { proofing: { imageProofing: true } };

	it('take the stored value as saved: no unsaved change, no history step, nothing sent', async () => {
		const editor = openEditor();
		const stepsBefore = editor.bundle.undoRedo.undoableCount;

		act(() => editor.bundle.adoptStoredSettings(LOCKED));
		await settle();

		expect(editor.form.state.values.proofing.imageProofing).toBe(true);
		expect(editor.session.status).toBe('saved');
		expect(editor.bundle.undoRedo.undoableCount).toBe(stepsBefore);
		expect(editor.requests).toHaveLength(0);
		editor.close();
	});

	it('keep other unsaved changes, and a later Save does not send the stored value', async () => {
		const editor = openEditor();
		editor.edit('layout.gutter', 24);

		act(() => editor.bundle.adoptStoredSettings(LOCKED));
		await settle();
		expect(editor.session.status).toBe('unsaved');

		editor.save();
		await settle();
		expect(editor.requests).toHaveLength(1);
		expect(editor.requests[0].data).toEqual({ layout: { gutter: 24 } });
		editor.close();
	});

	it('an unsaved value of the same field stays the working value, unsaved against the stored one', async () => {
		const editor = openEditor();
		editor.edit('layout.gutter', 24);
		act(() =>
			editor.bundle.adoptStoredSettings({ layout: { gutter: 30 } })
		);
		await settle();

		expect(editor.form.state.values.layout.gutter).toBe(24);
		expect(editor.session.status).toBe('unsaved');
		editor.save();
		await settle();
		expect(editor.requests[0].data).toEqual({ layout: { gutter: 24 } });
		editor.close();
	});
});

describe('gallery settings save part: recovery copy', () => {
	const identity = {
		site: 'https://example.test/',
		user: 1,
		documentType: 'gallery',
		documentId: GALLERY_ID,
	};
	const recovery = { identity, savedState: 'm1' };

	beforeEach(() => {
		window.localStorage.clear();
	});

	afterEach(() => {
		apiFetch.mockReset();
	});

	it('keeps only the changed settings, and after a save that left an edit, the marker that save returned', async () => {
		const editor = openEditor({ recovery });
		editor.edit('layout.gutter', 24);
		act(() => window.dispatchEvent(new Event('pagehide')));
		expect(readRecoveryCopy(identity, 'm1').payload).toEqual({
			settings: { layout: { gutter: 24 } },
		});

		const run = editor.save();
		await settle();
		editor.edit('layout.gutter', 30);
		await editor.answer({ ...STORED_GUTTER_24, savedState: 'm2' });
		await expect(run).resolves.toBe('unsaved');

		// The server's marker is not a setting.
		expect(editor.form.state.values.savedState).toBeUndefined();
		expect(readRecoveryCopy(identity, 'm2')).toEqual({
			payload: { settings: { layout: { gutter: 30 } } },
			savedMarker: 'm2',
			savedElsewhere: false,
		});
		editor.close();
	});

	it('Restore applies the copied settings as unsaved changes, and Save sends them', async () => {
		writeRecoveryCopy(identity, {
			payload: { settings: { layout: { gutter: 30 } } },
			savedMarker: 'm1',
		});
		const editor = openEditor({ recovery });
		expect(editor.form.state.values.layout.gutter).toBe(10);

		editor.clickButton('Restore');
		await settle();

		expect(editor.form.state.values.layout.gutter).toBe(30);
		expect(editor.session.status).toBe('unsaved');
		editor.save();
		await settle();
		expect(editor.requests[0].data).toEqual({ layout: { gutter: 30 } });
		editor.close();
	});

	it('Restore applies only settings the gallery has: unknown groups and keys in the copy are dropped', async () => {
		writeRecoveryCopy(identity, {
			payload: {
				settings: {
					layout: { gutter: 30, injected: '<script>' },
					notAGroup: { anything: 1 },
				},
			},
			savedMarker: 'm1',
		});
		const editor = openEditor({ recovery });

		editor.clickButton('Restore');
		await settle();

		expect(editor.form.state.values.layout.gutter).toBe(30);
		expect(editor.form.state.values.layout).not.toHaveProperty('injected');
		expect(editor.form.state.values).not.toHaveProperty('notAGroup');
		editor.save();
		await settle();
		expect(editor.requests[0].data).toEqual({ layout: { gutter: 30 } });
		editor.close();
	});

	it('an immediate action that stored settings reports its marker, so a later copy is not "saved elsewhere"', async () => {
		const editor = openEditor({ recovery });
		act(() =>
			editor.bundle.adoptStoredSettings(
				{ proofing: { imageProofing: true } },
				{ updated: true, savedState: 'm2' }
			)
		);
		editor.edit('layout.gutter', 24);
		act(() => window.dispatchEvent(new Event('pagehide')));

		expect(readRecoveryCopy(identity, 'm2')).toEqual({
			payload: { settings: { layout: { gutter: 24 } } },
			savedMarker: 'm2',
			savedElsewhere: false,
		});
		editor.close();
	});

	it('ignores copied settings it cannot use', async () => {
		writeRecoveryCopy(identity, {
			payload: { settings: { layout: 'broken' } },
			savedMarker: 'm1',
		});
		const editor = openEditor({ recovery });

		editor.clickButton('Restore');
		await settle();

		expect(editor.form.state.values.layout.gutter).toBe(10);
		expect(editor.session.status).toBe('saved');
		editor.close();
	});
});
