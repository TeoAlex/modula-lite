/* @jest-environment jsdom */

/**
 * Seam: the recovery copy of an editor save session (spec "Explicit Save",
 * testing seam 2, through the controller and the session's public interface).
 * What is asserted is what the browser holds (read back through the recovery
 * copy store) and what the editor shows: the offer, the restored state and
 * the save state. Parts are fakes registered with a real session.
 */

import { createEditorSaveSession } from '../save-status/editorSaveSession';
import { createRecoveryCopyController } from './recoveryCopyController';
import { readRecoveryCopy, writeRecoveryCopy } from './recoveryCopyStore';

const ORDER = ['items', 'settings'];
const DELAY = 1000;

const gallery = {
	site: 'https://example.test/',
	user: 7,
	documentType: 'gallery',
	documentId: 42,
};

/**
 * A part whose value is its state: unsaved while it differs from the saved
 * value. Its save stores what it sent and reports the server's new marker.
 *
 * @param {string}   key
 * @param {Function} onSaved Called with the marker the write returned.
 */
function valuePart(key, onSaved) {
	const part = {
		key,
		value: 'saved',
		saved: 'saved',
		failNext: false,
		gate: null,
		marker: 'm1',
		hasUnsavedChanges: () => part.value !== part.saved,
		getRecoverySnapshot: () => ({ value: part.value }),
		restoreRecoverySnapshot: (snapshot) => {
			part.value = snapshot.value;
		},
		save: async () => {
			const sent = part.value;
			if (part.gate) {
				await part.gate;
			}
			if (part.failNext) {
				part.failNext = false;
				throw new Error('offline');
			}
			part.saved = sent;
			onSaved(`${part.marker}+${key}`);
		},
	};
	return part;
}

/**
 * @param {Object} [options]
 * @param {string} [options.savedState] The document's marker when the editor opens.
 */
function setup({ savedState = 'm1' } = {}) {
	const session = createEditorSaveSession({
		order: ORDER,
		firstSaveOrder: ORDER,
		isFirstSave: () => false,
	});
	let controller = null;
	const onSaved = (marker) => controller.adoptSavedState(marker);
	const items = valuePart('items', onSaved);
	const settings = valuePart('settings', onSaved);
	session.registerPart(items);
	session.registerPart(settings);
	controller = createRecoveryCopyController({
		session,
		identity: gallery,
		savedState,
		delayMs: DELAY,
	});
	controller.start();
	/**
	 * An edit, as a part reports it.
	 *
	 * @param {Object} part
	 * @param {string} value
	 */
	const edit = (part, value) => {
		part.value = value;
		session.notifyChange();
	};
	return { session, controller, items, settings, edit };
}

/** Let the save run's promise callbacks settle. */
async function settle() {
	for (let turn = 0; turn < 20; turn++) {
		await Promise.resolve();
	}
}

const storedCopy = (marker = 'm1') => readRecoveryCopy(gallery, marker);

beforeEach(() => {
	window.localStorage.clear();
	jest.useFakeTimers();
});

afterEach(() => {
	jest.useRealTimers();
});

describe('recovery copy controller', () => {
	it('keeps a copy of the unsaved changes and the marker they were based on, once edits pause', () => {
		const { settings, edit } = setup();

		edit(settings, 'gutter 10');
		edit(settings, 'gutter 20');
		expect(storedCopy()).toBeNull();

		jest.advanceTimersByTime(DELAY);

		expect(storedCopy()).toEqual({
			payload: { settings: { value: 'gutter 20' } },
			savedMarker: 'm1',
			savedElsewhere: false,
		});
	});

	it('does not write while edits keep coming (a drag), only after they stop', () => {
		const { items, edit } = setup();

		for (let move = 0; move < 10; move++) {
			edit(items, `cell ${move}`);
			jest.advanceTimersByTime(DELAY / 2);
			expect(storedCopy()).toBeNull();
		}
		jest.advanceTimersByTime(DELAY);

		expect(storedCopy().payload).toEqual({ items: { value: 'cell 9' } });
	});

	it('removes the copy after a save that stored everything', async () => {
		const { session, settings, edit } = setup();
		edit(settings, 'gutter 20');
		jest.advanceTimersByTime(DELAY);

		await session.save();
		await settle();

		expect(storedCopy()).toBeNull();
		expect(storedCopy('m1+settings')).toBeNull();
	});

	it('keeps what is still unsaved after a failed save, based on the marker of what was stored', async () => {
		const { session, items, settings, edit } = setup();
		edit(items, 'cell 2');
		edit(settings, 'gutter 20');
		jest.advanceTimersByTime(DELAY);
		settings.failNext = true;

		await session.save();
		await settle();

		expect(session.getStatus()).toBe('error');
		expect(storedCopy('m1+items')).toEqual({
			payload: { settings: { value: 'gutter 20' } },
			savedMarker: 'm1+items',
			savedElsewhere: false,
		});
	});

	it('keeps an edit made while the save ran', async () => {
		const { session, settings, edit } = setup();
		edit(settings, 'gutter 20');
		let release;
		settings.gate = new Promise((resolve) => {
			release = resolve;
		});

		const saving = session.save();
		edit(settings, 'gutter 30');
		release();
		await saving;
		await settle();

		expect(storedCopy('m1+settings').payload).toEqual({
			settings: { value: 'gutter 30' },
		});
	});

	it('removes the copy when the edits are undone back to the saved state', () => {
		const { settings, edit } = setup();
		edit(settings, 'gutter 20');
		jest.advanceTimersByTime(DELAY);

		edit(settings, 'saved');
		jest.advanceTimersByTime(DELAY);

		expect(storedCopy()).toBeNull();
	});

	it('writes what is pending at once when asked to flush (the page is hidden)', () => {
		const { controller, settings, edit } = setup();
		edit(settings, 'gutter 20');

		controller.flush();

		expect(storedCopy().payload).toEqual({
			settings: { value: 'gutter 20' },
		});
	});

	it('keeps editing and saving when the browser refuses the copy', async () => {
		const { session, settings, edit } = setup();
		const setItem = jest
			.spyOn(window.Storage.prototype, 'setItem')
			.mockImplementation(() => {
				throw new DOMException('full', 'QuotaExceededError');
			});

		edit(settings, 'gutter 20');
		expect(() => jest.advanceTimersByTime(DELAY)).not.toThrow();
		expect(session.getStatus()).toBe('unsaved');
		await session.save();
		expect(session.getStatus()).toBe('saved');
		setItem.mockRestore();
	});
});

