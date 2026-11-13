/**
 * Seam: the editor save session, through its one interface with fake parts.
 * Covers spec "Save contract": order, first-save order, skipping, failure,
 * Retry and edits made while a save runs.
 */

import { createEditorSaveSession } from './editorSaveSession';

const ORDER = ['items', 'settings', 'post-fields'];
const FIRST_SAVE_ORDER = ['post-fields', 'items', 'settings'];

/**
 * A part as an editor would register it: a successful save adopts the state it
 * sent as the baseline, so an edit made while its request is open stays
 * unsaved. `sent` records every save request in the order the session made them.
 *
 * @param {string}   key
 * @param {string[]} sent
 * @param {Object}   [options]
 * @param {boolean}  [options.dirty] Starts with unsaved changes.
 */
function fakePart(key, sent, { dirty = false } = {}) {
	const part = {
		key,
		revision: dirty ? 1 : 0,
		savedRevision: 0,
		failNext: null,
		gate: null,
		hasUnsavedChanges: () => part.revision !== part.savedRevision,
		edit() {
			part.revision += 1;
		},
		/**
		 * Hold the next save request open until the returned function is called.
		 *
		 * @return {Function} Lets the held save answer.
		 */
		hold() {
			let release;
			part.gate = new Promise((resolve) => {
				release = resolve;
			});
			return release;
		},
		save: async () => {
			sent.push(key);
			const sentRevision = part.revision;
			if (part.gate) {
				const gate = part.gate;
				part.gate = null;
				await gate;
			}
			if (part.failNext) {
				const error = part.failNext;
				part.failNext = null;
				throw error;
			}
			part.savedRevision = sentRevision;
		},
	};
	return part;
}

/**
 * Let pending promise callbacks run until `condition` holds.
 *
 * @param {Function} condition
 */
async function waitFor(condition) {
	for (let turn = 0; turn < 20 && !condition(); turn++) {
		await Promise.resolve();
	}
	expect(condition()).toBe(true);
}

/**
 * @param {Object}   [options]
 * @param {string[]} [options.dirty]     Keys that start with unsaved changes.
 * @param {boolean}  [options.firstSave] Whether the document was never saved.
 */
function setup({ dirty = [], firstSave = false } = {}) {
	const sent = [];
	const session = createEditorSaveSession({
		order: ORDER,
		firstSaveOrder: FIRST_SAVE_ORDER,
		isFirstSave: () => firstSave,
	});
	const parts = {};
	for (const key of ORDER) {
		parts[key] = fakePart(key, sent, { dirty: dirty.includes(key) });
		session.registerPart(parts[key]);
	}
	return { session, parts, sent };
}

