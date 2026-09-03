/**
 * Media modal folder-tree helpers — attachments-browser mount and query props.
 *
 * @jest-environment jsdom
 */

import {
	FOLDER_VIEW_ALL,
	FOLDER_VIEW_UNCATEGORIZED,
} from './mediaLibraryView';
import {
	findAttachmentsBrowser,
	isMediaLibraryScreen,
	modalLibraryProps,
	mountModalFolderSidebar,
} from './mediaModalFolders';

/**
 * @return {Document} Isolated media-modal document.
 */
function createMediaModalDocument() {
	const doc = document.implementation.createHTMLDocument('media-modal');
	doc.body.innerHTML = `
		<div class="media-modal">
			<div class="media-frame">
				<div class="media-frame-content">
					<div class="attachments-browser">
						<div class="media-toolbar"></div>
						<ul class="attachments"></ul>
					</div>
				</div>
			</div>
		</div>
	`;
	return doc;
}

describe('findAttachmentsBrowser', () => {
	it('returns the first .attachments-browser inside an Element', () => {
		const doc = createMediaModalDocument();
		const frame = doc.querySelector('.media-frame');

		expect(findAttachmentsBrowser(frame)).toBe(
			doc.querySelector('.attachments-browser')
		);
	});

	it('returns the first .attachments-browser inside a Document', () => {
		const doc = createMediaModalDocument();

		expect(findAttachmentsBrowser(doc)).toBe(
			doc.querySelector('.attachments-browser')
		);
	});

	it('returns null when .attachments-browser is missing', () => {
		const doc = document.implementation.createHTMLDocument('empty');

		expect(findAttachmentsBrowser(doc)).toBeNull();
		expect(findAttachmentsBrowser(doc.body)).toBeNull();
	});
});

describe('mountModalFolderSidebar', () => {
	it('returns null when browserEl is null', () => {
		const doc = createMediaModalDocument();

		expect(mountModalFolderSidebar(null, doc)).toBeNull();
	});

	it('creates the modal sidebar aside as the first child of the attachments-browser', () => {
		const doc = createMediaModalDocument();
		const browserEl = findAttachmentsBrowser(doc);
		const toolbar = browserEl.querySelector('.media-toolbar');

		const aside = mountModalFolderSidebar(browserEl, doc);

		expect(aside).not.toBeNull();
		expect(aside.tagName).toBe('ASIDE');
		expect(aside.id).toBe('wpchill-folders-modal-sidebar-root');
		expect(aside.className).toBe(
			'wpchill-folders-sidebar wpchill-folders-sidebar--modal'
		);
		expect(browserEl.firstElementChild).toBe(aside);
		expect(aside.nextElementSibling).toBe(toolbar);
	});

	it('returns the existing #wpchill-folders-modal-sidebar-root without creating a second one', () => {
		const doc = createMediaModalDocument();
		const browserEl = findAttachmentsBrowser(doc);

		const first = mountModalFolderSidebar(browserEl, doc);
		const second = mountModalFolderSidebar(browserEl, doc);

		expect(second).toBe(first);
		expect(
			browserEl.querySelectorAll('#wpchill-folders-modal-sidebar-root')
		).toHaveLength(1);
	});
});

describe('isMediaLibraryScreen', () => {
	it('is true when a string of body classes contains upload-php', () => {
		expect(isMediaLibraryScreen('wp-admin upload-php')).toBe(true);
	});

	it('is true when a DOMTokenList contains upload-php', () => {
		const doc = document.implementation.createHTMLDocument('upload');
		doc.body.className = 'wp-admin upload-php';

		expect(isMediaLibraryScreen(doc.body.classList)).toBe(true);
	});

	it('is true when an array of classes contains upload-php', () => {
		expect(isMediaLibraryScreen(['wp-admin', 'upload-php'])).toBe(true);
	});

	it('is false on post-editor body classes without upload-php', () => {
		const doc = document.implementation.createHTMLDocument('post');
		doc.body.className = 'wp-admin post-php post-type-post';

		expect(isMediaLibraryScreen(doc.body.classList)).toBe(false);
		expect(isMediaLibraryScreen('wp-admin post-php')).toBe(false);
		expect(isMediaLibraryScreen(['wp-admin', 'post-php'])).toBe(false);
	});
});

describe('modalLibraryProps', () => {
	it('maps All to { wpchill_folder: "all" }', () => {
		expect(modalLibraryProps(FOLDER_VIEW_ALL)).toEqual({
			wpchill_folder: 'all',
		});
	});

	it('maps Uncategorized to { wpchill_folder: "uncategorized" }', () => {
		expect(modalLibraryProps(FOLDER_VIEW_UNCATEGORIZED)).toEqual({
			wpchill_folder: 'uncategorized',
		});
	});

	it('maps a folder id to { wpchill_folder: "<id>" }', () => {
		expect(modalLibraryProps(12)).toEqual({
			wpchill_folder: '12',
		});
	});
});
