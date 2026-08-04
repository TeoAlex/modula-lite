/**
 * Settings-editor live preview: visual markers between virtual "pages" (perPage).
 *
 * @package
 */

import { isEmbeddedGalleryItemRow } from './embeddedGalleryItemKinds';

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
 * Whether a store row maps to a `modula-images` entry (attachments + video templates).
 * v2-only embedded rows (content blocks, shortcodes) are excluded.
 *
 * @param {Object|undefined|null} row
 * @return {boolean}
 */
function isModulaImagesStoreRow(row) {
	if (!row || row.editorPageBreak) {
		return false;
	}
	return !isEmbeddedGalleryItemRow(row);
}

/**
 * Map store index → 0-based row index in post meta `modula-images`.
 * Skips editor page breaks and v2 embedded rows that are not persisted in modula-images.
 *
 * @param {Array<Object>} items
 * @param {number}        storeIndex
 * @return {number}
 */
export function storeIndexToModulaImagesRowIndex(items, storeIndex) {
	if (!Array.isArray(items) || storeIndex < 0 || storeIndex >= items.length) {
		return -1;
	}
	if (!isModulaImagesStoreRow(items[storeIndex])) {
		return -1;
	}
	let n = 0;
	for (let i = 0; i < storeIndex; i++) {
		if (isModulaImagesStoreRow(items[i])) {
			n++;
		}
	}
	return n;
}

/**
 * Normalize id strings for Redux ↔ tile lookup (embedded UUIDs are case-insensitive).
 *
 * @param {unknown} raw
 * @return {string}
 */
export function normalizeGalleryItemLookupString(raw) {
	if (raw === undefined || raw === null) {
		return '';
	}
	const s = String(raw).trim();
	if (
		/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
			s
		)
	) {
		return s.toLowerCase();
	}
	return s;
}

/**
 * Id used to match a rendered tile to `items.items` (embedded rows: prefer embeddedId).
 *
 * @param {Object|null|undefined} itemData Row passed to GalleryItem / toolbar.
 * @return {string|number|undefined}
 */
export function previewItemRowLookupKey(itemData) {
	if (!itemData || typeof itemData !== 'object') {
		return undefined;
	}
	if (
		itemData.itemKind === 'content_block' ||
		itemData.itemKind === 'shortcode'
	) {
		const k = itemData.embeddedId ?? itemData.id;
		if (k !== undefined && k !== null && String(k).trim() !== '') {
			const n = normalizeGalleryItemLookupString(k);
			return n === '' ? String(k).trim() : n;
		}
	}
	// Embedded rows should always carry itemKind, but partial hydration / filters can omit it;
	// embeddedId still uniquely identifies v2-only rows in the store.
	if (
		itemData.embeddedId !== undefined &&
		itemData.embeddedId !== null &&
		String(itemData.embeddedId).trim() !== ''
	) {
		const n = normalizeGalleryItemLookupString(itemData.embeddedId);
		return n === '' ? String(itemData.embeddedId).trim() : n;
	}
	const id = itemData.id;
	return id !== undefined && id !== null && String(id).trim() !== ''
		? id
		: undefined;
}

/**
 * Find first store index for a gallery item id (skips page breaks).
 * Matches `id` or `embeddedId` so v2 embedded rows stay addressable after REST/bootstrap hydration.
 *
 * @param {Array<Object>} items  List from Redux `items.items`.
 * @param {string|number|undefined|null} itemId Attachment id, embedded UUID, or undefined.
 * @return {number} Store index, or -1.
 */
export function findStoreIndexForItemId(items, itemId) {
	if (!Array.isArray(items)) {
		return -1;
	}
	if (
		itemId === undefined ||
		itemId === null ||
		String(itemId).trim() === ''
	) {
		return -1;
	}
	const sid = normalizeGalleryItemLookupString(itemId);
	return items.findIndex((it) => {
		if (!it || it.editorPageBreak) {
			return false;
		}
		if (normalizeGalleryItemLookupString(it.id) === sid) {
			return true;
		}
		if (
			it.embeddedId != null &&
			normalizeGalleryItemLookupString(it.embeddedId) === sid
		) {
			return true;
		}
		return false;
	});
}

/**
 * Stable React list key for gallery rows (numeric attachment id or embedded UUID).
 *
 * @param {Object} item  Raw row from bootstrap / Redux.
 * @param {number} index Fallback index.
 * @return {string}
 */
export function galleryItemRowKey(item, index = 0) {
	if (item?.editorPageBreak) {
		return String(item.id ?? `pagebreak-${index}`);
	}
	if (item?.itemKind === 'content_block' || item?.itemKind === 'shortcode') {
		const e = item.embeddedId ?? item.id;
		if (e !== undefined && e !== null && String(e).trim() !== '') {
			const n = normalizeGalleryItemLookupString(e);
			return n === '' ? String(e).trim() : n;
		}
	}
	const id = item?.id;
	if (id !== undefined && id !== null && String(id).trim() !== '') {
		const n = normalizeGalleryItemLookupString(id);
		return n === '' ? String(id).trim() : n;
	}
	return `modula-row-${index}`;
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
	return storeIndexToModulaImagesRowIndex(items, storeIndex);
}

/**
 * modula-images write index for the settings-editor live preview.
 * Uses the current display order only — never {@link row.modulaRowIndex}, which is a
 * bootstrap snapshot and goes stale after reorder/sort (wrong row → duplicate tiles).
 *
 * @param {Array<Object>} items
 * @param {number}        storeIndex Index in Redux `items.items` (includes page-break rows).
 * @return {number} Row index for modula-images REST writes, or -1.
 */
export function modulaImagesRowIndexForPreviewWrite(items, storeIndex) {
	return storeIndexToModulaImagesRowIndex(items, storeIndex);
}