describe('editor save session', () => {
	it('saves only the parts with unsaved changes, in the registered order', async () => {
		const { session, sent } = setup({ dirty: ['post-fields', 'items'] });

		await session.save();

		expect(sent).toEqual(['items', 'post-fields']);
	});

	it('uses the first-save order when the editor says the document was never saved', async () => {
		const { session, sent } = setup({
			dirty: ORDER,
			firstSave: true,
		});

		await session.save();

		expect(sent).toEqual(['post-fields', 'items', 'settings']);
	});

	it('saves a part that opts in on every first save, even when only another part changed', async () => {
		let firstSave = true;
		const sent = [];
		const session = createEditorSaveSession({
			order: ORDER,
			firstSaveOrder: FIRST_SAVE_ORDER,
			isFirstSave: () => firstSave,
		});
		const items = fakePart('items', sent, { dirty: true });
		const postFields = fakePart('post-fields', sent);
		postFields.saveOnFirstSave = true;
		const realSave = postFields.save;
		postFields.save = async () => {
			await realSave();
			firstSave = false;
		};
		session.registerPart(items);
		session.registerPart(postFields);

		// A clean opted-in part alone gives nothing to save.
		items.savedRevision = items.revision;
		session.notifyChange();
		expect(session.hasUnsavedChanges()).toBe(false);
		await session.save();
		expect(sent).toEqual([]);

		items.edit();
		await session.save();
		expect(sent).toEqual(['post-fields', 'items']);

		// The editor now reports a saved document: the normal order, clean parts skipped.
		items.edit();
		await session.save();
		expect(sent).toEqual(['post-fields', 'items', 'items']);
	});

	it('asks each part once per change, however often the status is read', () => {
		const { session, parts } = setup();
		const asked = jest.spyOn(parts.settings, 'hasUnsavedChanges');

		parts.settings.edit();
		session.notifyChange();
		for (let read = 0; read < 5; read++) {
			session.getStatus();
			session.hasUnsavedChanges();
		}

		expect(asked).toHaveBeenCalledTimes(1);
		expect(session.getStatus()).toBe('unsaved');
	});

	it('stores a never-saved document without unsaved changes when asked to ensure it is saved', async () => {
		let firstSave = true;
		const sent = [];
		const session = createEditorSaveSession({
			order: ORDER,
			firstSaveOrder: FIRST_SAVE_ORDER,
			isFirstSave: () => firstSave,
		});
		const items = fakePart('items', sent);
		const postFields = fakePart('post-fields', sent);
		postFields.saveOnFirstSave = true;
		const realSave = postFields.save;
		postFields.save = async () => {
			await realSave();
			firstSave = false;
		};
		session.registerPart(items);
		session.registerPart(postFields);
		expect(session.isNeverSaved()).toBe(true);

		await expect(session.ensureSaved()).resolves.toBe('saved');

		expect(sent).toEqual(['post-fields']);
		expect(session.isNeverSaved()).toBe(false);
		// A saved document with nothing unsaved: nothing to send.
		await session.ensureSaved();
		expect(sent).toEqual(['post-fields']);
	});

	it('asks again on Retry whether the document was never saved', async () => {
		const sent = [];
		const session = createEditorSaveSession({
			order: ORDER,
			firstSaveOrder: FIRST_SAVE_ORDER,
			isFirstSave: () => true,
		});
		const items = fakePart('items', sent, { dirty: true });
		const postFields = fakePart('post-fields', sent);
		postFields.saveOnFirstSave = true;
		postFields.failNext = new Error('offline');
		session.registerPart(items);
		session.registerPart(postFields);

		await expect(session.save()).resolves.toBe('error');
		expect(sent).toEqual(['post-fields']);

		await expect(session.retry()).resolves.toBe('saved');
		expect(sent).toEqual(['post-fields', 'post-fields', 'items']);
	});

	it('uses the registered order for every part of a saved document', async () => {
		const { session, sent } = setup({ dirty: ORDER });

		await session.save();

		expect(sent).toEqual(['items', 'settings', 'post-fields']);
	});

	it('sends nothing and stays saved when no part has unsaved changes', async () => {
		const { session, sent } = setup();

		expect(session.getStatus()).toBe('saved');
		await expect(session.save()).resolves.toBe('saved');

		expect(sent).toEqual([]);
		expect(session.getStatus()).toBe('saved');
	});

	it('is unsaved with unsaved changes, saving from the first request to the last response, then saved', async () => {
		const { session, parts } = setup({ dirty: ['items', 'settings'] });
		expect(session.getStatus()).toBe('unsaved');

		const release = parts.settings.hold();
		const run = session.save();
		expect(session.getStatus()).toBe('saving');
		await Promise.resolve();
		expect(session.getStatus()).toBe('saving');

		release();
		await expect(run).resolves.toBe('saved');
		expect(session.getStatus()).toBe('saved');
	});

	describe.each([
		['a saved document', false, ORDER],
		['a first save', true, FIRST_SAVE_ORDER],
	])('when a part fails in %s', (_name, firstSave, runOrder) => {
		it.each(runOrder.map((key, index) => [key, index]))(
			'stops at %s, is error and keeps it and the parts after it unsaved',
			async (failingKey, index) => {
				const { session, parts, sent } = setup({
					dirty: ORDER,
					firstSave,
				});
				const failure = new Error(`${failingKey} failed`);
				parts[failingKey].failNext = failure;

				await expect(session.save()).resolves.toBe('error');

				expect(sent).toEqual(runOrder.slice(0, index + 1));
				expect(session.getStatus()).toBe('error');
				expect(session.getError()).toEqual({
					key: failingKey,
					error: failure,
				});
				const stillUnsaved = runOrder.filter((key) =>
					parts[key].hasUnsavedChanges()
				);
				expect(stillUnsaved).toEqual(runOrder.slice(index));
			}
		);

		it.each(runOrder.map((key, index) => [key, index]))(
			'after a failure at %s, retry sends only that part and the ones after it',
			async (failingKey, index) => {
				const { session, parts, sent } = setup({
					dirty: ORDER,
					firstSave,
				});
				parts[failingKey].failNext = new Error('Request failed');
				await session.save();
				sent.length = 0;

				await expect(session.retry()).resolves.toBe('saved');

				expect(sent).toEqual(runOrder.slice(index));
				expect(session.getStatus()).toBe('saved');
				expect(session.getError()).toBeNull();
			}
		);
	});

	it('retry leaves a part edited after the failure, ahead of it, for the next save', async () => {
		const { session, parts, sent } = setup({ dirty: ORDER });
		parts.settings.failNext = new Error('Settings failed');
		await session.save();
		parts.items.edit();
		sent.length = 0;

		await expect(session.retry()).resolves.toBe('unsaved');

		expect(sent).toEqual(['settings', 'post-fields']);
		expect(parts.items.hasUnsavedChanges()).toBe(true);
	});

	it('retry fails again at the same part and stays error', async () => {
		const { session, parts, sent } = setup({ dirty: ORDER });
		parts.settings.failNext = new Error('First');
		await session.save();
		const second = new Error('Second');
		parts.settings.failNext = second;
		sent.length = 0;

		await expect(session.retry()).resolves.toBe('error');

		expect(sent).toEqual(['settings']);
		expect(session.getError()).toEqual({ key: 'settings', error: second });
	});

	it('a save or retry during a running save waits for it instead of starting another run', async () => {
		const { session, parts, sent } = setup({
			dirty: ['items', 'settings'],
		});
		const release = parts.items.hold();

		const first = session.save();
		const second = session.save();
		const third = session.retry();
		release();

		await expect(Promise.all([first, second, third])).resolves.toEqual([
			'saved',
			'saved',
			'saved',
		]);
		expect(sent).toEqual(['items', 'settings']);
	});

	it.each([
		['the part being saved', ['items', 'settings'], 'settings'],
		['a part already saved in this run', ['items', 'settings'], 'items'],
		['a part skipped with nothing to save', ['settings'], 'items'],
	])(
		'is unsaved, not saved, after a run during which %s gained changes',
		async (_name, dirty, editedKey) => {
			const { session, parts, sent } = setup({ dirty });
			const release = parts.settings.hold();
			const run = session.save();
			await waitFor(() => sent.includes('settings'));

			parts[editedKey].edit();
			release();

			await expect(run).resolves.toBe('unsaved');
			expect(session.getStatus()).toBe('unsaved');
			expect(parts[editedKey].hasUnsavedChanges()).toBe(true);
		}
	);

	it('tells subscribers each time the status changes, until they unsubscribe', async () => {
		const { session, parts } = setup();
		const seen = [];
		const unsubscribe = session.subscribe(() =>
			seen.push(session.getStatus())
		);

		parts.items.edit();
		session.notifyChange();
		session.notifyChange();
		parts.settings.failNext = new Error('Settings failed');
		parts.settings.edit();
		session.notifyChange();
		await session.save();
		await session.retry();
		unsubscribe();
		parts.items.edit();
		session.notifyChange();

		expect(seen).toEqual(['unsaved', 'saving', 'error', 'saving', 'saved']);
	});

	it('neither saves nor counts a part after it unregisters', async () => {
		const sent = [];
		const session = createEditorSaveSession({
			order: ORDER,
			firstSaveOrder: FIRST_SAVE_ORDER,
			isFirstSave: () => false,
		});
		const unregister = session.registerPart(
			fakePart('items', sent, { dirty: true })
		);
		expect(session.getStatus()).toBe('unsaved');

		unregister();
		expect(session.getStatus()).toBe('saved');
		await session.save();
		expect(sent).toEqual([]);

		session.registerPart(fakePart('items', sent, { dirty: true }));
		await session.save();
		expect(sent).toEqual(['items']);
	});

	it('rejects a part whose key is not in the order', () => {
		const { session } = setup();

		expect(() =>
			session.registerPart(fakePart('template', [], { dirty: true }))
		).toThrow('template');
	});

	it('rejects a second part under a key that is already registered', () => {
		const { session } = setup();

		expect(() => session.registerPart(fakePart('items', []))).toThrow(
			'items'
		);
	});

	it('rejects a first-save order that does not list the same parts as the order', () => {
		expect(() =>
			createEditorSaveSession({
				order: ORDER,
				firstSaveOrder: ['post-fields', 'items'],
				isFirstSave: () => false,
			})
		).toThrow();
		expect(() =>
			createEditorSaveSession({
				order: ORDER,
				firstSaveOrder: ['post-fields', 'items', 'items'],
				isFirstSave: () => false,
			})
		).toThrow();
	});

	it('retry without a failed save sends nothing', async () => {
		const { session, sent } = setup({ dirty: ['items'] });

		await expect(session.retry()).resolves.toBe('unsaved');

		expect(sent).toEqual([]);
	});

	it('fails the part whose unsaved-changes check throws, stops there, and Retry starts from it', async () => {
		const { session, parts, sent } = setup({
			dirty: ['items', 'settings', 'post-fields'],
		});
		const healthyCheck = parts.settings.hasUnsavedChanges;
		const broken = new Error('cannot compare');
		parts.settings.hasUnsavedChanges = () => {
			throw broken;
		};

		await expect(session.save()).resolves.toBe('error');

		expect(sent).toEqual(['items']);
		expect(session.getError()).toEqual({ key: 'settings', error: broken });
		expect(session.hasUnsavedChanges()).toBe(true);

		parts.settings.hasUnsavedChanges = healthyCheck;
		await expect(session.retry()).resolves.toBe('saved');
		expect(sent).toEqual(['items', 'settings', 'post-fields']);
	});

	it('says whether any part has unsaved changes, also after a failed save', async () => {
		const { session, parts } = setup({ dirty: ['settings'] });
		expect(session.hasUnsavedChanges()).toBe(true);

		parts.settings.failNext = new Error('offline');
		await session.save();
		expect(session.getStatus()).toBe('error');
		expect(session.hasUnsavedChanges()).toBe(true);

		// Undoing back to the saved state leaves nothing to save; the failure still shows.
		parts.settings.revision = parts.settings.savedRevision;
		session.notifyChange();
		expect(session.hasUnsavedChanges()).toBe(false);
		expect(session.getStatus()).toBe('error');
	});

	it('tells subscribers when unsaved changes come or go while the status stays error', async () => {
		const { session, parts } = setup({ dirty: ['settings'] });
		parts.settings.failNext = new Error('offline');
		await session.save();
		const listener = jest.fn();
		session.subscribe(listener);

		parts.settings.revision = parts.settings.savedRevision;
		session.notifyChange();

		expect(listener).toHaveBeenCalledTimes(1);
	});
});

