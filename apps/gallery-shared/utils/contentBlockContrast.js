/**
 * Defaults + contrast helpers for v2 content_block tiles (editor + front).
 *
 * @package
 */

/** New blocks: saturated fill that reads as “designed tile”, not WP admin chrome. */
export const DEFAULT_CONTENT_BLOCK_BACKGROUND = '#ffd43b';

function expandShortHex(h) {
	if (h.length === 3) {
		return h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
	}
	return h;
}

/**
 * @param {string} hex `#rgb` or `#rrggbb`
 * @return {{ r: number, g: number, b: number } | null} RGB or null if invalid.
 */
function parseRgb(hex) {
	const raw = String(hex || '')
		.trim()
		.replace(/^#/, '');
	if (!raw) {
		return null;
	}
	const h = raw.length === 3 ? expandShortHex(raw) : raw;
	if (!/^[0-9a-fA-F]{6}$/.test(h)) {
		return null;
	}
	return {
		r: parseInt(h.slice(0, 2), 16),
		g: parseInt(h.slice(2, 4), 16),
		b: parseInt(h.slice(4, 6), 16),
	};
}

/**
 * @param {number} s 0–255
 * @return {number} Linearized sRGB channel.
 */
function linearizeChannel(s) {
	const c = s / 255;
	return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/**
 * Relative luminance → pick readable foreground on solid backgrounds.
 *
 * @param {string} hex Background `#rgb` or `#rrggbb`
 * @return {string} High-contrast text color `#111111` or `#ffffff`.
 */
export function contrastingForegroundForBackground(hex) {
	const rgb = parseRgb(hex);
	if (!rgb) {
		return '#ffffff';
	}
	const L =
		0.2126 * linearizeChannel(rgb.r) +
		0.7152 * linearizeChannel(rgb.g) +
		0.0722 * linearizeChannel(rgb.b);
	return L > 0.45 ? '#111111' : '#ffffff';
}
