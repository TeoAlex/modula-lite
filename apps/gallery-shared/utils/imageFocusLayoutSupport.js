/**
 * Whether the settings-editor preview should offer “Image focus” for this gallery layout type.
 * Masonry grid (`grid`) uses variable tile shapes; focal crop is not offered there.
 *
 * @param {string|undefined|null} type - `gallery.config.type` / `general.type`
 * @return {boolean}
 */
export function isImageFocusSupportedForGalleryType(type) {
	if (!type || typeof type !== 'string') {
		return true;
	}
	return type !== 'grid';
}
