/**
 * The gallery ID a `gallery` attribute value names, or '' when it names none. 'none' is the Divi 4
 * module's default, carried over by Divi conversion; anything but a positive whole number names no
 * gallery.
 *
 * @param {*} value Stored attribute value.
 * @return {string} Gallery ID.
 */
export function galleryIdFromValue(value) {
	const galleryId =
		'string' === typeof value || 'number' === typeof value
			? String(value).trim()
			: '';
	return /^[1-9]\d*$/.test(galleryId) ? galleryId : '';
}
