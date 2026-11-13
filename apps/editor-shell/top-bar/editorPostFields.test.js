/**
 * Seam: an editor document's post fields (title and status) as a part of the
 * editor save session, through `createEditorPostFields` (ADR 0059). The
 * gallery editor and the Albums editor use the same model.
 */
import { createEditorPostFields } from './editorPostFields';

const CHOICES = [
	{ value: 'publish', label: 'Published' },
	{ value: 'draft', label: 'Draft' },
	{ value: 'private', label: 'Private' },
];

/** A document that was saved before, as the editor config describes it. */
function savedDocument() {
	return createEditorPostFields({
		title: 'Summer',
		status: 'publish',
		statusLabel: 'Published',
		statusChoices: CHOICES,
		firstSave: null,
	});
}

/**
 * A new document: an auto-draft with WordPress's placeholder title.
 *
 * @param {string} [firstSaveStatus] Status its first save stores without edits.
 */
function newDocument(firstSaveStatus = 'publish') {
	return createEditorPostFields({
		title: 'Auto Draft',
		status: 'auto-draft',
		statusLabel: 'Auto Draft',
		statusChoices: CHOICES,
		firstSave: { title: 'Gallery #12', status: firstSaveStatus },
	});
}

/** Records the post writes and answers them. */
function recorder() {
	const sent = [];
	const write = async (request) => {
		sent.push(request);
	};
	return { sent, write };
}

describe('editor post fields', () => {
	it('a never-saved document shows the status its first save stores, with nothing unsaved', () => {
		const fields = newDocument();

		expect(fields.getSnapshot()).toMatchObject({
			title: 'Auto Draft',
			status: 'publish',
			statusLabel: 'Published',
		});
		expect(fields.isNeverSaved()).toBe(true);
		expect(fields.hasUnsavedChanges()).toBe(false);
	});

	it('shows Draft to a user who cannot publish, or for a promote status the menu cannot write', () => {
		expect(newDocument('draft').getSnapshot().status).toBe('draft');
		expect(newDocument('draft').hasUnsavedChanges()).toBe(false);
		expect(newDocument('pending').getSnapshot()).toMatchObject({
			status: 'draft',
			statusLabel: 'Draft',
		});
	});

	it('a rename and a status choice are unsaved changes until saved', async () => {
		const fields = savedDocument();
		const { sent, write } = recorder();

		fields.setTitle('Summer 2026 ');
		fields.commitTitle();
		expect(fields.getSnapshot().title).toBe('Summer 2026');
		expect(fields.hasUnsavedChanges()).toBe(true);

		fields.setStatus('draft', 'Draft');
		expect(fields.getSnapshot()).toMatchObject({
			status: 'draft',
			statusLabel: 'Draft',
		});
		expect(sent).toEqual([]);

		await fields.save(write);

		expect(sent).toEqual([{ title: 'Summer 2026', status: 'draft' }]);
		expect(fields.hasUnsavedChanges()).toBe(false);
	});

	it('sends only what changed on a later save', async () => {
		const fields = savedDocument();
		const { sent, write } = recorder();

		fields.setStatus('private', 'Private');
		await fields.save(write);

		expect(sent).toEqual([{ status: 'private' }]);
	});

	it('an emptied title is not a change and commits back to the saved title', () => {
		const fields = savedDocument();

		fields.setTitle('   ');
		expect(fields.hasUnsavedChanges()).toBe(false);
		fields.commitTitle();

		expect(fields.getSnapshot().title).toBe('Summer');
	});

	it('changing back to the saved values leaves nothing unsaved', () => {
		const fields = savedDocument();

		fields.setStatus('draft', 'Draft');
		fields.setStatus('publish', 'Published');
		fields.setTitle('Other');
		fields.setTitle('Summer');

		expect(fields.hasUnsavedChanges()).toBe(false);
	});

	it('ignores a status the editor menu cannot write', () => {
		const fields = savedDocument();

		fields.setStatus('trash', 'Trash');

		expect(fields.getSnapshot().status).toBe('publish');
		expect(fields.hasUnsavedChanges()).toBe(false);
	});

	it('the first save writes title and status even when neither changed, with the fallback title', async () => {
		const fields = newDocument();
		const { sent, write } = recorder();

		await fields.save(write);

		expect(sent).toEqual([{ title: 'Gallery #12', status: 'publish' }]);
		expect(fields.isNeverSaved()).toBe(false);
		expect(fields.getSnapshot().title).toBe('Gallery #12');
		expect(fields.hasUnsavedChanges()).toBe(false);
	});

	it('the first save stores the chosen status and a renamed title', async () => {
		const fields = newDocument();
		const { sent, write } = recorder();

		fields.setStatus('draft', 'Draft');
		fields.setTitle('Holidays');
		await fields.save(write);

		expect(sent).toEqual([{ title: 'Holidays', status: 'draft' }]);
	});

	it('a failed first save keeps the document never saved and its edits unsaved', async () => {
		const fields = newDocument();
		fields.setStatus('draft', 'Draft');

		await expect(
			fields.save(async () => {
				throw new Error('offline');
			})
		).rejects.toThrow('offline');

		expect(fields.isNeverSaved()).toBe(true);
		expect(fields.getSnapshot().status).toBe('draft');
		expect(fields.hasUnsavedChanges()).toBe(true);
	});

	it('an edit made while the save runs stays unsaved', async () => {
		const fields = savedDocument();
		let answer;
		fields.setTitle('One');
		const saving = fields.save(
			() =>
				new Promise((resolve) => {
					answer = resolve;
				})
		);
		fields.setTitle('Two');
		answer();
		await saving;

		expect(fields.getSnapshot().title).toBe('Two');
		expect(fields.hasUnsavedChanges()).toBe(true);
	});

	it('a document promoted by a write that saves on its own is no longer never saved', () => {
		const fields = newDocument();

		fields.adoptServerStatus('auto-draft', 'Auto Draft');
		expect(fields.isNeverSaved()).toBe(true);

		fields.adoptServerStatus('publish', 'Published');

		expect(fields.isNeverSaved()).toBe(false);
		expect(fields.getSnapshot()).toMatchObject({
			title: 'Gallery #12',
			status: 'publish',
		});
		expect(fields.hasUnsavedChanges()).toBe(false);
	});

	it('a stored status reported by the server keeps an unsaved status choice', () => {
		const fields = newDocument();
		fields.setStatus('draft', 'Draft');
		fields.setTitle('Holidays');

		fields.adoptServerStatus('publish', 'Published');

		expect(fields.getSnapshot()).toMatchObject({
			title: 'Holidays',
			status: 'draft',
		});
		expect(fields.hasUnsavedChanges()).toBe(true);
	});

	it('tells subscribers when the shown fields change', () => {
		const fields = savedDocument();
		const listener = jest.fn();
		const unsubscribe = fields.subscribe(listener);

		fields.setStatus('draft', 'Draft');
		unsubscribe();
		fields.setStatus('publish', 'Published');

		expect(listener).toHaveBeenCalledTimes(1);
	});
});

