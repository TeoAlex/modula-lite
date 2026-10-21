/** Freeform paint order: the steps and the history step shared by the Stacking box and the canvas toolbar. */
import { __ } from '@wordpress/i18n';

/**
 * Stacking steps with the canvas wording, in the canvas order. `action` is a
 * `changeFreeformStacking` step; `icon` is the canvas toolbar glyph (SVG path),
 * present only for the steps the selected tile's toolbar shows.
 *
 * @type {Array<{action: string, label: string, icon?: string}>}
 */
export const FREEFORM_STACKING_STEPS = [
	{
		action: 'front',
		label: __('Bring to front', 'modula-best-grid-gallery'),
		icon: 'M4 4h11v11H4zM9 9h11v11H9z',
	},
	{
		action: 'forward',
		label: __('Move forward', 'modula-best-grid-gallery'),
		icon: 'M4 9h11v11H4zM9 4h11v11',
	},
	{
		action: 'backward',
		label: __('Move backward', 'modula-best-grid-gallery'),
		icon: 'M9 4h11v11H9zM4 9v11h11',
	},
	{
		action: 'back',
		label: __('Send to back', 'modula-best-grid-gallery'),
	},
];

/** The steps the selected tile's canvas toolbar shows. */
export const FREEFORM_TOOLBAR_STACKING_STEPS = FREEFORM_STACKING_STEPS.filter(
	(step) => step.icon
);

/**
 * @param {Object}   form       Gallery settings form.
 * @param {Object}   undoRedo   Settings history (`commitSettingsStep`).
 * @param {Object[]} placements Composition returned by `changeFreeformStacking`.
 */
export function commitFreeformStacking(form, undoRedo, placements) {
	undoRedo.commitSettingsStep(
		__('Change stacking', 'modula-best-grid-gallery'),
		() => form.setFieldValue('freeform.placements', placements)
	);
}
