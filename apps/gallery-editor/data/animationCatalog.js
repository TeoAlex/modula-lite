/**
 * Animation catalog (`npm run generate:settings-schemas` / `build:gallery-editor`):
 * hover builder primitives, entrance motions, built-in presets and the curated
 * Motion menus. Source: includes/v2/motion/data/animation-catalog.php, which
 * PHP reads too; the gallery runtime plays the entrances from its own
 * projection (gallery-shared/motion/modula-motion-runtime.json).
 */
import catalog from '../generated/modula-animation-catalog';

/** Gallery types value meaning "every gallery type". */
export const ALL_GALLERY_TYPES = 'all';

/** Key of a menu's `recommended` table for every gallery type it does not list. */
const OTHER_GALLERY_TYPES = 'others';

/** Stored `motion.entrance` / `motion.hover`: the recommendation for the gallery type. */
export const MOTION_AUTO = 'auto';

/** Stored `motion.*`: the gallery's own loading effects or hover builder. */
export const MOTION_CUSTOM = 'custom';

/**
 * @typedef {Object} AnimationPrimitive
 * @property {string}         id              Stored id (a `hover.builder` value, or an entrance preset's motion).
 * @property {string}         label           Builder menu label.
 * @property {string[]}       triggers        When it plays: `hover`, or `in-view` for an entrance motion.
 * @property {boolean}        scalesWithSpeed Its timing follows the Motion speed.
 * @property {'all'|string[]} galleryTypes    Gallery types it supports.
 * @property {boolean}        pro             Needs Compatible Pro.
 */

/**
 * @typedef {Object} AnimationPreset
 * @property {string}             id           Stored id (`sourcePresetId`, `motion.*`).
 * @property {'hover'|'entrance'} kind         Which Motion menu it belongs to.
 * @property {string}             label        Builder menu label.
 * @property {string}             description  One-line summary.
 * @property {'all'|string[]}     galleryTypes Gallery types it supports.
 * @property {boolean}            pro          Locked in Lite.
 * @property {Object}             composition  Hover: what applying it writes, `builder` (`hover.builder`) and `hover` (overlay colour and opacity). Entrance: `entrance`, the entrance motion it plays; empty for None.
 */

/**
 * @param {'card'|'graphic'|'layer'|'entrance'} kind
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
 * A Motion choice's name: its short menu label (planned entries included, so
 * a recommendation can be named before its preset lands), else the preset's
 * own label for a preset the menu leaves out.
 *
 * @param {'hover'|'entrance'} kind
 * @param {string}             id   Preset id.
 * @return {string} Label; empty for an unknown id.
 */
export function getMotionChoiceLabel(kind, id) {
	const item = (catalog.menus[kind]?.items ?? []).find(
		(entry) => entry.id === id
	);
	if (item) {
		return item.label;
	}
	return (
		getAnimationPresets(kind).find((preset) => preset.id === id)?.label ??
		''
	);
}

/**
 * The preset the Motion menu recommends for a gallery type (its row of the
 * `recommended` table, else the `others` row). It may still be pending.
 *
 * @param {'hover'|'entrance'} kind
 * @param {string}             galleryType `general.type`.
 * @return {string} Preset id; empty for an unknown menu.
 */
export function getMotionRecommendation(kind, galleryType) {
	const table = catalog.menus[kind]?.recommended ?? {};
	return table[galleryType] ?? table[OTHER_GALLERY_TYPES] ?? '';
}

/**
 * What a stored Motion choice plays, as `Motion_Settings::resolve()` in PHP
 * and `resolveMotionChoice()` in the gallery runtime (which the editor cannot
 * import outside the preview barrel): an explicit value as stored; `auto` the
 * recommendation, or `custom` while the recommended preset is still pending.
 *
 * @param {'hover'|'entrance'} kind
 * @param {string}             choice      Stored `motion.{kind}`.
 * @param {string}             galleryType `general.type`.
 * @return {string} A catalog preset id or `custom`.
 */
export function resolveMotionChoice(kind, choice, galleryType) {
	if (choice !== MOTION_AUTO) {
		return choice;
	}
	const recommended = getMotionRecommendation(kind, galleryType);
	return getAnimationPresets(kind).some((preset) => preset.id === recommended)
		? recommended
		: MOTION_CUSTOM;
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
