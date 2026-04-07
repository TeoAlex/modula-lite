/**
 * Placeholder for the live gallery preview (images + layout) — wired later.
 */
import { __ } from '@wordpress/i18n';

export default function GalleryPreviewPlaceholder() {
	return (
		<div
			className="modula-gallery-takeover__preview-placeholder"
			role="region"
			aria-label={__('Gallery preview', 'modula-best-grid-gallery')}
		>
			<p className="modula-gallery-takeover__preview-placeholder-title">
				{__('Preview', 'modula-best-grid-gallery')}
			</p>
			<p className="modula-gallery-takeover__preview-placeholder-hint">
				{__(
					'Live preview will appear here. Upload and arrange images in the classic gallery area until this is connected.',
					'modula-best-grid-gallery'
				)}
			</p>
		</div>
	);
}
