/**
 * Source groups besides All / Uncategorized / media folders.
 * Hidden unless the host init() storage entitlement is true.
 */

/**
 * @param {{ storage?: unknown, sourceGroups?: unknown }} [args] Boot data.
 * @return {Array<{ id: string, label: string }>}
 */
export function visibleSourceGroups({ storage, sourceGroups } = {}) {
	if (storage !== true) {
		return [];
	}
	if (!Array.isArray(sourceGroups)) {
		return [];
	}

	return sourceGroups
		.filter(
			(group) =>
				group &&
				typeof group.id === 'string' &&
				group.id !== '' &&
				typeof group.label === 'string'
		)
		.map((group) => ({
			id: group.id,
			label: group.label,
		}));
}

/**
 * @param {unknown} view   Selected view.
 * @param {Array<{ id: string }>} groups Visible source groups.
 * @return {boolean}
 */
export function isSourceGroupView(view, groups) {
	if (typeof view !== 'string' || !Array.isArray(groups)) {
		return false;
	}
	return groups.some((group) => group && group.id === view);
}
