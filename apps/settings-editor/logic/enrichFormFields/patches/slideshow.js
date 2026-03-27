import { __ } from '@wordpress/i18n';

export function patchSlideshowFields(field) {
	const path = field.groupedPath || '';
	if (path === 'slideshow.enableSlideshow') {
		return {
			...field,
			editorLabel: __('Slideshow', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'slideshow.enableAutoplay') {
		return {
			...field,
			editorLabel: __('Autoplay', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'slideshow.pauseOnHover') {
		return {
			...field,
			editorLabel: __(
				'Pause on hover',
				'modula-best-grid-gallery'
			),
		};
	}
	if (path === 'slideshow.slideshowSpeed') {
		return {
			...field,
			editorLabel: __(
				'Time between slides',
				'modula-best-grid-gallery'
			),
		};
	}
	return field;
}
