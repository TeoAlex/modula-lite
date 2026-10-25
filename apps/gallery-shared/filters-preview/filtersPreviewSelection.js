/**
 * The Filters tab preview's current filter, as a chip key (`all` or
 * `key:value`, see `resolveFilterBarDefaultActiveKey`). Shared by the gallery
 * editor and the Albums editor; the items a key shows follow the visitor's
 * match (`filterItems`).
 *
 * @package
 */

import { filterItems } from '../store/clientLogic';
import {
	buildFilteringFromSettings,
	normalizeFilterBarEntry,
	resolveFilterBarDefaultActiveKey,
} from '../utils/filterBarModel';

/**
 * @param {Object} groupedSettings Grouped settings (`filters.*`).
 * @return {string} The key the preview opens on: the Selected-by-default
 *                  filter, else the first filter when All is hidden, else `all`.
 */
export function initialFiltersPreviewKey(groupedSettings) {
	const filtersSettings = groupedSettings?.filters || {};
	const raw = filtersSettings.defaultActiveFilter;
	return resolveFilterBarDefaultActiveKey({
		availableFilters:
			buildFilteringFromSettings(groupedSettings).availableFilters,
		defaultActive: typeof raw === 'string' ? raw.trim() : '',
		hideAllFilter: !!filtersSettings.hideAllFilter,
	});
}

/**
 * @param {Object} groupedSettings Grouped settings (`filters.*`).
 * @param {string} key             A chip key.
 * @return {boolean} Whether the bar draws that chip: All, or a filter in the
 *                   list (not one removed or renamed since it was clicked).
 */
export function isListedFiltersPreviewKey(groupedSettings, key) {
	if (key === 'all') {
		return true;
	}
	return buildFilteringFromSettings(groupedSettings).availableFilters.some(
		(filter, index) => {
			const entry = normalizeFilterBarEntry(filter, index);
			return `${entry.key}:${entry.value ?? ''}` === key;
		}
	);
}

/**
 * @param {string} currentKey A chip key.
 * @return {Array<{ key: string, value: string }>} The active filters it
 *                                                 stands for; none for All.
 */
export function parseFiltersPreviewKey(currentKey) {
	if (!currentKey || currentKey === 'all') {
		return [];
	}
	const sep = currentKey.indexOf(':');
	if (sep < 0) {
		return [{ key: currentKey, value: '' }];
	}
	return [
		{
			key: currentKey.slice(0, sep),
			value: currentKey.slice(sep + 1),
		},
	];
}

/**
 * @param {unknown} items      Rows that carry filters (`filters`).
 * @param {string}  currentKey A chip key.
 * @return {Object[]} The rows the visitor shows for it; `items` itself on All.
 */
export function filtersPreviewItems(items, currentKey) {
	const rows = Array.isArray(items) ? items : [];
	const [active] = parseFiltersPreviewKey(currentKey);
	if (!active) {
		return rows;
	}
	return filterItems(rows, active.key, active.value);
}
