/**
 * Push the selected media folder view into the Media Library grid or list.
 */

import { nextMediaLibraryUrl } from './mediaLibraryView';

/**
 * @param {unknown} folderView Resolved folder view.
 * @param {number}  attempt    Retry count.
 * @return {void}
 */
function setGridLibraryFolder(folderView, attempt = 0) {
	const library = window.wp?.media?.frame?.state?.()?.get?.('library');
	if (library?.props?.set) {
		library.props.set({ wpchill_folder: String(folderView) });
		return;
	}
	if (attempt < 20) {
		window.setTimeout(
			() => setGridLibraryFolder(folderView, attempt + 1),
			50
		);
	}
}

/**
 * @param {'all'|'uncategorized'|number} folderView  Resolved view.
 * @param {'grid'|'list'}                libraryMode Media Library mode.
 * @return {void}
 */
export function applyFolderSelection(folderView, libraryMode) {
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

	setGridLibraryFolder(folderView);
}
