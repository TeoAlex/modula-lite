/**
 * Shown when Image click behavior is not Fancybox (legacy modes).
 * Prefer live-gallery preview in takeover; sidebar copy explains simple-link
 * modes under Image click behavior. This remains for any non-gallery host.
 */
import { __ } from '@wordpress/i18n';
import { collectGalleryImageRowsForLightboxPreview } from 'gallery-shared/utils/collectGalleryImageRowsForLightboxPreview';
import { normalizeLightboxClickMode } from './SimpleLinkLightboxPreviewNotice';

/**
 * @param {string} mode
 * @returns {string}
 */
function getFallbackMessage(mode) {
	switch (mode) {
		case 'direct':
			return __(
				'Direct link to image file: clicking a tile opens the full image file in the browser (test it in the live gallery preview).',
				'modula-best-grid-gallery'
			);
		case 'external-url':
			return __(
				'External URL: clicking a tile opens the custom URL from each image’s Link & display settings (test it in the live gallery preview).',
				'modula-best-grid-gallery'
			);
		case 'attachment-page':
			return __(
				'Attachment page: clicking a tile opens the WordPress attachment page (or the custom URL when set).',
				'modula-best-grid-gallery'
			);
		case 'no-link':
		case '':
			return __(
				'No link: tiles do not open a lightbox. Per-image links in Link & display still work when set.',
				'modula-best-grid-gallery'
			);
		default:
			return __(
				'Set Image click behavior to “Open in lightbox” to preview Fancybox settings here.',
				'modula-best-grid-gallery'
			);
	}
}

/**
 * @param {{ items: unknown[], lightboxMode?: string }} props
 */
export default function LightboxPreviewFallback({ items, lightboxMode = '' }) {
	const rows = collectGalleryImageRowsForLightboxPreview(items);
	const sample = rows[0];
	const message = getFallbackMessage(
		normalizeLightboxClickMode(lightboxMode)
	);

	return (
		<div className="modula-gallery-takeover__lightbox-preview modula-gallery-takeover__lightbox-preview--fallback">
			<p>{message}</p>
			{sample?.src ? (
				<img
					className="modula-gallery-takeover__lightbox-preview-sample"
					src={sample.src}
					alt={sample.alt || ''}
				/>
			) : null}
		</div>
	);
}
