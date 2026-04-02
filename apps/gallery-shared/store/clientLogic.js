/**
 * Modula Gallery - Client-side only logic (no API calls)
 * Used when pagination.type or filtering.type is 'client'.
 *
 * @package
 */

/**
 * Filter items by key and value (same logic as legacy FilterManager).
 *
 * @param {Array}  items       - Items to filter
 * @param {string} filterKey   - Filter key
 * @param {*}      filterValue - Filter value
 * @return {Array} Filtered items
 */
export function filterItems(items, filterKey, filterValue) {
	return items.filter((item) => {
		if (filterKey === 'category' || filterKey === 'tag') {
			const itemCategories = item.categories || item.tags || [];
			if (Array.isArray(filterValue)) {
				return filterValue.some((val) => itemCategories.includes(val));
			}
			return itemCategories.includes(filterValue);
		}
		if (filterKey === 'search') {
			const searchTerm = String(filterValue).toLowerCase();
			const searchableText = [
				item.title,
				item.caption,
				item.description,
				item.alt,
			]
				.filter(Boolean)
				.join(' ')
				.toLowerCase();
			return searchableText.includes(searchTerm);
		}
		if (Object.prototype.hasOwnProperty.call(item, filterKey)) {
			if (Array.isArray(filterValue)) {
				return filterValue.includes(item[filterKey]);
			}
			return item[filterKey] === filterValue;
		}
		return false;
	});
}

/**
 * Slice items for current page (client-side pagination).
 *
 * @param {Array}  items        - Full list
 * @param {number} currentPage  - 1-based page
 * @param {number} perPage     - Items per page
 * @return {Array} Page slice
 */
export function getPageSlice(items, currentPage, perPage) {
	const start = (currentPage - 1) * perPage;
	return items.slice(start, start + perPage);
}
