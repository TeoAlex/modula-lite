import { __ } from '@wordpress/i18n';

/** Cursor slug => label (aligned with Pro `modula_pro_cursor()` / Lite CPT labels). */
const HOVER_CURSOR_OPTION_LABELS = {
	pointer: __('Pointer', 'modula-best-grid-gallery'),
	'zoom-in': __('Magnifying Glass', 'modula-best-grid-gallery'),
	wait: __('Loading', 'modula-best-grid-gallery'),
	cell: __('Cell', 'modula-best-grid-gallery'),
	crosshair: __('Crosshair', 'modula-best-grid-gallery'),
	'nesw-resize': __('Resize 1', 'modula-best-grid-gallery'),
	'nwse-resize': __('Resize 2', 'modula-best-grid-gallery'),
	custom: __('Custom', 'modula-best-grid-gallery'),
};

/**
 * Hover tab: effect picker uses PHP-localized catalog (modulaSettingsEditor.hoverEffects).
 *
 * @param {Object} field Raw form-schema field.
 * @return {Object} Patched field or the original when unchanged.
 */
export function patchHoverTabFields(field) {
	const { groupedPath } = field;
	if (groupedPath === 'hover.cursor') {
		return {
			...field,
			editorLabel: __('Cursor icon', 'modula-best-grid-gallery'),
			control: {
				...field.control,
				optionLabels: {
					...HOVER_CURSOR_OPTION_LABELS,
					...(field.control?.optionLabels || {}),
				},
			},
		};
	}
	if (groupedPath === 'hover.uploadCursor') {
		return {
			...field,
			editorLabel: __('Upload cursor', 'modula-best-grid-gallery'),
		};
	}
	if (groupedPath === 'hover.effect') {
		return {
			...field,
			editorLabel: __('Hover effect', 'modula-best-grid-gallery'),
			control: {
				...field.control,
				kind: 'hoverEffect',
			},
			schema: {
				...field.schema,
				description: '',
			},
		};
	}
	return field;
}
