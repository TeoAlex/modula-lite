/**
 * Animation catalog (`npm run generate:settings-schemas` / `build:gallery-editor`):
 * hover builder primitives, built-in presets and the curated Motion menus.
 * Source: includes/v2/motion/data/animation-catalog.php, which PHP reads too.
 */
import catalog from '../generated/modula-animation-catalog';

/** Gallery types value meaning "every gallery type". */
export const ALL_GALLERY_TYPES = 'all';

/**
 * @typedef {Object} AnimationPrimitive
 * @property {string}         id              Stored id (a `hover.builder` value).
 * @property {string}         label           Builder menu label.
 * @property {string[]}       triggers        When it plays: `hover`.
 * @property {boolean}        scalesWithSpeed Its timing follows the Motion speed.
 * @property {'all'|string[]} galleryTypes    Gallery types it supports.
 * @property {boolean}        pro             Needs Compatible Pro.
 */

/**
 * @typedef {Object} AnimationPreset
 * @property {string}             id             Stored id (`sourcePresetId`).
 * @property {'hover'|'entrance'} kind           Which Motion menu it belongs to.
 * @property {string}             label          Builder menu label.
 * @property {string}             description    One-line summary.
 * @property {'all'|string[]}     galleryTypes   Gallery types it supports.
 * @property {boolean}            pro            Locked in Lite.
 * @property {string[]}           recommendedFor Gallery types it is recommended for.
 * @property {Object}             composition    What applying it writes: `builder` (`hover.builder`) and `hover` (overlay colour and opacity).
 */

/**
 * @param {'card'|'graphic'|'layer'} kind
 * @return {AnimationPrimitive[]} The kind's primitives in menu order; empty for an unknown kind.
 */
export function getAnimationPrimitives(kind) {
	return catalog.primitives[kind]?.items ?? [];
}

/**
 * @param {'hover'|'entrance'} kind
 * @return {AnimationPreset[]} Presets in catalog order.
 */
export function getAnimationPresets(kind) {
	return catalog.presets.filter((preset) => preset.kind === kind);
}

/**
 * The curated Motion menu: entries whose preset exists today, in menu order.
 * Entries a later ticket still adds (`pending`) are left out.
 *
 * @param {'hover'|'entrance'} kind
 * @return {{ id: string, label: string }[]} Menu entries with their short labels.
 */
export function getMotionMenu(kind) {
	const items = catalog.menus[kind]?.items ?? [];
	return items
		.filter((item) => item.pending === undefined)
		.map(({ id, label }) => ({ id, label }));
}

/**
 * @param {'hover'|'entrance'} kind
 * @param {string}             galleryType `general.type`.
 * @return {boolean} The Motion menu for this kind is hidden for the gallery type.
 */
export function isMotionMenuHiddenForType(kind, galleryType) {
	const hidden = catalog.menus[kind]?.hiddenForTypes ?? [];
	return hidden.includes(galleryType);
}

/**
 * @param {AnimationPrimitive|AnimationPreset} entry
 * @param {string}                             galleryType `general.type`.
 * @return {boolean} The entry supports the gallery type.
 */
export function supportsGalleryType(entry, galleryType) {
	const types = entry.galleryTypes;
	return (
		types === ALL_GALLERY_TYPES ||
		(Array.isArray(types) && types.includes(galleryType))
	);
}
