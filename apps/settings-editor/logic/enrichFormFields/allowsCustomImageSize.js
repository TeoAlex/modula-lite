/**
 * Whether the image-size select includes “Custom dimensions” (from `sliderImageSizes`).
 * Set on `control.allowsCustomImageSize`; per-path default when omitted.
 *
 * @param {Object} field Raw form-schema field (`groupedPath`, `control`).
 * @return {boolean}
 */
export function resolveAllowsCustomImageSize(field) {
	const path = field.groupedPath || '';
	const explicit = field.control?.allowsCustomImageSize;
	if (typeof explicit === 'boolean') {
		return explicit;
	}
	if (path === 'download.downloadImageSizes') {
		return false;
	}
	if (path === 'slider.imageSize') {
		return true;
	}
	return true;
}
