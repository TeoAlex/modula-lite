/**
 * Uniform grid tile shape presets (must match `layout.uniformGridTileAspect` in settings-v2-document.php).
 *
 * @package
 */

/** @type {Record<string, { css: string, ratio: number, label: string }>} */
const PRESETS = {
	square: { css: '1 / 1', ratio: 1, label: '1:1' },
	portrait: { css: '3 / 4', ratio: 3 / 4, label: '3:4' },
	landscape: { css: '4 / 3', ratio: 4 / 3, label: '4:3' },
};

/** Matches `layout.uniformGridTileAspectCustom` schema: 1–20 per part (e.g. 16:9). */
const RATIO_PART_MIN = 1;
const RATIO_PART_MAX = 20;

/**
 * @param {unknown} n
 * @param {number} fallback
 * @return {number}
 */
function sanitizeRatioPart(n, fallback) {
	const v = Math.round(Number(n));
	if (!Number.isFinite(v) || v < RATIO_PART_MIN) {
		return Math.min(RATIO_PART_MAX, Math.max(RATIO_PART_MIN, fallback));
	}
	return Math.min(RATIO_PART_MAX, Math.max(RATIO_PART_MIN, v));
}

/**
 * @param {string|undefined|null} rawAspect   - v2 `layout.uniformGridTileAspect`
 * @param {unknown}                 customDim - v2 `layout.uniformGridTileAspectCustom` { width, height }
 * @return {{ css: string, ratio: number, label: string }}
 */
export function resolveUniformGridTileAspect(rawAspect, customDim) {
	const mode = String(rawAspect || '')
		.trim()
		.toLowerCase();

	if (mode === 'custom') {
		const obj =
			customDim && typeof customDim === 'object' && !Array.isArray(customDim)
				? customDim
				: {};
		const w = sanitizeRatioPart(obj.width, 16);
		const h = sanitizeRatioPart(obj.height, 9);
		return {
			css: `${w} / ${h}`,
			ratio: w / h,
			label: `${w}:${h}`,
		};
	}

	return PRESETS[mode] || PRESETS.square;
}
