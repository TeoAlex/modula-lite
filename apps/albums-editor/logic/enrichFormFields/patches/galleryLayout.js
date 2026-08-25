import { getModulaAlbumsEditorConfig } from '../../../config/modulaAlbumsEditorConfig';

/**
 * Layout: image size options come from PHP-localized `modulaAlbumsEditor.gridImageSizes`.
 *
 * @param {Object} field Field being enriched.
 */
export function patchGalleryAndLayoutFields(field) {
	const { groupedPath } = field;
	if (groupedPath === 'layout.gridImageSize') {
		const cfg = getModulaAlbumsEditorConfig().gridImageSizes;
		if (cfg && typeof cfg === 'object' && !Array.isArray(cfg)) {
			const options = Object.keys(cfg);
			return {
				...field,
				control: {
					kind: 'select',
					options,
					optionLabels: { ...cfg },
				},
			};
		}
	}
	return field;
}
