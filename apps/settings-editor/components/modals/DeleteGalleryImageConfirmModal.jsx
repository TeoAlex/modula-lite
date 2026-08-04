/**
 * Confirm removing a single gallery image from the live preview.
 */
import { useCallback } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Button } from '@wordpress/components';
import GalleryModal from '../gallery-modal/GalleryModal';

/**
 * @param {Object}     props
 * @param {boolean}    props.isOpen
 * @param {boolean}    props.isBusy
 * @param {boolean}    [props.isVideoItem]
 * @param {() => void} props.onCancel
 * @param {() => void} props.onConfirm
 */
export default function DeleteGalleryImageConfirmModal({
	isOpen,
	isBusy,
	isVideoItem = false,
	onCancel,
	onConfirm,
}) {
	const focusConfirmButton = useCallback((node) => {
		node?.focus();
	}, []);

	return (
		<GalleryModal
			isOpen={isOpen}
			onClose={onCancel}
			size="small"
			titleId="modula-delete-gallery-image-confirm-title"
			title={
				isVideoItem
					? __('Delete video?', 'modula-best-grid-gallery')
					: __('Delete image?', 'modula-best-grid-gallery')
			}
			className="modula-settings-editor-confirm-modal"
			panelClassName="modula-settings-editor-confirm-modal__panel"
			bodyClassName="modula-settings-editor-confirm-modal__body"
			closeOnBackdropClick={!isBusy}
			showClose={!isBusy}
			footerRight={
				<>
					<Button
						variant="tertiary"
						className="modula-gallery-modal__footer-cancel"
						onClick={onCancel}
						disabled={isBusy}
					>
						{__('Cancel', 'modula-best-grid-gallery')}
					</Button>
					<Button
						ref={focusConfirmButton}
						variant="primary"
						className="modula-gallery-modal__footer-primary modula-gallery-modal__footer-destructive"
						isDestructive
						onClick={onConfirm}
						disabled={isBusy}
						isBusy={isBusy}
					>
						{__('Delete', 'modula-best-grid-gallery')}
					</Button>
				</>
			}
		>
			<p className="modula-settings-editor-confirm-modal__message">
				{isVideoItem
					? __(
							'Remove this video from the gallery? This action cannot be undone.',
							'modula-best-grid-gallery'
						)
					: __(
							'Remove this image from the gallery? This action cannot be undone.',
							'modula-best-grid-gallery'
						)}
			</p>
		</GalleryModal>
	);
}