describe('editor post fields: recovery copy', () => {
	it('restores a copied rename and status as unsaved changes; Save writes them', async () => {
		const edited = savedDocument();
		edited.setTitle('Summer 2026');
		edited.setStatus('draft', 'Draft');
		const copied = JSON.parse(JSON.stringify(edited.getRecoverySnapshot()));

		const reopened = savedDocument();
		reopened.restoreRecoverySnapshot(copied);

		expect(reopened.getSnapshot()).toEqual({
			title: 'Summer 2026',
			status: 'draft',
			statusLabel: 'Draft',
		});
		expect(reopened.hasUnsavedChanges()).toBe(true);
		const { sent, write } = recorder();
		await reopened.save(write);
		expect(sent).toEqual([{ title: 'Summer 2026', status: 'draft' }]);
	});

	it('a never-saved document stays never saved after Restore: its first save still writes both fields', async () => {
		const reopened = newDocument();
		reopened.restoreRecoverySnapshot({ title: 'Trip', status: 'draft' });

		expect(reopened.isNeverSaved()).toBe(true);
		const { sent, write } = recorder();
		await reopened.save(write);
		expect(sent).toEqual([{ title: 'Trip', status: 'draft' }]);
	});

	it('ignores a copied status the menu cannot set and a copy that is not the post fields', () => {
		const reopened = savedDocument();
		reopened.restoreRecoverySnapshot({ title: 7, status: 'pending' });
		reopened.restoreRecoverySnapshot(null);

		expect(reopened.getSnapshot().title).toBe('Summer');
		expect(reopened.getSnapshot().status).toBe('publish');
		expect(reopened.hasUnsavedChanges()).toBe(false);
	});
});
