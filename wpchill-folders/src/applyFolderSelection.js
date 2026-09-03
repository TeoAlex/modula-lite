/**
 * Push the selected media folder view into the Media Library grid, list, or modal.
 */

import { nextMediaLibraryUrl } from './mediaLibraryView';
import { modalLibraryProps } from './mediaModalFolders';
import { nextUploaderMultipartParams } from './uploadFolderAssign';

/**
 * Keep plupload multipart_params in sync with the selected media folder.
 *
 * @param {unknown} folderView Resolved folder view.
 * @param {Object}  [frame]    Optional wp.media frame.
 * @return {void}
 */
export function syncUploaderFolder(folderView, frame) {
	const defaults = window.wp?.Uploader?.defaults;
	if (defaults && typeof defaults === 'object') {
		defaults.multipart_params = nextUploaderMultipartParams(
			defaults.multipart_params || {},
			folderView
		);
	}

	const instances = [
		frame?.uploader?.uploader?.uploader,
		window.wp?.media?.frame?.uploader?.uploader?.uploader,
	];
	instances.forEach((uploader) => {
		if (uploader?.settings) {
			uploader.settings.multipart_params = nextUploaderMultipartParams(
				uploader.settings.multipart_params || {},
				folderView
			);
		}
	});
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
	if (library?.props?.set) {
		library.props.set({ wpchill_folder: String(folderView) });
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
	if (!library?.props) {
		return;
	}
	if (typeof library.props.unset === 'function') {
		library.props.unset('wpchill_folder', { silent: true });
	}
	if (typeof library.props.set === 'function') {
		library.props.set({ wpchill_folder: String(folderView) });
	}
}

/**
 * @param {'all'|'uncategorized'|number} folderView  Resolved view.
 * @param {'grid'|'list'|'modal'}        libraryMode Media Library mode.
 * @param {Object}                       [frame]     Optional wp.media frame.
 * @return {void}
 */
export function applyFolderSelection(folderView, libraryMode, frame) {
	syncUploaderFolder(folderView, frame);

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
