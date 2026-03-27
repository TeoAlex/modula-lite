import { __ } from '@wordpress/i18n';

/** Labels aligned with Pro `includes/extensions/zoom/admin/class-gallery-settings.php`. */
const ZOOM_TYPE_LABELS = {
	window: __('Basic', 'modula-best-grid-gallery'),
	inner: __('Inner', 'modula-best-grid-gallery'),
	lens: __('Lens', 'modula-best-grid-gallery'),
};

const ZOOM_EFFECT_LABELS = {
	none: __('No effect', 'modula-best-grid-gallery'),
	fade_in: __('Fade in', 'modula-best-grid-gallery'),
	fade_out: __('Fade out', 'modula-best-grid-gallery'),
	fade_in_out: __('Fade in/out', 'modula-best-grid-gallery'),
	easing: __('Easing', 'modula-best-grid-gallery'),
};

const ZOOM_WINDOW_POS_LABELS = {
	upper_left: __('Upper left', 'modula-best-grid-gallery'),
	upper_right: __('Upper right', 'modula-best-grid-gallery'),
	lower_left: __('Lower left', 'modula-best-grid-gallery'),
	lower_right: __('Lower right', 'modula-best-grid-gallery'),
};

const ZOOM_SIZE_LABELS = {
	small: __('Small', 'modula-best-grid-gallery'),
	medium: __('Medium', 'modula-best-grid-gallery'),
	large: __('Large', 'modula-best-grid-gallery'),
	xlarge: __('Extra large', 'modula-best-grid-gallery'),
};

const ZOOM_LENS_SHAPE_LABELS = {
	round: __('Round', 'modula-best-grid-gallery'),
	square: __('Square', 'modula-best-grid-gallery'),
};

/**
 * Zoom (Pro elevateZoom): master toggle label + select option labels.
 *
 * @param {Object} field Raw form-schema field.
 * @return {Object} Patched field or the original when unchanged.
 */
export function patchZoomFields(field) {
	const path = field.groupedPath || '';

	if (path === 'zoom.enableZoom') {
		return {
			...field,
			editorLabel: __('Zoom', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'zoom.zoomOnHover') {
		return {
			...field,
			editorLabel: __('Zoom on hover', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'zoom.zoomType') {
		const opt = field.control?.options || ['window', 'inner', 'lens'];
		const merged = {};
		for (const k of opt) {
			merged[k] = ZOOM_TYPE_LABELS[k] ?? k;
		}
		return {
			...field,
			editorLabel: __('Type of zoom', 'modula-best-grid-gallery'),
			control: {
				...field.control,
				kind: 'select',
				options: opt,
				optionLabels: merged,
			},
		};
	}
	if (path === 'zoom.zoomEffect') {
		const opt = field.control?.options || [
			'none',
			'fade_in',
			'fade_out',
			'fade_in_out',
			'easing',
		];
		const merged = {};
		for (const k of opt) {
			merged[k] = ZOOM_EFFECT_LABELS[k] ?? k;
		}
		return {
			...field,
			editorLabel: __('Zoom effect', 'modula-best-grid-gallery'),
			control: {
				...field.control,
				kind: 'select',
				options: opt,
				optionLabels: merged,
			},
		};
	}
	if (path === 'zoom.zoomWindowPosition') {
		const opt = field.control?.options || [
			'upper_left',
			'upper_right',
			'lower_left',
			'lower_right',
		];
		const merged = {};
		for (const k of opt) {
			merged[k] = ZOOM_WINDOW_POS_LABELS[k] ?? k;
		}
		return {
			...field,
			editorLabel: __('Zoom window position', 'modula-best-grid-gallery'),
			control: {
				...field.control,
				kind: 'select',
				options: opt,
				optionLabels: merged,
			},
		};
	}
	if (path === 'zoom.zoomWindowSize') {
		const opt = field.control?.options || [
			'small',
			'medium',
			'large',
			'xlarge',
		];
		const merged = {};
		for (const k of opt) {
			merged[k] = ZOOM_SIZE_LABELS[k] ?? k;
		}
		return {
			...field,
			editorLabel: __('Zoom window size', 'modula-best-grid-gallery'),
			control: {
				...field.control,
				kind: 'select',
				options: opt,
				optionLabels: merged,
			},
		};
	}
	if (path === 'zoom.zoomLensSize') {
		const opt = field.control?.options || [
			'small',
			'medium',
			'large',
			'xlarge',
		];
		const merged = {};
		for (const k of opt) {
			merged[k] = ZOOM_SIZE_LABELS[k] ?? k;
		}
		return {
			...field,
			editorLabel: __('Lens size', 'modula-best-grid-gallery'),
			control: {
				...field.control,
				kind: 'select',
				options: opt,
				optionLabels: merged,
			},
		};
	}
	if (path === 'zoom.zoomLensShape') {
		const opt = field.control?.options || ['round', 'square'];
		const merged = {};
		for (const k of opt) {
			merged[k] = ZOOM_LENS_SHAPE_LABELS[k] ?? k;
		}
		return {
			...field,
			editorLabel: __('Zoom lens shape', 'modula-best-grid-gallery'),
			control: {
				...field.control,
				kind: 'select',
				options: opt,
				optionLabels: merged,
			},
		};
	}
	if (path === 'zoom.zoomTintColor') {
		return {
			...field,
			editorLabel: __('Tint color', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'zoom.zoomTintOpacity') {
		return {
			...field,
			editorLabel: __('Tint opacity', 'modula-best-grid-gallery'),
			control: {
				...field.control,
				kind: 'range',
				min: field.control?.min ?? 0,
				max: field.control?.max ?? 100,
				step: field.control?.step ?? 1,
			},
		};
	}
	return field;
}
