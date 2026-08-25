/**
 * Settings-editor live preview: visual markers between virtual "pages" (perPage).
 *
 * Gallery item identity lives in `galleryItemIdentity.js`.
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
