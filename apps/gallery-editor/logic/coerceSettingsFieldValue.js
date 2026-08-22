/**
 * Coerce / clamp settings field values before writing into the form.
 *
 * @package
 */

import { clampMasonryGalleryWidth } from 'gallery-shared/utils/clampMasonryGalleryWidth';

/**
 * @param {import('@tanstack/react-form').FormApi} form
 * @param {string}                                 groupedPath
 * @param {unknown}                                value
 * @return {unknown}
 */
export function coerceSettingsFieldValue(form, groupedPath, value) {
	if (groupedPath === 'general.width') {
		return clampMasonryGalleryWidth(
			value,
			form?.state?.values?.general?.type
		);
	}
	return value;
}
