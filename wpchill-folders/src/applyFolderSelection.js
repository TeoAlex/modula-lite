/**
 * Push the selected media folder view into the Media Library grid, list, or modal.
 */

import { nextMediaLibraryUrl } from './mediaLibraryView';
import { modalLibraryProps } from './mediaModalFolders';
import {
	nextUploaderSettings,
	rememberWpUploadUrl,
} from './uploadFolderAssign';

let wpUploadUrl = '';

/**
 * @param {unknown} settings   Uploader settings object.
 * @param {unknown} folderView Selected view.
 * @param {Object}  options    REST + source groups.
 * @return {void}
 */
function applyUploaderSettings(settings, folderView, options) {
	if (!settings || typeof settings !== 'object') {
		return;
	}
	const remembered = rememberWpUploadUrl(settings.url);
	if (remembered && !wpUploadUrl) {
		wpUploadUrl = remembered;
	}
	const next = nextUploaderSettings(
		settings,
		folderView,
		options.sourceGroups,
		{
			...options,
			wpUploadUrl: options.wpUploadUrl || wpUploadUrl,
		}
	);
	settings.multipart_params = next.multipart_params;
	if (next.url) {
		settings.url = next.url;
	}
	settings.headers = next.headers;
}

/**
 * Keep plupload pointed at core WP upload or offload transfer.
 *
 * @param {unknown} folderView Resolved folder view.
 * @param {Object}  [frame]    Optional wp.media frame.
 * @param {Object}  [options]  REST + source groups.
 * @return {void}
 */
export function syncUploaderFolder(folderView, frame, options = {}) {
	const defaults = window.wp?.Uploader?.defaults;
	if (defaults && typeof defaults === 'object') {
		applyUploaderSettings(defaults, folderView, options);
	}

	const instances = [
		frame?.uploader?.uploader?.uploader,
		window.wp?.media?.frame?.uploader?.uploader?.uploader,
	];
	instances.forEach((uploader) => {
		if (uploader?.settings) {
			applyUploaderSettings(uploader.settings, folderView, options);
		}
	});
}

/**
 * Retarget the grid and bust WP's Query cache so attachment URLs are fetched again.
 *
 * After folder offload the local files are gone; cached Backbone models still hold
 * those URLs until query-attachments runs with cache:false (_requery(true)).
 *
 * @param {Object|undefined} library    wp.media attachments collection.
 * @param {unknown}          folderView Resolved folder view.
 * @return {boolean} Whether the library props were reachable.
 */
function retargetLibraryFolder(library, folderView) {
	if (!library?.props) {
		return false;
	}
	if (typeof library.props.unset === 'function') {
		library.props.unset('wpchill_folder', { silent: true });
	}
	if (typeof library.props.set === 'function') {
		library.props.set({ wpchill_folder: String(folderView) });
	}
	if (typeof library._requery === 'function') {
		library._requery(true);
	}
	return true;
}

/**
 * @param {unknown} folderView Resolved folder view.
 * @param {number}  attempt    Retry count.
 * @param {Object}  [frame]    Optional wp.media frame.
 * @return {void}
 */
function setGridLibraryFolder(folderView, attempt = 0, frame) {
	const library =
		frame?.state?.()?.get?.('library') ||
		window.wp?.media?.frame?.state?.()?.get?.('library');
	if (retargetLibraryFolder(library, folderView)) {
		return;
	}
	if (attempt < 20) {
		window.setTimeout(
			() => setGridLibraryFolder(folderView, attempt + 1, frame),
			50
		);
	}
}

/**
 * Force the current attachments query to reload after a membership change.
 *
 * @param {unknown} folderView Resolved folder view.
 * @param {Object}  [frame]    Optional wp.media frame.
 * @return {void}
 */
export function refreshFolderLibrary(folderView, frame) {
	const library =
		frame?.state?.()?.get?.('library') ||
		window.wp?.media?.frame?.state?.()?.get?.('library');
	retargetLibraryFolder(library, folderView);
}

/**
 * @param {'all'|'uncategorized'|number} folderView  Resolved view.
 * @param {'grid'|'list'|'modal'}        libraryMode Media Library mode.
 * @param {Object}                       [frame]     Optional wp.media frame.
 * @param                                options
 * @return {void}
 */
export function applyFolderSelection(
	folderView,
	libraryMode,
	frame,
	options = {}
) {
	syncUploaderFolder(folderView, frame, options);

	if (libraryMode === 'modal') {
		const library =
			frame?.state?.()?.get?.('library') ||
			window.wp?.media?.frame?.state?.()?.get?.('library');
		if (library?.props?.set) {
			library.props.set(modalLibraryProps(folderView));
		} else {
			setGridLibraryFolder(folderView, 0, frame);
		}
		return;
	}

	const nextHref = nextMediaLibraryUrl(window.location.href, folderView);

	if (libraryMode === 'list') {
		if (nextHref !== window.location.href) {
			window.location.assign(nextHref);
		}
		return;
	}

	if (window.history?.replaceState) {
		window.history.replaceState({}, '', nextHref);
	}

	setGridLibraryFolder(folderView, 0, frame);
}
