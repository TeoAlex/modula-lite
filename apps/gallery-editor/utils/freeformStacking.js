/** Freeform paint order: one history step shared by the Stacking box and the canvas toolbar. */
import { __ } from '@wordpress/i18n';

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
