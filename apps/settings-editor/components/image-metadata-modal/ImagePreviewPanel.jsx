/**
 * Left preview column: thumbnail, file chips, and informational notice.
 */
import { __ } from '@wordpress/i18n';
import { Notice } from '@wordpress/components';
import { buildImageMetadataPreviewChips } from '../../utils/imageMetadataPreviewMeta';

/**
 * @param {Object}                props
 * @param {string}                props.previewSrc
 * @param {Object|null|undefined} props.item
 * @param {Object|null|undefined} props.media
 */
export default function ImagePreviewPanel({ previewSrc, item, media }) {
	const chips = buildImageMetadataPreviewChips(item, media);
	const chipValues = [
		chips.filename,
		chips.dimensions,
		chips.fileType,
		chips.fileSize,
	].filter(Boolean);

	return (
		<aside className="modula-image-metadata-modal__preview-panel">
			{previewSrc ? (
				<div className="modula-image-metadata-modal__preview-frame">
					<img
						src={previewSrc}
						alt=""
						className="modula-image-metadata-modal__thumb"
					/>
				</div>
			) : (
				<div
					className="modula-image-metadata-modal__preview-frame modula-image-metadata-modal__preview-frame--empty"
					aria-hidden="true"
				/>
			)}

			{chipValues.length ? (
				<ul className="modula-image-metadata-modal__meta-chips">
					{chipValues.map((value) => (
						<li
							key={value}
							className="modula-image-metadata-modal__meta-chip"
						>
							{value}
						</li>
					))}
				</ul>
			) : null}

			<Notice
				className="modula-image-metadata-modal__preview-notice"
				status="info"
				isDismissible={false}
			>
				{__(
					'These fields update the WordPress Media Library item. Title, alt text and caption are shared metadata and may affect this image anywhere it is used on the site.',
					'modula-best-grid-gallery'
				)}
			</Notice>
		</aside>
	);
}
