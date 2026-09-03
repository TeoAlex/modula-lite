/**
 * Media Library sidebar bootstrap (upload.php).
 */

import { createRoot } from '@wordpress/element';
import apiFetch from '@wordpress/api-fetch';
import MediaLibrarySidebar from './MediaLibrarySidebar';
import { mountMediaLibraryLayout } from './mountMediaLibraryLayout';
import { parseFolderView } from './mediaLibraryView';
import './media-library.scss';

const config = window.wpchillFoldersMediaLibrary || {};

if (config.restNonce) {
	apiFetch.use(apiFetch.createNonceMiddleware(config.restNonce));
}

document.addEventListener('DOMContentLoaded', () => {
	const rootEl = mountMediaLibraryLayout();
	if (!rootEl) {
		return;
	}

	const root = createRoot(rootEl);
	root.render(
		<MediaLibrarySidebar
			initialFolder={parseFolderView(config.initialFolder)}
			libraryMode={config.libraryMode === 'list' ? 'list' : 'grid'}
		/>
	);
});
