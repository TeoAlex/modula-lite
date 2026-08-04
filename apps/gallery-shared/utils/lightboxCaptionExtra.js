/**
 * Generic lightbox caption append for Pro extensions (opaque HTML).
 * Lite does not interpret EXIF/licensing/etc. — only concatenates when present.
 *
 * @package
 */

/**
 * @param {string} caption Base caption HTML/text.
 * @param {string} extraHtml Opaque HTML fragment from an extension.
 * @returns {string}
 */
export function mergeLightboxCaptionWithExtra(caption, extraHtml) {
	const base = typeof caption === 'string' ? caption : '';
	const extra = typeof extraHtml === 'string' ? extraHtml.trim() : '';
	if (!extra) {
		return base;
	}
	if (!base) {
		return extra;
	}
	return base + extra;
}

/**
 * @param {unknown} row Gallery item / bootstrap row.
 * @returns {string}
 */
export function resolveCaptionExtraHtmlFromRow(row) {
	if (!row || typeof row !== 'object') {
		return '';
	}
	const raw = row.captionExtraHtml;
	return typeof raw === 'string' ? raw : '';
}
