/**
 * Seam: the takeover save-status contract shared by the gallery and Albums editors.
 * Writes report per owner; a failure stays until that owner's write succeeds.
 */

import {
	createSaveStatusState,
	deriveSaveStatus,
	dismissSaveFailures,
	finishWrite,
	queueWrite,
	setOwnerDirty,
	startWrite,
	writeFailed,
	writeSucceeded,
} from './saveStatusModel';

function runWrite(state, owner, outcome) {
	queueWrite(state);
	startWrite(state);
	if (outcome instanceof Error) {
		writeFailed(state, owner, outcome);
	} else {
		writeSucceeded(state, owner);
	}
	finishWrite(state);
}

describe('saveStatusModel', () => {
	it('starts saved, with no save time yet', () => {
		expect(deriveSaveStatus(createSaveStatusState())).toEqual({
			status: 'saved',
			errorMessage: '',
			saveErrorMessage: '',
			savedAt: null,
		});
	});

	it('records when the latest write succeeded, and keeps it on failure', () => {
		const state = createSaveStatusState();
		queueWrite(state);
		startWrite(state);
		writeSucceeded(state, 'settings', 1000);
		finishWrite(state);
		expect(deriveSaveStatus(state).savedAt).toBe(1000);

		runWrite(state, 'title', new Error('Title failed'));
		expect(deriveSaveStatus(state).savedAt).toBe(1000);
	});

	it('reports unsaved while an owner is dirty and saving while a write runs', () => {
		const state = createSaveStatusState();
		setOwnerDirty(state, 'settings', true);
		expect(deriveSaveStatus(state).status).toBe('unsaved');
		queueWrite(state);
		startWrite(state);
		expect(deriveSaveStatus(state).status).toBe('saving');
		setOwnerDirty(state, 'settings', false);
		writeSucceeded(state, 'settings');
		finishWrite(state);
		expect(deriveSaveStatus(state).status).toBe('saved');
	});

	it('reports a queued write as unsaved before it starts', () => {
		const state = createSaveStatusState();
		queueWrite(state);
		expect(deriveSaveStatus(state).status).toBe('unsaved');
	});

	it('shows a failed write as an error with its message', () => {
		const state = createSaveStatusState();
		runWrite(state, 'members', new Error('Members failed'));
		expect(deriveSaveStatus(state)).toEqual({
			status: 'error',
			errorMessage: 'Members failed',
			saveErrorMessage: 'Members failed',
			savedAt: null,
		});
	});

	it('recovers a failure when the same owner later saves', () => {
		const state = createSaveStatusState();
		runWrite(state, 'members', new Error('Members failed'));
		runWrite(state, 'members');
		expect(deriveSaveStatus(state).status).toBe('saved');
	});

	it('keeps a failure when a different owner saves', () => {
		const state = createSaveStatusState();
		runWrite(state, 'members', new Error('Members failed'));
		runWrite(state, 'settings');
		expect(deriveSaveStatus(state)).toMatchObject({
			status: 'error',
			saveErrorMessage: 'Members failed',
		});
	});

	it('waits for newer edits of that owner before clearing its failure', () => {
		const state = createSaveStatusState();
		runWrite(state, 'settings', new Error('Settings failed'));
		setOwnerDirty(state, 'settings', true);
		runWrite(state, 'settings');
		expect(deriveSaveStatus(state).status).toBe('error');
		setOwnerDirty(state, 'settings', false);
		expect(deriveSaveStatus(state).status).toBe('saved');
	});

	it('dismissal hides the notice but keeps the save failure until recovery', () => {
		const state = createSaveStatusState();
		runWrite(state, 'members', new Error('Members failed'));
		dismissSaveFailures(state);
		expect(deriveSaveStatus(state)).toEqual({
			status: 'error',
			errorMessage: '',
			saveErrorMessage: 'Members failed',
			savedAt: null,
		});
		runWrite(state, 'members');
		expect(deriveSaveStatus(state).status).toBe('saved');
	});

	it('shows a new failure after an earlier one was dismissed', () => {
		const state = createSaveStatusState();
		runWrite(state, 'members', new Error('Members failed'));
		dismissSaveFailures(state);
		runWrite(state, 'title', new Error('Title failed'));
		expect(deriveSaveStatus(state).errorMessage).toBe('Title failed');
	});

	it('uses a non-Error rejection as the message', () => {
		const state = createSaveStatusState();
		queueWrite(state);
		startWrite(state);
		writeFailed(state, 'status', 'offline');
		finishWrite(state);
		expect(deriveSaveStatus(state).saveErrorMessage).toBe('offline');
	});
});
