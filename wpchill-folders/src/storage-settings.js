/**
 * Folders storage settings screen bootstrap.
 */

import { createRoot } from '@wordpress/element';
import apiFetch from '@wordpress/api-fetch';
import StorageSettingsApp from './StorageSettingsApp';
import './storage-settings.scss';

const config = window.wpchillFoldersStorageSettings || {};

if (config.restNonce) {
	apiFetch.use(apiFetch.createNonceMiddleware(config.restNonce));
}

const rootEl = document.getElementById('wpchill-folders-storage-settings');
if (rootEl) {
	const root = createRoot(rootEl);
	root.render(<StorageSettingsApp restUrl={config.restUrl || ''} />);
}
