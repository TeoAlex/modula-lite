/**
 * Media modal folder-tree helpers — locate the attachments browser,
 * mount a sidebar root, and build the same wpchill_folder query flag
 * the ajax filter already reads.
 */

const MODAL_SIDEBAR_ROOT_ID = 'wpchill-folders-modal-sidebar-root';
const MODAL_SIDEBAR_CLASS =
	'wpchill-folders-sidebar wpchill-folders-sidebar--modal';
const MEDIA_LIBRARY_BODY_CLASS = 'upload-php';

/**
 * @param {Element|Document|null} root Search root.
 * @return {Element|null} First .attachments-browser, or null.
 */
export function findAttachmentsBrowser(root) {
	if (!root || typeof root.querySelector !== 'function') {
		return null;
	}

	return root.querySelector('.attachments-browser');
}

/**
 * @param {Element|null} browserEl Attachments-browser element.
 * @param {Document}     doc       Document used to create the aside.
 * @return {HTMLElement|null} Sidebar mount node, or null.
 */
export function mountModalFolderSidebar(browserEl, doc) {
	if (!browserEl) {
		return null;
	}

	const existing = browserEl.querySelector(`#${MODAL_SIDEBAR_ROOT_ID}`);
	if (existing) {
		return existing;
	}

	const aside = doc.createElement('aside');
	aside.id = MODAL_SIDEBAR_ROOT_ID;
	aside.className = MODAL_SIDEBAR_CLASS;
	browserEl.insertBefore(aside, browserEl.firstChild);

	return aside;
}

/**
 * @param {string|DOMTokenList|string[]} bodyClassList Body class list.
 * @return {boolean} Whether this is upload.php (not the post editor).
 */
export function isMediaLibraryScreen(bodyClassList) {
	if (typeof bodyClassList === 'string') {
		return bodyClassList.split(/\s+/).includes(MEDIA_LIBRARY_BODY_CLASS);
	}

	if (bodyClassList && typeof bodyClassList.contains === 'function') {
		return bodyClassList.contains(MEDIA_LIBRARY_BODY_CLASS);
	}

	if (Array.isArray(bodyClassList)) {
		return bodyClassList.includes(MEDIA_LIBRARY_BODY_CLASS);
	}

	return false;
}

/**
 * @param {'all'|'uncategorized'|number} folderView Resolved folder view.
 * @return {{ wpchill_folder: string }} Props for Backbone library.props.set.
 */
export function modalLibraryProps(folderView) {
	return { wpchill_folder: String(folderView) };
}
