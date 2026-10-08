/**
 * Media Library sidebar + media modal folder tree bootstrap.
 */

import { createRoot } from '@wordpress/element';
import apiFetch from '@wordpress/api-fetch';
import MediaLibrarySidebar from './MediaLibrarySidebar';
import { mountMediaLibraryLayout } from './mountMediaLibraryLayout';
import {
	findAttachmentsBrowser,
	isMediaLibraryScreen,
	mountModalFolderSidebar,
} from './mediaModalFolders';
import { parseFolderView } from './mediaLibraryView';
import { isStorageEnabled } from './sourceGroups';
import { isFoldersEnabled } from './foldersEntitlement';
import './media-library.scss';

const config = window.wpchillFoldersMediaLibrary || {};

if (config.restNonce) {
	apiFetch.use(apiFetch.createNonceMiddleware(config.restNonce));
}

/**
 * @param {HTMLElement} rootEl      Mount node.
 * @param {string}      libraryMode grid|list|modal.
 * @param {Object}      [frame]     wp.media frame.
 * @return {void}
 */
function renderSidebar(rootEl, libraryMode, frame) {
	if (!rootEl || rootEl.dataset.wpchillFoldersMounted) {
		return;
	}
	rootEl.dataset.wpchillFoldersMounted = '1';
	const root = createRoot(rootEl);
	root.render(
		<MediaLibrarySidebar
			initialFolder={parseFolderView(config.initialFolder)}
			libraryMode={libraryMode}
			mediaFrame={frame}
			userId={Number(config.userId) || 0}
			storage={isStorageEnabled(config.storage)}
			sourceGroups={config.sourceGroups}
			rowActions={config.rowActions}
			uploadUrl={config.uploadUrl}
			uploadNonce={config.uploadNonce}
			folders={isFoldersEnabled(config.folders)}
			foldersUpsellUrl={config.foldersUpsellUrl || ''}
		/>
	);
}

/**
 * @param {Object} frame   wp.media frame.
 * @param          attempt
 * @return {void}
 */
function mountFrameSidebar(frame, attempt = 0) {
	const el = frame?.$el?.get?.(0) || frame?.el;
	if (!el) {
		return;
	}
	const browser = findAttachmentsBrowser(el);
	const rootEl = mountModalFolderSidebar(browser, document);
	if (!rootEl) {
		if (attempt < 20) {
			window.setTimeout(() => mountFrameSidebar(frame, attempt + 1), 50);
		}
		return;
	}
	renderSidebar(rootEl, 'modal', frame);
}

/**
 * Patch Select/Post frames so every wp.media modal gets the folder tree.
 *
 * @return {void}
 */
function bindMediaModalFrames() {
	const frames = window.wp?.media?.view?.MediaFrame;
	if (!frames) {
		return;
	}

	['Select', 'Post'].forEach((name) => {
		const Original = frames[name];
		if (!Original || Original.prototype.wpchillFoldersBound) {
			return;
		}

		frames[name] = Original.extend({
			wpchillFoldersBound: true,
			bindHandlers() {
				Original.prototype.bindHandlers.apply(this, arguments);
				this.on('open', () => mountFrameSidebar(this));
				this.on('ready', () => mountFrameSidebar(this));
				this.on('content:render', () => mountFrameSidebar(this));
				this.on('content:activate', () => mountFrameSidebar(this));
			},
		});
	});
}

/**
 * @return {void}
 */
function boot() {
	if (isMediaLibraryScreen(document.body.classList)) {
		const rootEl = mountMediaLibraryLayout();
		renderSidebar(rootEl, config.libraryMode === 'list' ? 'list' : 'grid');
	}

	bindMediaModalFrames();
}

bindMediaModalFrames();

if (document.readyState === 'loading') {
	document.addEventListener('DOMContentLoaded', boot);
} else {
	boot();
}
