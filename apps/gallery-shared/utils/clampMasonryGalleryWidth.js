/**
 * Masonry (gallery type `grid`) width guardrail: percent values cannot exceed 100%.
 *
 * Bare numbers / px stay unchanged (e.g. `150` → 150px, `150px` → 150px).
 * Only values whose last character is `%` are clamped (e.g. `130%` → `100%`).
 *
 * @package
 */

/**
 * @param {unknown} raw         general.width
 * @param {unknown} galleryType general.type (`grid` = Masonry in the UI)
 * @return {unknown} Original value, or `100%` when clamped.
 */
export function clampMasonryGalleryWidth(raw, galleryType) {
	if (String(galleryType ?? '').trim() !== 'grid') {
		return raw;
	}
	if (raw === undefined || raw === null) {
		return raw;
	}
	const s = String(raw).trim();
	if (!s || s.charAt(s.length - 1) !== '%') {
		return raw;
	}
	const num = parseFloat(s.slice(0, -1).trim());
	if (!Number.isFinite(num) || num <= 100) {
		return raw;
	}
	return '100%';
}
