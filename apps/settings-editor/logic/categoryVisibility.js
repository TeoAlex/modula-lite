/**
 * Which top-level settings categories appear in the sidebar for the current gallery type.
 *
 * Gallery-type matrix (high level — field-level rules remain in form-rules.json):
 * - **grid / uniform / justified / parallax / creative / custom**: Gallery & layout (general + layout + responsive),
 *   lightbox, filters, pagination, etc.; Layout fields use gutters/dimensions per type.
 * - **slider**: All `slider` schema fields render under **Gallery & layout** (with general / layout / responsive); **Playback** is only **slideshow** timing.
 *   Layout grid fields stay hidden for slider where rules say so — empty group cards are not rendered.
 * - **video**: **Video** category (gallery-level video options) only when `general.type` is `video`.
 * - **bnb / story**: Field rules gate layout/slider-specific paths; extend form-rules when adding types.
 */

import { evaluateWhen } from './fieldVisibility';

/**
 * @param {{ name: string, visibleWhen?: object }}  category
 * @param {Record<string, Record<string, unknown>>} groupedValues TanStack form values (grouped shape).
 * @return {boolean}
 */
export function isCategoryVisible(category, groupedValues) {
	if (!category.visibleWhen) {
		return true;
	}
	return evaluateWhen(category.visibleWhen, groupedValues);
}

/**
 * @param {Array<{ name: string, visibleWhen?: object }>} categories
 * @param {Record<string, Record<string, unknown>>}       groupedValues
 * @return {typeof categories}
 */
export function getVisibleCategories(categories, groupedValues) {
	return categories.filter((c) => isCategoryVisible(c, groupedValues));
}
