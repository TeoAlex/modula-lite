/**
 * Shared Suspense fallback while a settings-editor shell chunk loads.
 */
import { __ } from '@wordpress/i18n';
import { Spinner } from '@wordpress/components';

/**
 * @param {{ className?: string, message?: string }} [props]
 */
export default function SettingsEditorShellFallback({
	className = 'modula-settings-editor__shell-loading',
	message,
}) {
	return (
		<div
			className={className}
			role="status"
			aria-live="polite"
			aria-busy="true"
		>
			<Spinner />
			<span>
				{message ||
					__(
						'Loading editor…',
						'modula-best-grid-gallery'
					)}
			</span>
		</div>
	);
}
