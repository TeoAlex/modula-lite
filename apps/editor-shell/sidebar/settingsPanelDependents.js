/**
 * The settings a field's options hang under (`nestedUnder` drills, the
 * canvas "kids" of a toggle), as the gallery editor and the Albums editor
 * draw them. A headless box (no header) leaves its reset to the host row.
 */

/**
 * @typedef {Object} ResetState
 * @property {boolean}    isDirty Whether any field differs from its default (shows the reset dot).
 * @property {() => void} reset   Restores the defaults.
 */

/**
 * A section of dependents hangs under the setting it depends on
 * (`nestedUnder`): it opens by default, and its header shows ↳ (canvas
 * "↳ On phones and tablets").
 *
 * @param {Object} section Navigation `drill`.
 * @return {boolean} Whether it holds the dependents of a host setting.
 */
export function isDependentsSection(section) {
	return typeof section.nestedUnder === 'string';
}

/**
 * Headless sections by the host field they hang under. A headless section
 * with no host (gallery Interact › Share) carries no row reset, so it is
 * left out.
 *
 * @param {Object[]} items Submenu or drill `items`.
 * @return {Map<string, Object>} Host grouped path → headless drill.
 */
export function findHeadlessDependents(items) {
	const byHost = new Map();
	for (const entry of items) {
		if (
			entry?.type === 'drill' &&
			entry.headless === true &&
			isDependentsSection(entry)
		) {
			byHost.set(entry.nestedUnder, entry);
		}
	}
	return byHost;
}

/**
 * A host field's row reset: its own reset, extended to its headless box
 * (the box has no header to carry one).
 *
 * @param {ResetState}           own        The field's own reset.
 * @param {ResetState|undefined} dependents Reset of the headless box under it, if any.
 * @return {ResetState} What the row's reset dot shows and does.
 */
export function hostRowReset(own, dependents) {
	if (!dependents) {
		return own;
	}
	return {
		isDirty: own.isDirty || dependents.isDirty,
		reset: () => {
			own.reset();
			dependents.reset();
		},
	};
}
