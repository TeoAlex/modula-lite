/**
 * Header for the image metadata modal: title, filename/id, prev/next, close.
 */
import { __, sprintf } from '@wordpress/i18n';
import { Button } from '@wordpress/components';
import { Icon, image } from '@wordpress/icons';

/**
 * @param {Object}     props
 * @param {string}     props.filename
 * @param {number}     props.attachmentId
 * @param {boolean}    props.hasPrev
 * @param {boolean}    props.hasNext
 * @param {() => void} props.onPrevious
 * @param {() => void} props.onNext
 * @param {() => void} props.onClose
 */
export default function ImageMetadataModalHeader({
	filename,
	attachmentId,
	hasPrev,
	hasNext,
	onPrevious,
	onNext,
	onClose,
}) {
	const metaParts = [];
	if (filename) {
		metaParts.push(filename);
	}
	if (attachmentId) {
		metaParts.push(
			sprintf(
				/* translators: %d: WordPress attachment ID */
				__('ID: %d', 'modula-best-grid-gallery'),
				attachmentId
			)
		);
	}

	return (
		<header className="modula-image-metadata-modal__header">
			<div className="modula-image-metadata-modal__header-main">
				<Icon
					icon={image}
					size={22}
					className="modula-image-metadata-modal__header-icon"
				/>
				<div className="modula-image-metadata-modal__header-text">
					<h2
						id="modula-image-metadata-modal-title"
						className="modula-image-metadata-modal__title"
					>
						{__('Edit image', 'modula-best-grid-gallery')}
					</h2>
					{metaParts.length ? (
						<p className="modula-image-metadata-modal__header-meta">
							{metaParts.join(' • ')}
						</p>
					) : null}
				</div>
			</div>
			<div className="modula-image-metadata-modal__header-actions">
				<Button
					variant="secondary"
					disabled={!hasPrev}
					onClick={onPrevious}
				>
					‹ {__('Previous', 'modula-best-grid-gallery')}
				</Button>
				<Button
					variant="secondary"
					disabled={!hasNext}
					onClick={onNext}
				>
					{__('Next', 'modula-best-grid-gallery')} ›
				</Button>
				<Button
					variant="tertiary"
					className="modula-image-metadata-modal__close"
					onClick={onClose}
					aria-label={__('Close', 'modula-best-grid-gallery')}
				>
					×
				</Button>
			</div>
		</header>
	);
}
