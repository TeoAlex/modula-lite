/**
 * Listing selection policy — homogeneous type lock, select-all, eligibility.
 *
 * Pure helpers for checkbox multi-select on the current listing page.
 * Product chrome (checkboxes + listing bulk bar) lives in the gallery listing app;
 * DataViews bulk footer stays hidden.
 */

import { __ } from '@wordpress/i18n';

/**
 * Stable key matching DataViews `getItemId`.
 *
 * @param {{ type?: string, id?: number }|null|undefined} item
 * @return {string|null} Item id or null.
 */
export function listingSelectionItemId(item) {
	if (!item?.type || item.id === null || item.id === undefined) {
		return null;
	}
	return `${item.type}-${item.id}`;
}

/**
 * Whether a listing row may enter listing selection.
 *
 * Live or trash gallery/album rows the admin can edit or delete.
 *
 * @param {Object|null|undefined} item
 * @return {boolean} Whether the row is selectable.
 */
export function isListingRowSelectable(item) {
	if (!item || (item.type !== 'gallery' && item.type !== 'album')) {
		return false;
	}
	return item.canEdit === true || item.canDelete === true;
}

/**
 * @param {string[]} selection
 * @param {Object[]} pageRows
 * @return {'gallery'|'album'|null} Locked type, or null when empty.
 */
export function getListingSelectionLockedType(selection, pageRows) {
	if (!Array.isArray(selection) || selection.length === 0) {
		return null;
	}
	const rowsById = indexPageRows(pageRows);
	for (const id of selection) {
		const row = rowsById.get(id);
		if (row?.type === 'gallery' || row?.type === 'album') {
			return row.type;
		}
	}
	return null;
}

/**
 * Header select-all is unavailable on a mixed unlocked page.
 *
 * @param {Object[]|null|undefined}          pageRows
 * @param {'gallery'|'album'|null|undefined} lockedType
 * @return {boolean} Whether header select-all may run.
 */
export function canUseListingSelectAll(pageRows, lockedType = null) {
	if (lockedType === 'gallery' || lockedType === 'album') {
		return true;
	}
	const types = new Set();
	for (const row of Array.isArray(pageRows) ? pageRows : []) {
		if (!isListingRowSelectable(row)) {
			continue;
		}
		if (row.type === 'gallery' || row.type === 'album') {
			types.add(row.type);
		}
	}
	return types.size <= 1;
}

/**
 * @return {string} Short notice for mixed gallery/album selection.
 */
export function getListingSelectionIncompatibleNotice() {
	return __(
		'Select galleries or albums, not both.',
		'modula-best-grid-gallery'
	);
}

/**
 * Apply a proposed selection change under listing selection rules.
 *
 * Current-page scope is the caller's responsibility (pass this page's rows).
 * Homogeneous lock: first selected type wins; incompatible adds are refused.
 *
 * @param {{
 *   currentSelection?: string[],
 *   nextSelection?: string[],
 *   pageRows?: Object[],
 * }} options
 * @return {{ selection: string[], notice: string|null }} Next selection and optional notice.
 */
export function applyListingSelectionChange({
	currentSelection = [],
	nextSelection = [],
	pageRows = [],
} = {}) {
	const current = Array.isArray(currentSelection) ? currentSelection : [];
	const next = Array.isArray(nextSelection) ? nextSelection : [];

	if (next.length === 0) {
		return { selection: [], notice: null };
	}

	const rowsById = indexPageRows(pageRows);
	/** @type {string[]} */
	const candidates = [];

	for (const id of next) {
		const row = rowsById.get(id);
		if (!isListingRowSelectable(row)) {
			continue;
		}
		candidates.push(id);
	}

	if (candidates.length === 0) {
		return { selection: [], notice: null };
	}

	const lockedType = getListingSelectionLockedType(current, pageRows);
	const preferredType =
		lockedType || rowsById.get(candidates[0])?.type || null;

	/** @type {string[]} */
	const selection = [];
	let sawIncompatible = false;
	for (const id of candidates) {
		const row = rowsById.get(id);
		if (preferredType && row?.type !== preferredType) {
			sawIncompatible = true;
			continue;
		}
		selection.push(id);
	}

	// Incompatible add alone (no new same-type ids): refuse and keep current.
	if (
		sawIncompatible &&
		lockedType &&
		selection.length === current.length &&
		selection.every((id) => current.includes(id))
	) {
		return {
			selection: current,
			notice: getListingSelectionIncompatibleNotice(),
		};
	}

	return {
		selection,
		notice: null,
	};
}

/**
 * DataViews bulk action that only enables the checkbox column.
 * Product bulk UI is the listing bulk bar (ticket 02+); footer stays hidden.
 *
 * @return {Object[]} DataViews actions with supportsBulk.
 */
export function getListingSelectionBulkActions() {
	return [
		{
			id: 'listing-selection',
			label: __('Select', 'modula-best-grid-gallery'),
			supportsBulk: true,
			isEligible: (item) => isListingRowSelectable(item),
			callback: () => {},
		},
	];
}

/**
 * @param {Object[]|null|undefined} pageRows
 * @return {Map<string, Object>} Rows keyed by listing selection id.
 */
function indexPageRows(pageRows) {
	/** @type {Map<string, Object>} */
	const map = new Map();
	for (const row of Array.isArray(pageRows) ? pageRows : []) {
		const id = listingSelectionItemId(row);
		if (id) {
			map.set(id, row);
		}
	}
	return map;
}
