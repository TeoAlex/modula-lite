import { __ } from '@wordpress/i18n';

/**
 * Responsive group + slider breakpoint labels (grid uses columns; slider uses slides per breakpoint).
 *
 * @param {Object} field Raw form-schema field.
 * @return {Object} Patched field or the original when unchanged.
 */
export function patchResponsiveAndSliderBreakpointFields(field) {
	const path = field.groupedPath || '';
	if (path === 'responsive.enableResponsive') {
		return {
			...field,
			editorLabel: __(
				'Custom responsiveness',
				'modula-best-grid-gallery'
			),
			schema: {
				...field.schema,
				description: __(
					'When enabled, use different column counts on smaller screens for grid galleries, or different slide counts for slider galleries.',
					'modula-best-grid-gallery'
				),
			},
		};
	}
	if (path === 'slider.tabletSlides') {
		return {
			...field,
			editorLabel: __('Slides to show', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'slider.tabletScrolls') {
		return {
			...field,
			editorLabel: __('Slides to scroll', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'slider.mobileSlides') {
		return {
			...field,
			editorLabel: __('Slides to show', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'slider.mobileScrolls') {
		return {
			...field,
			editorLabel: __('Slides to scroll', 'modula-best-grid-gallery'),
		};
	}
	return field;
}
