/**
 * Keep Redux items + originalItems in sync after editor-preview mutations (respect page-break markers).
 */
import {
	setItems,
	setOriginalItems,
} from 'gallery-shared/store/slices/itemsSlice';
import {
	insertEditorPreviewPageBreaks,
	stripEditorPageBreaks,
	storeIndexToCoreIndex,
} from 'gallery-shared/utils/editorPreviewPageBreaks';
import { editorPreviewPageBreakStep } from 'gallery-shared/utils/paginationFromSettings';

const SKIP_EDITOR_PAGE_BREAK_LAYOUTS = new Set([
	'slider',
	'story',
	'bnb',
	'parallax-masonry',
]);

/**
 * @param {import('@reduxjs/toolkit').Store} store
 * @param {Object[]}                         coreItems Rows without editorPageBreak synthetic items.
 */
export function applyCoreItemsToPreviewStore(store, coreItems) {
	const state = store.getState();
	const layoutType = state.gallery.config?.type || 'creative-gallery';
	const metadata = state.gallery.metadata;
	const isEditorPreview =
		metadata?.displayContext === 'settings-editor-preview';
	const settings = state.gallery.settings || {};
	let display = coreItems;
	if (isEditorPreview && !SKIP_EDITOR_PAGE_BREAK_LAYOUTS.has(layoutType)) {
		const step = editorPreviewPageBreakStep(settings);
		display =
			step !== null
				? insertEditorPreviewPageBreaks([...coreItems], step)
				: [...coreItems];
	}
	store.dispatch(setItems(display));
	store.dispatch(setOriginalItems([...coreItems]));
}

/**
 * @param {import('@reduxjs/toolkit').Store} store
 * @param {number}                           storeIndex Index in state.items.items (may include page breaks).
 */
export function removePreviewItemAtStoreIndex(store, storeIndex) {
	const state = store.getState();
	const items = state.items.items;
	if (
		storeIndex < 0 ||
		storeIndex >= items.length ||
		items[storeIndex]?.editorPageBreak
	) {
		return;
	}
	const coreIndex = storeIndexToCoreIndex(items, storeIndex);
	if (coreIndex < 0) {
		return;
	}
	const core = stripEditorPageBreaks(items);
	core.splice(coreIndex, 1);
	applyCoreItemsToPreviewStore(store, core);
}

/**
 * @param {import('@reduxjs/toolkit').Store} store
 * @param {number}                           storeIndex
 * @param {Object}                           nextItem   Full item row for preview (already merged).
 */
export function replacePreviewItemAtStoreIndex(store, storeIndex, nextItem) {
	const state = store.getState();
	const items = state.items.items;
	const coreIndex = storeIndexToCoreIndex(items, storeIndex);
	if (coreIndex < 0) {
		return;
	}
	const core = stripEditorPageBreaks(items);
	core[coreIndex] = nextItem;
	applyCoreItemsToPreviewStore(store, core);
}

/**
 * REST may return `id: ""` when PHP sanitize filled the whitelist from a row without `id`.
 * `row.id ?? prev` would keep `""` (only null/undefined trigger ??), and prepareItemData drops the item.
 *
 * @param {unknown} rowId
 * @param {unknown} fallbackId
 * @returns {unknown}
 */
function mergeRowId(rowId, fallbackId) {
	if (rowId === '' || rowId === null || rowId === undefined) {
		return fallbackId;
	}
	return rowId;
}

/**
 * Prefer REST row value when the key is present (including `''`). `??` alone keeps old
 * focal when the server sends cleared fields as empty strings.
 *
 * @param {Object} row
 * @param {Object} prevItem
 * @param {string} key
 * @returns {*}
 */
function mergeRowFieldIfPresent(row, prevItem, key) {
	return Object.prototype.hasOwnProperty.call(row, key)
		? row[key]
		: prevItem[key];
}

/** data-* keys that duplicate focal_* on the img; must stay in sync after PATCH clears focus. */
const FOCAL_IMG_DATA_ATTR_KEYS = [
	'data-focal-x',
	'data-focal-y',
	'data-focal-crop-x',
	'data-focal-crop-y',
	'data-focal-crop-w',
	'data-focal-crop-h',
];

