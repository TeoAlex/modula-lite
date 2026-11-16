/**
 * Seam: the live caption the item panel's unsaved-change detection and
 * autosave read from the classic caption editor (Visual or Code tab).
 *
 * @jest-environment jsdom
 */

// Only the content block helpers reach the preview package; its React
// contexts are not transformed for Jest.
jest.mock('gallery-shared/preview', () => ({}));

import {
	collectImageMetadataEditValues,
	isImageMetadataEditDirty,
	snapshotCaptionFromImageMetadataEditor,
} from './galleryItemEditDirtyState';
import { defaultImageMetadataValuesFromItem } from '../form/useImageMetadataForm';

const STORE_INDEX = 0;
const ATTACHMENT_ID = 42;
const EDITOR_KEY = `${STORE_INDEX}-${ATTACHMENT_ID}`;
const EDITOR_ID = `modula-img-meta-caption-${EDITOR_KEY}`;

/**
 * The DOM `wp.oldEditor.initialize()` leaves behind: the textarea inside the
 * `wp-{id}-wrap` wrapper, which carries `html-active` while Code is active.
 *
 * @param {{ codeTabActive: boolean, textareaValue: string }} args
 */
function mountClassicCaptionEditor({ codeTabActive, textareaValue }) {
	const wrap = document.createElement('div');
	wrap.id = `wp-${EDITOR_ID}-wrap`;
	wrap.className = codeTabActive
		? 'wp-editor-wrap html-active'
		: 'wp-editor-wrap tmce-active';
	const textarea = document.createElement('textarea');
	textarea.id = EDITOR_ID;
	textarea.value = textareaValue;
	wrap.appendChild(textarea);
	document.body.appendChild(wrap);
}

/** @param {string} visualContent */
function installTinyMce(visualContent) {
	window.tinymce = {
		get: (id) =>
			id === EDITOR_ID
				? { removed: false, getContent: () => visualContent }
				: null,
	};
}

/**
 * The slice of the TanStack form the dirty-state helpers read.
 *
 * @param {Object} values
 */
function formWithValues(values) {
	return { state: { values } };
}

afterEach(() => {
	document.body.innerHTML = '';
	delete window.tinymce;
});

describe('snapshotCaptionFromImageMetadataEditor', () => {
	it('returns the Code tab textarea while the Visual editor is hidden', () => {
		installTinyMce('Old caption');
		mountClassicCaptionEditor({
			codeTabActive: true,
			textareaValue: '<strong>New caption</strong>',
		});

		expect(snapshotCaptionFromImageMetadataEditor(EDITOR_KEY)).toBe(
			'<strong>New caption</strong>'
		);
	});

	it('returns the TinyMCE content while the Visual tab is active', () => {
		installTinyMce('<em>Visual caption</em>');
		mountClassicCaptionEditor({
			codeTabActive: false,
			textareaValue: 'Stale textarea',
		});

		expect(snapshotCaptionFromImageMetadataEditor(EDITOR_KEY)).toBe(
			'<em>Visual caption</em>'
		);
	});

	it('returns the textarea before TinyMCE mounts', () => {
		mountClassicCaptionEditor({
			codeTabActive: false,
			textareaValue: 'Plain caption',
		});

		expect(snapshotCaptionFromImageMetadataEditor(EDITOR_KEY)).toBe(
			'Plain caption'
		);
	});

	it('returns undefined when no caption editor is mounted', () => {
		expect(
			snapshotCaptionFromImageMetadataEditor(EDITOR_KEY)
		).toBeUndefined();
	});

	it('returns undefined, not the stale Visual content, once the editor left the document', () => {
		// The panel's unmount flush: the DOM is gone, TinyMCE is not removed
		// yet and still holds the caption from before a Code tab edit.
		installTinyMce('Row only caption');

		expect(
			snapshotCaptionFromImageMetadataEditor(EDITOR_KEY)
		).toBeUndefined();
		expect(
			collectImageMetadataEditValues(
				formWithValues({ description: '' }),
				STORE_INDEX,
				ATTACHMENT_ID
			).description
		).toBe('');
	});
});

describe('isImageMetadataEditDirty with the Code tab active', () => {
	const savedItem = { id: ATTACHMENT_ID, description: 'Old caption' };

	// The textarea's input listener has already copied the edit into the form;
	// the hidden TinyMCE instance still holds the saved caption.
	it('is dirty after a Code tab edit', () => {
		installTinyMce('Old caption');
		mountClassicCaptionEditor({
			codeTabActive: true,
			textareaValue: '<strong>New caption</strong>',
		});
		const form = formWithValues({
			...defaultImageMetadataValuesFromItem(savedItem),
			description: '<strong>New caption</strong>',
		});

		expect(
			isImageMetadataEditDirty(
				savedItem,
				form,
				STORE_INDEX,
				ATTACHMENT_ID
			)
		).toBe(true);
		expect(
			collectImageMetadataEditValues(form, STORE_INDEX, ATTACHMENT_ID)
				.description
		).toBe('<strong>New caption</strong>');
	});

	it('is clean when the Code tab holds the saved caption', () => {
		installTinyMce('Old caption');
		mountClassicCaptionEditor({
			codeTabActive: true,
			textareaValue: 'Old caption',
		});
		const form = formWithValues(
			defaultImageMetadataValuesFromItem(savedItem)
		);

		expect(
			isImageMetadataEditDirty(
				savedItem,
				form,
				STORE_INDEX,
				ATTACHMENT_ID
			)
		).toBe(false);
	});
});
