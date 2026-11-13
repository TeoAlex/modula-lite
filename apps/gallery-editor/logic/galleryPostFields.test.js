/**
 * Seam: the gallery's post fields (title and status) as a part of the editor
 * save session, through `createGalleryPostFields` (explicit-save ticket 06).
 */
import { createEditorSaveSession } from 'editor-shell/logic';
import {
	GALLERY_FIRST_SAVE_ORDER,
	GALLERY_SAVE_ORDER,
	GALLERY_SAVE_PARTS,
} from '../constants/gallerySaveParts';
import { createGalleryPostFields } from './galleryPostFields';

const CHOICES = [
	{ value: 'publish', label: 'Published' },
	{ value: 'draft', label: 'Draft' },
	{ value: 'private', label: 'Private' },
];

/** A gallery that was saved before, as the editor config describes it. */
function savedGallery() {
	return createGalleryPostFields({
		title: 'Summer',
		status: 'publish',
		statusLabel: 'Published',
		statusChoices: CHOICES,
		firstSave: null,
	});
}

/**
 * A new gallery: an auto-draft with WordPress's placeholder title.
 *
 * @param {string} [firstSaveStatus] Status its first save stores without edits.
 */
function newGallery(firstSaveStatus = 'publish') {
	return createGalleryPostFields({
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

describe('gallery post fields', () => {
	it('a never-saved gallery shows the status its first save stores, with nothing unsaved', () => {
		const fields = newGallery();

		expect(fields.getSnapshot()).toMatchObject({
			title: 'Auto Draft',
			status: 'publish',
			statusLabel: 'Published',
		});
		expect(fields.isNeverSaved()).toBe(true);
		expect(fields.hasUnsavedChanges()).toBe(false);
	});

	it('shows Draft to a user who cannot publish', () => {
		const fields = newGallery('draft');

		expect(fields.getSnapshot().status).toBe('draft');
		expect(fields.hasUnsavedChanges()).toBe(false);
	});

	it('a rename and a status choice are unsaved changes until saved', async () => {
		const fields = savedGallery();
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
		const fields = savedGallery();
		const { sent, write } = recorder();

		fields.setStatus('private', 'Private');
		await fields.save(write);

		expect(sent).toEqual([{ status: 'private' }]);
	});

	it('an emptied title is not a change and commits back to the saved title', () => {
		const fields = savedGallery();

		fields.setTitle('   ');
		expect(fields.hasUnsavedChanges()).toBe(false);
		fields.commitTitle();

		expect(fields.getSnapshot().title).toBe('Summer');
	});

	it('changing back to the saved values leaves nothing unsaved', () => {
		const fields = savedGallery();

		fields.setStatus('draft', 'Draft');
		fields.setStatus('publish', 'Published');
		fields.setTitle('Other');
		fields.setTitle('Summer');

		expect(fields.hasUnsavedChanges()).toBe(false);
	});

	it('the first save writes title and status even when neither changed, with the fallback title', async () => {
		const fields = newGallery();
		const { sent, write } = recorder();

		await fields.save(write);

		expect(sent).toEqual([{ title: 'Gallery #12', status: 'publish' }]);
		expect(fields.isNeverSaved()).toBe(false);
		expect(fields.getSnapshot().title).toBe('Gallery #12');
		expect(fields.hasUnsavedChanges()).toBe(false);
	});

	it('the first save stores the chosen status and a renamed title', async () => {
		const fields = newGallery();
		const { sent, write } = recorder();

		fields.setStatus('draft', 'Draft');
		fields.setTitle('Holidays');
		await fields.save(write);

		expect(sent).toEqual([{ title: 'Holidays', status: 'draft' }]);
	});

	it('a failed first save keeps the gallery never saved and its edits unsaved', async () => {
		const fields = newGallery();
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
		const fields = savedGallery();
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

	it('a gallery promoted by a write that still saves on its own is no longer never saved', () => {
		const fields = newGallery();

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
		const fields = newGallery();
		fields.setStatus('draft', 'Draft');
		fields.setTitle('Holidays');

		fields.adoptServerStatus('publish', 'Published');

		expect(fields.getSnapshot()).toMatchObject({
			title: 'Holidays',
			status: 'draft',
		});
		expect(fields.hasUnsavedChanges()).toBe(true);
	});

	describe('in the editor save session', () => {
		/**
		 * The gallery's session as the editor mounts it: the post fields
		 * part (saved on every first save) and an items part.
		 *
		 * @param {ReturnType<typeof createGalleryPostFields>} fields
		 * @param {Object}                                     [options]
		 * @param {boolean}                                    [options.failPostWrite]
		 */
		function gallerySession(fields, { failPostWrite = false } = {}) {
			const sent = [];
			let itemsDirty = true;
			const session = createEditorSaveSession({
				order: GALLERY_SAVE_ORDER,
				firstSaveOrder: GALLERY_FIRST_SAVE_ORDER,
				isFirstSave: fields.isNeverSaved,
			});
			session.registerPart({
				key: GALLERY_SAVE_PARTS.postFields,
				hasUnsavedChanges: fields.hasUnsavedChanges,
				save: () =>
					fields.save(async (request) => {
						if (failPostWrite) {
							throw new Error('offline');
						}
						sent.push(['post-fields', request]);
					}),
				saveOnFirstSave: true,
			});
			session.registerPart({
				key: GALLERY_SAVE_PARTS.items,
				hasUnsavedChanges: () => itemsDirty,
				save: async () => {
					sent.push(['items']);
					itemsDirty = false;
				},
			});
			return {
				session,
				sent,
				editItems: () => {
					itemsDirty = true;
				},
			};
		}

		it('a first save in which only content changed writes the post fields first', async () => {
			const fields = newGallery();
			fields.setStatus('draft', 'Draft');
			fields.setStatus('publish', 'Published');
			const { session, sent, editItems } = gallerySession(fields);

			await session.save();

			expect(sent).toEqual([
				['post-fields', { title: 'Gallery #12', status: 'publish' }],
				['items'],
			]);

			// Later saves use the normal order and skip unchanged post fields.
			editItems();
			fields.setStatus('draft', 'Draft');
			await session.save();
			expect(sent.slice(2)).toEqual([
				['items'],
				['post-fields', { status: 'draft' }],
			]);
		});

		it('a failed post fields write on a first save writes nothing else', async () => {
			const fields = newGallery();
			fields.setStatus('draft', 'Draft');
			const { session, sent } = gallerySession(fields, {
				failPostWrite: true,
			});

			await expect(session.save()).resolves.toBe('error');

			expect(sent).toEqual([]);
			expect(fields.isNeverSaved()).toBe(true);
		});

		it('a gallery promoted by another write saves in the normal order', async () => {
			const fields = newGallery();
			fields.adoptServerStatus('publish', 'Published');
			const { session, sent } = gallerySession(fields);

			await session.save();

			expect(sent).toEqual([['items']]);
		});
	});

	it('tells subscribers when the shown fields change', () => {
		const fields = savedGallery();
		const listener = jest.fn();
		const unsubscribe = fields.subscribe(listener);

		fields.setStatus('draft', 'Draft');
		unsubscribe();
		fields.setStatus('publish', 'Published');

		expect(listener).toHaveBeenCalledTimes(1);
	});
});

describe('gallery post fields: recovery copy', () => {
	it('restores a copied rename and status as unsaved changes; Save writes them', async () => {
		const edited = savedGallery();
		edited.setTitle('Summer 2026');
		edited.setStatus('draft', 'Draft');
		const copied = JSON.parse(JSON.stringify(edited.getRecoverySnapshot()));

		const reopened = savedGallery();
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

	it('a never-saved gallery stays never saved after Restore: its first save still writes both fields', async () => {
		const reopened = newGallery();
		reopened.restoreRecoverySnapshot({ title: 'Trip', status: 'draft' });

		expect(reopened.isNeverSaved()).toBe(true);
		const { sent, write } = recorder();
		await reopened.save(write);
		expect(sent).toEqual([{ title: 'Trip', status: 'draft' }]);
	});

	it('ignores a copied status the menu cannot set and a copy that is not the post fields', () => {
		const reopened = savedGallery();
		reopened.restoreRecoverySnapshot({ title: 7, status: 'pending' });
		reopened.restoreRecoverySnapshot(null);

		expect(reopened.getSnapshot().title).toBe('Summer');
		expect(reopened.getSnapshot().status).toBe('publish');
		expect(reopened.hasUnsavedChanges()).toBe(false);
	});
});
