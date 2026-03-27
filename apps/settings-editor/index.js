/**
 * Modula gallery edit screen — settings v2 shell (Phase 2).
 */
import { createRoot } from '@wordpress/element';
import { QueryClientProvider } from '@tanstack/react-query';
import apiFetch from '@wordpress/api-fetch';
import { queryClient } from './query/client';
import SettingsEditorApp from './SettingsEditorApp';
import './index.scss';

if (window.modulaSettingsEditor?.nonce) {
	apiFetch.use(
		apiFetch.createNonceMiddleware(window.modulaSettingsEditor.nonce)
	);
}

document.addEventListener('DOMContentLoaded', () => {
	const mountId = window.modulaSettingsEditor?.takeover
		? 'modula-gallery-takeover-root'
		: 'modula-settings-editor-root';
	const el = document.getElementById(mountId);
	if (!el) {
		return;
	}
	const root = createRoot(el);
	root.render(
		<QueryClientProvider client={queryClient}>
			<SettingsEditorApp />
		</QueryClientProvider>
	);
});
