/**
 * FSE-style footer strip: Saving… / Saved (takeover sidebar) + preview viewport + appearance.
 */
import { __ } from '@wordpress/i18n';
import { Button, Spinner } from '@wordpress/components';
import { Icon, check } from '@wordpress/icons';
import { useTakeoverSaveStatus } from '../../context/TakeoverSaveStatusContext';
import { useGallerySettingsFormBundle } from '../../form/GallerySettingsFormContext';
import PreviewViewportDropdown from '../preview/PreviewViewportDropdown';
import AppearanceToggle from './AppearanceToggle';

/**
 * @param {Object}                                   props
 * @param {'desktop'|'tablet'|'mobile'}              [props.previewViewport]
 * @param {(v: 'desktop'|'tablet'|'mobile') => void} [props.onPreviewViewportChange]
 */
export default function TakeoverSidebarSaveFooter({
	previewViewport = 'desktop',
	onPreviewViewportChange,
}) {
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
						{status === 'saving' || status === 'unsaved' ? (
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
								: status === 'unsaved'
									? __(
											'Unsaved changes',
											'modula-best-grid-gallery'
										)
									: __('Saved', 'modula-best-grid-gallery')}
						</span>
					</div>
					<div className="modula-gallery-takeover__sidebar-save-footer__actions">
						{typeof onPreviewViewportChange === 'function' ? (
							<PreviewViewportDropdown
								variant="sidebar-footer"
								previewViewport={previewViewport}
								onPreviewViewportChange={
									onPreviewViewportChange
								}
							/>
						) : null}
						<AppearanceToggle variant="sidebar-footer" />
					</div>
				</div>
			)}
		</div>
	);
}
