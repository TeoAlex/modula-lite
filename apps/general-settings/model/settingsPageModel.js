/**
 * Modula Settings page model: which section an address opens, and what
 * Save sends. Pure functions; the search index joins them in ticket 19.
 *
 * Pending edits are kept by option name, each holding the option's whole
 * value, because the save route replaces the stored option.
 */

/**
 * Legacy `?tab=` values (the old main tabs) by the section that replaced them.
 */
const LEGACY_TAB_SECTIONS = {
	display: 'galleries',
	optimization: 'performance',
	protection: 'protection',
	social_media: 'connections',
	ai: 'ai',
	diagnostics: 'diagnostics',
	migrate: 'migrate',
	image_proofing: 'email',
};

/**
 * Section an address opens: `?section=` when it exists, else the section a
 * legacy `?tab=` maps to when that exists, else the first section.
 *
 * @param {{ section?: string|null, tab?: string|null }} address
 * @param {string[]}                                     sectionIds In display order.
 * @return {string|null} Section id, or null when there are no sections.
 */
export function resolveSectionId({ section, tab }, sectionIds) {
	if (0 === sectionIds.length) {
		return null;
	}
	if (sectionIds.includes(section)) {
		return section;
	}

	const aliased = Object.hasOwn(LEGACY_TAB_SECTIONS, tab)
		? LEGACY_TAB_SECTIONS[tab]
		: null;

	return sectionIds.includes(aliased) ? aliased : sectionIds[0];
}

function isPlainObject(value) {
	return null !== value && 'object' === typeof value && !Array.isArray(value);
}

/**
 * Deep merge for option values: objects merge key by key, anything else
 * (scalars, lists) is replaced by the newer value.
 *
 * @param {*} base
 * @param {*} update
 * @return {*} Merged copy; neither argument is changed.
 */
function mergeValue(base, update) {
	if (!isPlainObject(base) || !isPlainObject(update)) {
		return structuredClone(update);
	}

	const merged = structuredClone(base);
	Object.entries(update).forEach(([key, value]) => {
		merged[key] = mergeValue(merged[key], value);
	});

	return merged;
}

/**
 * Records an edit: `value` is what a card now holds for the whole option.
 * A second card writing the same option adds its keys instead of dropping
 * the first card's.
 *
 * @param {Object} pending Pending edits by option.
 * @param {string} option  Option name.
 * @param {*}      value   The card's whole value for that option.
 * @return {Object} New pending edits.
 */
export function addPendingEdit(pending, option, value) {
	return {
		...pending,
		[option]: Object.hasOwn(pending, option)
			? mergeValue(pending[option], value)
			: structuredClone(value),
	};
}

/**
 * @param {Object} pending Pending edits by option.
 * @return {boolean} Whether there is anything to save.
 */
export function hasPendingEdits(pending) {
	return Object.keys(pending).length > 0;
}

/**
 * Body of the general-settings POST: every changed option, whole.
 *
 * @param {Object} pending Pending edits by option.
 * @return {Object} Option values by option name.
 */
export function buildSavePayload(pending) {
	return structuredClone(pending);
}

/**
 * The whole option after one field changes: its stored value, the pending
 * edits already made to it, then the new field value.
 *
 * @param {Object} stored  The option's stored value.
 * @param {Object} pending Pending edits by option.
 * @param {string} option  Option name.
 * @param {string} field   Field (key) inside the option.
 * @param {*}      value   New field value.
 * @return {Object} Whole option value to record.
 */
export function editedOption(stored, pending, option, field, value) {
	const current = withPendingValues({ [option]: stored }, pending)[option];

	return { ...current, [field]: value };
}

/**
 * Pending edits left after a save: options changed again while the save
 * ran keep their newer value.
 *
 * @param {Object} pending Pending edits now.
 * @param {Object} saved   The payload that was saved.
 * @return {Object} Pending edits still unsaved.
 */
export function withoutSaved(pending, saved) {
	return Object.fromEntries(
		Object.entries(pending).filter(
			([option, value]) =>
				!Object.hasOwn(saved, option) ||
				JSON.stringify(saved[option]) !== JSON.stringify(value)
		)
	);
}

/**
 * Text to show for a failed save. apiFetch rejects with the parsed body: a
 * WordPress error `{ code, message }`, or the route's plain string.
 *
 * @param {*}      error
 * @param {string} fallback Shown when the error carries no message.
 * @return {string} Message.
 */
export function saveErrorMessage(error, fallback) {
	if ('string' === typeof error && '' !== error) {
		return error;
	}
	if ('string' === typeof error?.message && '' !== error.message) {
		return error.message;
	}

	return fallback;
}

/**
 * A card's stored values with its pending edits on top, so a card that
 * remounts (after switching sections) shows the edits it had.
 *
 * @param {Object} defaults Stored values by option, for one card.
 * @param {Object} pending  Pending edits by option, for the whole page.
 * @return {Object} Values by option, limited to the card's options.
 */
export function withPendingValues(defaults, pending) {
	const values = structuredClone(defaults);
	Object.keys(values).forEach((option) => {
		if (Object.hasOwn(pending, option)) {
			values[option] = mergeValue(values[option], pending[option]);
		}
	});

	return values;
}
