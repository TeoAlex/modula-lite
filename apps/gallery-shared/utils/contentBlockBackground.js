/**
 * Content block tile background image + color overlay helpers (editor + front).
 *
 * @package
 */

import { DEFAULT_CONTENT_BLOCK_BACKGROUND } from './contentBlockContrast';

/** Default overlay strength when a background image is set (0–100). */
export const DEFAULT_BLOCK_BACKGROUND_OVERLAY_OPACITY = 45;

/** @type {readonly string[]} */
export const BLOCK_BACKGROUND_SIZE_PRESETS = Object.freeze([
	'cover',
	'contain',
	'auto',
]);

/** @type {readonly string[]} */
export const BLOCK_BACKGROUND_POSITION_PRESETS = Object.freeze([
	'center',
	'top',
	'bottom',
	'left',
	'right',
	'top left',
	'top right',
	'bottom left',
	'bottom right',
]);

/** @type {readonly string[]} */
export const BLOCK_BACKGROUND_REPEAT_PRESETS = Object.freeze([
	'no-repeat',
	'repeat',
	'repeat-x',
	'repeat-y',
]);

export const DEFAULT_BLOCK_BACKGROUND_SIZE = 'cover';
export const DEFAULT_BLOCK_BACKGROUND_POSITION = 'center';
export const DEFAULT_BLOCK_BACKGROUND_REPEAT = 'no-repeat';

/**
 * @param {unknown} raw
 * @return {number} Positive attachment ID or 0.
 */
export function normalizeBlockBackgroundImageId(raw) {
	const n = parseInt(String(raw ?? ''), 10);
	return Number.isFinite(n) && n > 0 ? n : 0;
}

/**
 * @param {unknown} raw
 * @return {number} Clamped 0–100.
 */
export function normalizeBlockBackgroundOverlayOpacity(raw) {
	const n = Number(raw);
	if (!Number.isFinite(n)) {
		return DEFAULT_BLOCK_BACKGROUND_OVERLAY_OPACITY;
	}
	return Math.max(0, Math.min(100, Math.round(n)));
}

/**
 * @param {unknown} raw
 * @param {readonly string[]} allowed
 * @param {string} fallback
 * @return {string}
 */
function normalizePreset(raw, allowed, fallback) {
	const value = String(raw || '')
		.trim()
		.toLowerCase();
	return allowed.includes(value) ? value : fallback;
}

/**
 * @param {unknown} raw
 * @return {string}
 */
export function normalizeBlockBackgroundSize(raw) {
	return normalizePreset(
		raw,
		BLOCK_BACKGROUND_SIZE_PRESETS,
		DEFAULT_BLOCK_BACKGROUND_SIZE
	);
}

/**
 * @param {unknown} raw
 * @return {string}
 */
export function normalizeBlockBackgroundPosition(raw) {
	return normalizePreset(
		raw,
		BLOCK_BACKGROUND_POSITION_PRESETS,
		DEFAULT_BLOCK_BACKGROUND_POSITION
	);
}

/**
 * @param {unknown} raw
 * @return {string}
 */
export function normalizeBlockBackgroundRepeat(raw) {
	return normalizePreset(
		raw,
		BLOCK_BACKGROUND_REPEAT_PRESETS,
		DEFAULT_BLOCK_BACKGROUND_REPEAT
	);
}

/**
 * @param {string} hex `#rgb` or `#rrggbb`
 * @return {{ r: number, g: number, b: number } | null}
 */
function parseHexRgb(hex) {
	const raw = String(hex || '')
		.trim()
		.replace(/^#/, '');
	if (!raw) {
		return null;
	}
	const h =
		raw.length === 3
			? raw[0] + raw[0] + raw[1] + raw[1] + raw[2] + raw[2]
			: raw;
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
 * @param {string} hex
 * @param {number} opacityPct 0–100
 * @return {string} `rgba(...)` or empty when hex invalid.
 */
export function hexToRgba(hex, opacityPct) {
	const rgb = parseHexRgb(hex);
	if (!rgb) {
		return '';
	}
	const a = Math.max(0, Math.min(100, Number(opacityPct) || 0)) / 100;
	return `rgba(${rgb.r},${rgb.g},${rgb.b},${a})`;
}

/**
 * Build CSS background style for a content block tile.
 *
 * @param {Object}  opts
 * @param {string}  [opts.color]     Background / overlay hex.
 * @param {string}  [opts.imageUrl]  Resolved attachment URL (empty = solid color only).
 * @param {number}  [opts.opacity]   Overlay opacity 0–100 when image is set.
 * @param {string}  [opts.size]
 * @param {string}  [opts.position]
 * @param {string}  [opts.repeat]
 * @return {Object} React/CSS style object.
 */
export function buildContentBlockBackgroundStyle({
	color,
	imageUrl,
	opacity,
	size,
	position,
	repeat,
} = {}) {
	const raw =
		typeof color === 'string' && color.trim() ? color.trim() : '';
	const hasColor = Boolean(parseHexRgb(raw));
	const url = typeof imageUrl === 'string' ? imageUrl.trim() : '';

	if (!url) {
		return {
			backgroundColor: hasColor ? raw : DEFAULT_CONTENT_BLOCK_BACKGROUND,
		};
	}

	if (!hasColor) {
		const cssUrl = `url("${url.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}")`;
		return {
			backgroundColor: 'transparent',
			backgroundImage: cssUrl,
			backgroundSize: normalizeBlockBackgroundSize(size),
			backgroundPosition: normalizeBlockBackgroundPosition(position),
			backgroundRepeat: normalizeBlockBackgroundRepeat(repeat),
		};
	}

	const opacityPct = normalizeBlockBackgroundOverlayOpacity(opacity);
	const overlay =
		hexToRgba(raw, opacityPct) ||
		hexToRgba(DEFAULT_CONTENT_BLOCK_BACKGROUND, opacityPct);
	const cssUrl = `url("${url.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}")`;

	return {
		backgroundColor: raw,
		backgroundImage: `linear-gradient(${overlay}, ${overlay}), ${cssUrl}`,
		backgroundSize: normalizeBlockBackgroundSize(size),
		backgroundPosition: normalizeBlockBackgroundPosition(position),
		backgroundRepeat: normalizeBlockBackgroundRepeat(repeat),
	};
}

/**
 * Normalize background fields from a bootstrap / form row.
 *
 * @param {Object} row
 * @return {{
 *   blockBackgroundImageId: number,
 *   blockBackgroundImageUrl: string,
 *   blockBackgroundOverlayOpacity: number,
 *   blockBackgroundSize: string,
 *   blockBackgroundPosition: string,
 *   blockBackgroundRepeat: string,
 * }}
 */
export function normalizeContentBlockBackgroundFields(row) {
	const r = row && typeof row === 'object' ? row : {};
	return {
		blockBackgroundImageId: normalizeBlockBackgroundImageId(
			r.blockBackgroundImageId
		),
		blockBackgroundImageUrl:
			typeof r.blockBackgroundImageUrl === 'string'
				? r.blockBackgroundImageUrl.trim()
				: '',
		blockBackgroundOverlayOpacity: normalizeBlockBackgroundOverlayOpacity(
			r.blockBackgroundOverlayOpacity
		),
		blockBackgroundSize: normalizeBlockBackgroundSize(
			r.blockBackgroundSize
		),
		blockBackgroundPosition: normalizeBlockBackgroundPosition(
			r.blockBackgroundPosition
		),
		blockBackgroundRepeat: normalizeBlockBackgroundRepeat(
			r.blockBackgroundRepeat
		),
	};
}
