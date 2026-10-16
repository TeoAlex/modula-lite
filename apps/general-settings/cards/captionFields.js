/**
 * The Smart Captions "Fill in" choices after one is checked or unchecked.
 * At least one stays checked: unchecking the last one is refused.
 *
 * @param {Object<string, boolean>} selected Whether each field is checked.
 * @param {string}                  field    Field that changed.
 * @param {boolean}                 checked  Its new state.
 * @return {Object<string, boolean>} The new choices, or `selected` when refused.
 */
export function toggledCaptionFields(selected, field, checked) {
	const next = { ...selected, [field]: checked };

	return Object.values(next).some(Boolean) ? next : selected;
}
