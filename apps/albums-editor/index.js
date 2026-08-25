/**
 * Modula album edit screen — settings v2 shell (milestone 1: takeover settings only).
 */
import { createRoot } from '@wordpress/element';
import { QueryClientProvider } from '@tanstack/react-query';
import apiFetch from '@wordpress/api-fetch';
import {
	getModulaAlbumsEditorConfig,
	patchModulaAlbumsEditorConfig,
} from './config/modulaAlbumsEditorConfig';
import { resolveAlbumAdminPostId } from './utils/resolveAlbumAdminPostId';
import { syncAlbumAdminEditUrl } from './utils/syncAlbumAdminEditUrl';
import { queryClient } from './query/client';
import AlbumsEditorApp from './AlbumsEditorApp';
import './styles/core.scss';

const localized = getModulaAlbumsEditorConfig();
const bootstrapAlbumId = resolveAlbumAdminPostId(localized);
if (bootstrapAlbumId > 0) {
	if (!localized.albumId) {
		patchModulaAlbumsEditorConfig({ albumId: bootstrapAlbumId });
	}
	syncAlbumAdminEditUrl(bootstrapAlbumId);
}
if (localized.nonce) {
	apiFetch.use(
		apiFetch.createNonceMiddleware(/** @type {string} */ (localized.nonce))
	);
}

/**
 * Load takeover shell CSS before first paint.
 *
 * @returns {Promise<void>}
 */
async function loadAlbumsEditorShellStyles() {
	await import('./styles/takeover.scss');
}

document.addEventListener('DOMContentLoaded', () => {
	const el = document.getElementById('modula-album-takeover-root');
	if (!el) {
		return;
	}

	void loadAlbumsEditorShellStyles().then(() => {
		const root = createRoot(el);
		root.render(
			<QueryClientProvider client={queryClient}>
				<AlbumsEditorApp />
			</QueryClientProvider>
		);
	});
});
