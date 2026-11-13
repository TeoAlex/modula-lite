/**
 * Seam: the gallery's save order with its post fields (title and status) in
 * the editor save session (explicit-save ticket 06). The post fields model
 * itself is the shell's `createEditorPostFields`, tested there.
 */
import {
	createEditorPostFields,
	createEditorSaveSession,
} from 'editor-shell/logic';
import {
	GALLERY_FIRST_SAVE_ORDER,
	GALLERY_SAVE_ORDER,
	GALLERY_SAVE_PARTS,
} from './gallerySaveParts';

const CHOICES = [
	{ value: 'publish', label: 'Published' },
	{ value: 'draft', label: 'Draft' },
	{ value: 'private', label: 'Private' },
];

/** A new gallery: an auto-draft with WordPress's placeholder title. */
function newGallery() {
	return createEditorPostFields({
		title: 'Auto Draft',
		status: 'auto-draft',
		statusLabel: 'Auto Draft',
		statusChoices: CHOICES,
		firstSave: { title: 'Gallery #12', status: 'publish' },
	});
}

/**
 * The gallery's session as the editor mounts it: the post fields part (saved
 * on every first save) and an items part.
 *
 * @param {ReturnType<typeof createEditorPostFields>} fields
 * @param {Object}                                    [options]
 * @param {boolean}                                   [options.failPostWrite]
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

describe('gallery post fields in the editor save session', () => {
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
