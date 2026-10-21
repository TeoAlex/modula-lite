/**
 * Shared Suspense fallback while a settings-editor shell chunk loads.
 * Each editor passes its own loading class (default: the gallery editor's).
 */
import { __ } from '@wordpress/i18n';
import { AdminUiRoot, Spinner } from 'admin-ui';
import { resolveEditorAppearance, readStoredPreference } from '../logic';

/**
 * @param {{ className?: string, message?: string }} [props]
 */
export default function SettingsEditorShellFallback({
	className = 'modula-settings-editor__shell-loading',
	message,
}) {
	const appearance = resolveEditorAppearance(readStoredPreference());

	return (
		<div
			className={className}
			data-appearance={appearance}
			role="status"
			aria-live="polite"
			aria-busy="true"
		>
			{/* The spinner's tokens, in the wrapper's stored appearance. */}
			<AdminUiRoot
				appearance={appearance}
				className="modula-takeover__admin-ui-scope"
			>
				<Spinner />
			</AdminUiRoot>
			<span>
				{message || __('Loading editor…', 'modula-best-grid-gallery')}
			</span>
		</div>
	);
}
