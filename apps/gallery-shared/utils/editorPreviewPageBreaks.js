/**
 * Settings-editor live preview: visual markers between virtual "pages" (perPage).
 *
 * @package
 */

/**
 * @param {Array<Object>} items   Raw gallery items (no markers).
 * @param {number}        perPage Items per page (from pagination settings).
 * @return {Array<Object>} Same items with synthetic { editorPageBreak, id } after each full page.
 */
export function insertEditorPreviewPageBreaks(items, perPage) {
	if (!Array.isArray(items) || items.length === 0 || perPage < 1) {
		return items;
	}
	const out = [];
	let n = 0;
	for (let i = 0; i < items.length; i++) {
		out.push(items[i]);
		n++;
		const atPageEnd = n === perPage;
		const hasMore = i < items.length - 1;
		if (atPageEnd && hasMore) {
			out.push({
				id: `modula-editor-page-break-${i}`,
				editorPageBreak: true,
			});
			n = 0;
		}
	}
	return out;
}

/**
 * Split a list that may contain editorPageBreak markers into chunks of real items.
 *
 * @param {Array<Object>|undefined} items List possibly containing markers.
 * @return {Array<Array<Object>>} Chunks of real items between page breaks.
 */
export function splitItemsOnEditorPageBreaks(items) {
	if (!Array.isArray(items) || items.length === 0) {
		return [[]];
	}
	const chunks = [];
	let cur = [];
	for (const item of items) {
		if (item?.editorPageBreak) {
			if (cur.length) {
				chunks.push(cur);
			}
			cur = [];
		} else {
			cur.push(item);
		}
	}
	if (cur.length) {
		chunks.push(cur);
	}
	return chunks.length ? chunks : [[]];
}

/**
 * Items list without synthetic editor page-break rows.
 *
 * @param {Array<Object>|undefined} items Raw list from store.
 * @return {Object[]} Items without synthetic page-break rows.
 */
export function stripEditorPageBreaks(items) {
	if (!Array.isArray(items)) {
		return [];
	}
	return items.filter((i) => !i?.editorPageBreak);
}

/**
 * Map a store index (items array that may include page breaks) to modula-images row index.
 *
 * @param {Array<Object>} items      List from Redux `items.items`.
 * @param {number}        storeIndex Linear index including page-break rows.
 * @return {number} modula-images row index, or -1 when invalid or row is a page break.
 */
export function storeIndexToCoreIndex(items, storeIndex) {
	if (!Array.isArray(items) || storeIndex < 0 || storeIndex >= items.length) {
		return -1;
	}
	if (items[storeIndex]?.editorPageBreak) {
		return -1;
	}
	let n = 0;
	for (let i = 0; i < storeIndex; i++) {
		if (!items[i]?.editorPageBreak) {
			n++;
		}
	}
	return n;
}

/**
 * Find first store index for a gallery item id (skips page breaks).
 *
 * @param {Array<Object>} items  List from Redux `items.items`.
 * @param {string|number} itemId Attachment or item id.
 * @return {number} Store index, or -1.
 */
export function findStoreIndexForItemId(items, itemId) {
	if (!Array.isArray(items)) {
		return -1;
	}
	return items.findIndex(
		(it) => !it?.editorPageBreak && String(it?.id) === String(itemId)
	);
}

/**
 * 0-based row index in post meta `modula-images` for REST replace/remove/patch.
 * When bootstrap applies shuffle (or other reorder), display order ≠ modula-images order;
 * items may carry `modulaRowIndex` from the settings-editor payload.
 *
 * **Duplicate attachment IDs:** if the same image appears twice, `modulaRowIndex` is resolved
 * server-side to a single canonical row (last occurrence wins). Patching by index may then
 * target the wrong duplicate; avoid duplicate IDs in one gallery when using focal/metadata tools.
 *
 * @param {Array<Object>} items
 * @param {number}        storeIndex Index in Redux `items.items` (includes page-break rows).
 * @return {number} Row index for modula-images, or -1.
 */
export function modulaImagesRowIndex(items, storeIndex) {
	if (!Array.isArray(items) || storeIndex < 0 || storeIndex >= items.length) {
		return -1;
	}
	const row = items[storeIndex];
	if (row?.editorPageBreak) {
		return -1;
	}
	const stable =
		row &&
		typeof row.modulaRowIndex === 'number' &&
		row.modulaRowIndex >= 0;
	if (stable) {
		return row.modulaRowIndex;
	}
	return storeIndexToCoreIndex(items, storeIndex);
}
