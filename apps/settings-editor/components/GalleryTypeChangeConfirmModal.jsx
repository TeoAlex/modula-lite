/**
 * Confirm clearing per-image focus when changing gallery layout (same shell as metadata / focus modals).
 */

import { createPortal } from 'react-dom';
import { __ } from '@wordpress/i18n';
import { Button } from '@wordpress/components';

/**
 * @param {Object}     props
 * @param {boolean}    props.isOpen
 * @param {boolean}    props.isBusy
 * @param {() => void} props.onCancel
 * @param {() => void} props.onConfirm
 */
export default function GalleryTypeChangeConfirmModal({
	isOpen,
	isBusy,
	onCancel,
	onConfirm,
}) {
	if (!isOpen || typeof document === 'undefined') {
		return null;
	}

	const node = (
		<div
			className="modula-image-metadata-modal-shell modula-settings-editor-confirm-modal"
			role="dialog"
			aria-modal="true"
			aria-labelledby="modula-gallery-type-confirm-title"
		>
			<div
				className="modula-image-metadata-modal-shell__backdrop"
				onClick={isBusy ? undefined : onCancel}
				aria-hidden="true"
			/>
			<div className="modula-image-metadata-modal-shell__panel modula-settings-editor-confirm-modal__panel">
				<div className="modula-image-metadata-modal__header">
					<h2
						id="modula-gallery-type-confirm-title"
						className="modula-image-metadata-modal__title"
					>
						{__(
							'Change gallery layout?',
							'modula-best-grid-gallery'
						)}
					</h2>
					{!isBusy ? (
						<div className="modula-image-metadata-modal__header-actions">
							<Button
								variant="tertiary"
								onClick={onCancel}
								aria-label={__(
									'Close',
									'modula-best-grid-gallery'
								)}
							>
								×
							</Button>
						</div>
					) : null}
				</div>
				<div className="modula-settings-editor-confirm-modal__body">
					<p className="modula-settings-editor-confirm-modal__message">
						{__(
							'Changing the gallery layout will remove image focus (focal point and crop) from all images.',
							'modula-best-grid-gallery'
						)}
					</p>
				</div>
				<div className="modula-settings-editor-confirm-modal__footer">
					<Button
						variant="secondary"
						onClick={onCancel}
						disabled={isBusy}
					>
						{__('Cancel', 'modula-best-grid-gallery')}
					</Button>
					<Button
						variant="primary"
						onClick={onConfirm}
						disabled={isBusy}
						isBusy={isBusy}
					>
						{__('Continue', 'modula-best-grid-gallery')}
					</Button>
				</div>
			</div>
		</div>
	);

	return createPortal(node, document.body);
}
