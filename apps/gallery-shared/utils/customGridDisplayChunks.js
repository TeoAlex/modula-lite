/**
 * Split custom-grid items into layout chunks (editor page dividers vs visitor append pages).
 *
 * Settings-editor preview: always prefer editor page-break markers when Pagination is on
 * (numbered, load more, or infinite scroll) so every image stays visible with “next page” dividers.
 *
 * @package
 */

import { isAppendPaginationMode } from '../store/clientLogic';
import { isSettingsEditorPreview } from './displayContext';
import { splitItemsOnEditorPageBreaks } from './editorPreviewPageBreaks';
import { editorPreviewUsesNumberedPageBreakDividers } from './paginationFromSettings';

/**
 * @param {Object[]|undefined} items
 * @return {Object[]}
 */
function realItemsOnly(items) {
	if (!Array.isArray(items)) {
		return [];
	}
	return items.filter((row) => !row?.editorPageBreak);
}

/**
 * @param {Object[]} items
 * @param {number}   perPage
 * @return {Array<Object[]>}
 */
function splitVisitorAppendPages(items, perPage) {
	const step = Math.max(1, perPage);
	const chunks = [];
	for (let i = 0; i < items.length; i += step) {
		chunks.push(items.slice(i, i + step));
	}
	return chunks.length ? chunks : [[]];
}

/**
 * @param {Object[]|undefined} items
 * @param {{
 *   pagination?: { enabled?: boolean, mode?: string, perPage?: number },
 *   settings?: Object,
 *   metadata?: { displayContext?: string },
 * }} options
 * @return {Array<Object[]>}
 */
export function splitCustomGridDisplayChunks(items, options = {}) {
	const { pagination, settings, metadata } = options;
	const list = realItemsOnly(items);

	if (
		isSettingsEditorPreview(metadata) &&
		editorPreviewUsesNumberedPageBreakDividers(settings || {})
	) {
		return splitItemsOnEditorPageBreaks(items);
	}

	if (pagination?.enabled && isAppendPaginationMode(pagination.mode)) {
		return splitVisitorAppendPages(list, pagination.perPage || 12);
	}

	return [list];
}