describe('recovery copy controller: reopening with a copy', () => {
	it('offers the copy and restores nothing until asked', () => {
		writeRecoveryCopy(gallery, {
			payload: { settings: { value: 'gutter 20' } },
			savedMarker: 'm1',
		});

		const { controller, session, settings } = setup();

		expect(controller.getOffer()).toEqual({ savedElsewhere: false });
		expect(settings.value).toBe('saved');
		expect(session.getStatus()).toBe('saved');
	});

	it('restores the copy as unsaved changes and keeps it', () => {
		writeRecoveryCopy(gallery, {
			payload: { settings: { value: 'gutter 20' } },
			savedMarker: 'm1',
		});
		const { controller, session, settings } = setup();

		controller.restore();

		expect(controller.getOffer()).toBeNull();
		expect(settings.value).toBe('gutter 20');
		expect(session.getStatus()).toBe('unsaved');
		jest.advanceTimersByTime(DELAY);
		expect(storedCopy().payload).toEqual({
			settings: { value: 'gutter 20' },
		});
	});

	it('removes the copy on Discard and leaves the saved state', () => {
		writeRecoveryCopy(gallery, {
			payload: { settings: { value: 'gutter 20' } },
			savedMarker: 'm1',
		});
		const { controller, session, settings } = setup();

		controller.discard();

		expect(controller.getOffer()).toBeNull();
		expect(settings.value).toBe('saved');
		expect(session.getStatus()).toBe('saved');
		expect(storedCopy()).toBeNull();
	});

	it('leaves the offer and the copy alone on a change that leaves nothing unsaved', () => {
		writeRecoveryCopy(gallery, {
			payload: { settings: { value: 'gutter 20' } },
			savedMarker: 'm1',
		});
		const { controller, session } = setup();

		session.notifyChange();
		jest.advanceTimersByTime(DELAY * 3);

		expect(controller.getOffer()).toEqual({ savedElsewhere: false });
		expect(storedCopy().payload).toEqual({
			settings: { value: 'gutter 20' },
		});
	});

	it('takes the first edit while the offer shows as Discard: the copy then follows the new edits', () => {
		writeRecoveryCopy(gallery, {
			payload: { settings: { value: 'gutter 20' } },
			savedMarker: 'm1',
		});
		const { controller, items, settings, edit } = setup();

		edit(items, 'cell 2');

		expect(controller.getOffer()).toBeNull();
		expect(settings.value).toBe('saved');
		jest.advanceTimersByTime(DELAY);
		expect(storedCopy().payload).toEqual({ items: { value: 'cell 2' } });
	});

	it('takes a Save while the offer shows as Discard: the old copy is gone after the save', async () => {
		writeRecoveryCopy(gallery, {
			payload: { settings: { value: 'gutter 20' } },
			savedMarker: 'm1',
		});
		const { controller, session, items } = setup();
		// Unsaved before the controller heard of it (no change reported).
		items.value = 'cell 2';

		const saved = session.save();
		expect(controller.getOffer()).toBeNull();
		await saved;
		await settle();

		expect(session.getStatus()).toBe('saved');
		expect(storedCopy('m1+items')).toBeNull();
		expect(storedCopy()).toBeNull();
	});

	it('warns when the document was saved elsewhere since the copy was made', () => {
		writeRecoveryCopy(gallery, {
			payload: { settings: { value: 'gutter 20' } },
			savedMarker: 'm1',
		});

		const { controller } = setup({ savedState: 'm2' });

		expect(controller.getOffer()).toEqual({ savedElsewhere: true });
	});

	it('offers a never-saved document its copy without the warning', () => {
		writeRecoveryCopy(gallery, {
			payload: { settings: { value: 'gutter 20' } },
			savedMarker: null,
		});

		const { controller } = setup({ savedState: null });

		expect(controller.getOffer()).toEqual({ savedElsewhere: false });
	});

	it('tells subscribers when the offer is answered', () => {
		writeRecoveryCopy(gallery, {
			payload: { settings: { value: 'gutter 20' } },
			savedMarker: 'm1',
		});
		const { controller } = setup();
		const listener = jest.fn();
		controller.subscribe(listener);

		controller.discard();

		expect(listener).toHaveBeenCalledTimes(1);
	});
});
