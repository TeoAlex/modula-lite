/**
 * Gallery type select: `schema.proEnhancements` → control.optionGates for Pro / extension-aware UI.
 */

/**
 * @param {object|null|undefined} pe
 * @return {Record<string, { kind: 'requiresPro'|'requiresExtension', extensionSlug?: string }>|null}
 */
function buildOptionGatesFromProEnhancements(pe) {
	if (!pe || typeof pe !== 'object') {
		return null;
	}
	/** @type {Record<string, { kind: 'requiresPro'|'requiresExtension', extensionSlug?: string }>} */
	const gates = {};
	for (const t of pe.base || []) {
		if (typeof t === 'string' && t !== '') {
			gates[t] = { kind: 'requiresPro' };
		}
	}
	for (const [extSlug, types] of Object.entries(pe.extensionBased || {})) {
		if (!Array.isArray(types) || typeof extSlug !== 'string') {
			continue;
		}
		for (const t of types) {
			if (typeof t === 'string' && t !== '') {
				gates[t] = {
					kind: 'requiresExtension',
					extensionSlug: extSlug,
				};
			}
		}
	}
	return Object.keys(gates).length ? gates : null;
}

/**
 * @param {Object} field
 * @return {Object}
 */
export function patchGeneralGalleryTypeField(field) {
	if (field.groupedPath !== 'general.type') {
		return field;
	}
	const pe =
		field.schema && typeof field.schema === 'object'
			? field.schema.proEnhancements
			: null;
	const optionGates = buildOptionGatesFromProEnhancements(pe);
	if (!optionGates) {
		return field;
	}
	return {
		...field,
		control: {
			...field.control,
			optionGates,
		},
	};
}
