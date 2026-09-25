/**
 * Folders workspace bootstrap (Media → Folders).
 */

import { createRoot } from '@wordpress/element';
import apiFetch from '@wordpress/api-fetch';
import FoldersWorkspaceApp from './FoldersWorkspaceApp';

const config = window.wpchillFoldersWorkspace || {};

if (config.restNonce) {
	apiFetch.use(apiFetch.createNonceMiddleware(config.restNonce));
}

const rootEl = document.getElementById('wpchill-folders-workspace');
if (rootEl) {
	createRoot(rootEl).render(
		<FoldersWorkspaceApp
			storage={config.storage}
			sourceGroups={config.sourceGroups}
			rowActions={config.rowActions}
			storageUrl={config.storageUrl}
			mediaUrl={config.mediaUrl}
			uploadUrl={config.uploadUrl}
			uploadNonce={config.uploadNonce}
			folders={config.folders}
			foldersUpsellUrl={config.foldersUpsellUrl}
		/>
	);
}