/**
 * A part that can put its unsaved state in a recovery copy and restore it
 * through its normal change path (restoring is an edit).
 *
 * @param {string}   key
 * @param {string[]} sent
 */
function recoverablePart(key, sent) {
	const part = fakePart(key, sent);
	part.value = 'saved';
	part.getRecoverySnapshot = () => ({ value: part.value });
	part.restoreRecoverySnapshot = (snapshot) => {
		part.value = snapshot.value;
		part.edit();
	};
	return part;
}

describe('editor save session: recovery snapshot', () => {
	function recoverySetup() {
		const sent = [];
		const session = createEditorSaveSession({
			order: ORDER,
			firstSaveOrder: FIRST_SAVE_ORDER,
			isFirstSave: () => false,
		});
		return { session, sent };
	}

	it('holds the unsaved state of each part that has unsaved changes, and nothing when all are saved', () => {
		const { session, sent } = recoverySetup();
		const items = recoverablePart('items', sent);
		const settings = recoverablePart('settings', sent);
		session.registerPart(items);
		session.registerPart(settings);
		session.registerPart(fakePart('post-fields', sent, { dirty: true }));

		expect(session.getRecoverySnapshot()).toEqual(null);

		settings.value = 'gutter 20';
		settings.edit();

		// Post fields are unsaved but cannot be recovered: they are left out.
		expect(session.getRecoverySnapshot()).toEqual({
			settings: { value: 'gutter 20' },
		});
	});

	it('restores each part through its restore, which leaves unsaved changes to save', async () => {
		const { session, sent } = recoverySetup();
		const settings = recoverablePart('settings', sent);
		session.registerPart(settings);

		session.restoreRecoverySnapshot({ settings: { value: 'gutter 20' } });

		expect(settings.value).toBe('gutter 20');
		expect(session.getStatus()).toBe('unsaved');
		await session.save();
		expect(sent).toEqual(['settings']);
	});

	it('restores a part that registers later, and keeps its state in the snapshot until then', () => {
		const { session, sent } = recoverySetup();
		session.registerPart(recoverablePart('settings', sent));

		session.restoreRecoverySnapshot({ items: { value: 'moved tile' } });
		expect(session.getRecoverySnapshot()).toEqual({
			items: { value: 'moved tile' },
		});

		const items = recoverablePart('items', sent);
		session.registerPart(items);

		expect(items.value).toBe('moved tile');
		expect(session.hasUnsavedChanges()).toBe(true);
		expect(session.getRecoverySnapshot()).toEqual({
			items: { value: 'moved tile' },
		});
	});

	it('ignores parts the editor does not have and a snapshot that is not an object', () => {
		const { session, sent } = recoverySetup();
		const settings = recoverablePart('settings', sent);
		session.registerPart(settings);

		session.restoreRecoverySnapshot({ members: { value: 'x' } });
		session.restoreRecoverySnapshot('corrupt');

		expect(settings.value).toBe('saved');
		expect(session.getRecoverySnapshot()).toEqual(null);
	});

	it('tells change subscribers about every change a part reports', () => {
		const { session, sent } = recoverySetup();
		const settings = recoverablePart('settings', sent);
		session.registerPart(settings);
		const listener = jest.fn();
		session.subscribeChanges(listener);

		settings.edit();
		session.notifyChange();
		settings.edit();
		session.notifyChange();

		expect(listener).toHaveBeenCalledTimes(2);
	});
});
