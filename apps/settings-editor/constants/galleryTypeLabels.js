import { __ } from '@wordpress/i18n';

/**
 * Labels for `general.type` (v2 layout). Must match enum in modula-settings-schema-v2.json.
 *
 * @return {Record<string, string>} Localized labels keyed by gallery type enum value.
 */
export function getGalleryTypeOptionLabels() {
	return {
		grid: __('Grid', 'modula-best-grid-gallery'),
		'uniform-grid': __('Uniform grid', 'modula-best-grid-gallery'),
		'creative-gallery': __('Creative gallery', 'modula-best-grid-gallery'),
		'custom-grid': __('Custom grid', 'modula-best-grid-gallery'),
		slider: __('Slider', 'modula-best-grid-gallery'),
		video: __('Video', 'modula-best-grid-gallery'),
		bnb: __('BnB', 'modula-best-grid-gallery'),
		'justified-grid': __('Justified grid', 'modula-best-grid-gallery'),
		'parallax-masonry': __('Parallax masonry', 'modula-best-grid-gallery'),
		story: __('Story', 'modula-best-grid-gallery'),
	};
}
