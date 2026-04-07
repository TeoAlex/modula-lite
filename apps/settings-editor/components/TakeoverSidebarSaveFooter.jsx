/**
 * FSE-style footer strip: Saving… / Saved (takeover sidebar).
 */
import { __ } from '@wordpress/i18n';
import { Button, Spinner } from '@wordpress/components';
import { Icon, check } from '@wordpress/icons';
import { useTakeoverSaveStatus } from '../context/TakeoverSaveStatusContext';
import { useGallerySettingsFormBundle } from '../form/GallerySettingsFormContext';

export default function TakeoverSidebarSaveFooter() {
	const { status, errorMessage, clearError } = useTakeoverSaveStatus();
	const { clientError, setClientError } = useGallerySettingsFormBundle();

	let message = null;
	if (clientError) {
		message = clientError;
	} else if (status === 'error' && errorMessage) {
		message = errorMessage;
	}
	const showError = Boolean(message);

	const onDismissError = () => {
		clearError();
		setClientError('');
	};

	return (
		<div
			className="modula-gallery-takeover__sidebar-save-footer"
			role="status"
			aria-live="polite"
			aria-busy={status === 'saving'}
		>
			{showError && message ? (
				<div className="modula-gallery-takeover__sidebar-save-footer__row modula-gallery-takeover__sidebar-save-footer__row--error">
					<span className="modula-gallery-takeover__sidebar-save-footer__text">
						{message}
					</span>
					<Button variant="tertiary" onClick={onDismissError}>
						{__('Dismiss', 'modula-best-grid-gallery')}
					</Button>
				</div>
			) : (
				<div className="modula-gallery-takeover__sidebar-save-footer__row modula-gallery-takeover__sidebar-save-footer__row--main">
					<div className="modula-gallery-takeover__sidebar-save-footer__status">
						{status === 'saving' ? (
							<Spinner />
						) : (
							<Icon
								icon={check}
								size={18}
								className="modula-gallery-takeover__sidebar-save-footer__check"
							/>
						)}
						<span className="modula-gallery-takeover__sidebar-save-footer__label">
							{status === 'saving'
								? __('Saving…', 'modula-best-grid-gallery')
								: __('Saved', 'modula-best-grid-gallery')}
						</span>
					</div>
				</div>
			)}
		</div>
	);
}