/**
 * Drop focal-related img data attributes so `parseItemFocalPoint` / `parseItemFocalCrop`
 * do not read stale values after the row fields were cleared (merge does not rebuild attrs).
 *
 * @param {Object} item Preview Redux row
 * @returns {Object}
 */
export function stripFocalDataAttributesFromPreviewItem(item) {
	if (!item || typeof item !== 'object') {
		return item;
	}
	const stripAttrs = (attrs) => {
		if (!attrs || typeof attrs !== 'object') {
			return attrs;
		}
		let next = attrs;
		let copied = false;
		for (const k of FOCAL_IMG_DATA_ATTR_KEYS) {
			if (Object.prototype.hasOwnProperty.call(next, k)) {
				if (!copied) {
					next = { ...attrs };
					copied = true;
				}
				delete next[k];
			}
		}
		return next;
	};
	const imgAttributes = stripAttrs(item.imgAttributes);
	const img_attributes = stripAttrs(item.img_attributes);
	if (
		imgAttributes === item.imgAttributes &&
		img_attributes === item.img_attributes
	) {
		return item;
	}
	return {
		...item,
		...(item.imgAttributes !== undefined
			? { imgAttributes }
			: {}),
		...(item.img_attributes !== undefined
			? { img_attributes }
			: {}),
	};
}

/**
 * Merge server modula-images row fields into an existing preview item.
 *
 * @param {Object} prevItem Existing bootstrap-shaped item in preview state.
 * @param {Object} row      Sanitized row from REST / modula-images.
 * @return {Object} Merged item for Redux `items`.
 */
export function mergeModulaRowIntoPreviewItem(prevItem, row) {
	if (!row || !prevItem) {
		return prevItem;
	}
	const url = row.url || prevItem.url || prevItem.src || prevItem.thumbnail;
	return {
		...prevItem,
		modulaRowIndex: prevItem.modulaRowIndex,
		id: mergeRowId(row.id, prevItem.id),
		title: row.title ?? prevItem.title,
		description: row.description ?? prevItem.description,
		caption: row.description ?? prevItem.caption,
		alt: row.alt ?? prevItem.alt,
		url,
		link: row.link ?? prevItem.link,
		target: row.target ?? prevItem.target,
		halign: row.halign ?? prevItem.halign,
		valign: row.valign ?? prevItem.valign,
		togglelightbox: row.togglelightbox ?? prevItem.togglelightbox,
		hide_title: row.hide_title ?? prevItem.hide_title,
		filters: row.filters ?? prevItem.filters,
		video_url: row.video_url ?? prevItem.video_url,
		video_thumbnail: row.video_thumbnail ?? prevItem.video_thumbnail,
		autoplay_thumbnail:
			row.autoplay_thumbnail ?? prevItem.autoplay_thumbnail,
		autoplay_lightbox:
			row.autoplay_lightbox ?? prevItem.autoplay_lightbox,
		loop_video: row.loop_video ?? prevItem.loop_video,
		exif_camera: row.exif_camera ?? prevItem.exif_camera,
		exif_lens: row.exif_lens ?? prevItem.exif_lens,
		exif_focal_length:
			row.exif_focal_length ?? prevItem.exif_focal_length,
		exif_shutter_speed:
			row.exif_shutter_speed ?? prevItem.exif_shutter_speed,
		exif_aperture: row.exif_aperture ?? prevItem.exif_aperture,
		exif_iso: row.exif_iso ?? prevItem.exif_iso,
		exif_date: row.exif_date ?? prevItem.exif_date,
		focal_x: mergeRowFieldIfPresent(row, prevItem, 'focal_x'),
		focal_y: mergeRowFieldIfPresent(row, prevItem, 'focal_y'),
		focal_crop_x: mergeRowFieldIfPresent(row, prevItem, 'focal_crop_x'),
		focal_crop_y: mergeRowFieldIfPresent(row, prevItem, 'focal_crop_y'),
		focal_crop_w: mergeRowFieldIfPresent(row, prevItem, 'focal_crop_w'),
		focal_crop_h: mergeRowFieldIfPresent(row, prevItem, 'focal_crop_h'),
		src: url || prevItem.src,
		thumbnail: url || prevItem.thumbnail,
	};
}
