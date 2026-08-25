/**
 * Bootstrap helpers for the takeover live preview Redux store (dimensions + item cloning).
 *
 * @package
 */
import { asGalleryItemList } from 'gallery-shared/utils/galleryItemIdentity';
import { createGalleryStore } from 'gallery-shared/store';
import { setGallery } from 'gallery-shared/store/slices/gallerySlice';
import {
	setItems,
	setOriginalItems,
} from 'gallery-shared/store/slices/itemsSlice';
import { setPagination } from 'gallery-shared/store/slices/paginationSlice';
import { setFiltering } from 'gallery-shared/store/slices/filteringSlice';
import { buildPreloadedState } from 'gallery-shared/utils/preloadState';
import { applyCoreItemsToPreviewStore } from 'gallery-shared/utils/applyCoreItemsToPreviewStore';
import { paginationFromGroupedSettings } from 'gallery-shared/utils/paginationFromSettings';
import { getForcedPreviewViewport } from 'gallery-shared/utils/resolvePreviewViewport';
import { mergeBootstrapItemsPreservingEmbedded } from './previewItemsCommit';
import { cloneGroupedSettings } from '../form/useGallerySettingsForm';
import { normalizeGroupedDefaults } from '../logic/groupedSettingsNormalize';
import { isEmbeddedGalleryItemRow } from 'gallery-shared/utils/embeddedGalleryItemKinds';
import { resolveGalleryWidthCss } from 'gallery-shared/utils/resolveGalleryWidthCss';
import { clampMasonryGalleryWidth } from 'gallery-shared/utils/clampMasonryGalleryWidth';
import { markCustomGridRepackAfterGalleryTypeChange } from 'gallery-shared/utils/repackCustomGridPreviewItems';

/**
 * Refresh Redux pagination totals after pagination settings or viewport change.
 * The preview catalog stays gallery items only; layouts paint dividers at render.
 *
 * @param {import('@reduxjs/toolkit').Store} store Gallery Redux store.
 * @return {void} Nothing.
 */
export function refreshPreviewCatalogPagination(store) {
	if (!store) {
		return;
	}
	const core = asGalleryItemList(store.getState()?.items?.items ?? []);
	applyCoreItemsToPreviewStore(store, core);

	const state = store.getState();
	const settings = state?.gallery?.settings || {};
	const previewViewport = getForcedPreviewViewport(state?.gallery?.config);
	const derived = paginationFromGroupedSettings(settings, {
		totalItems: core.length,
		serverCatalog: false,
		...(previewViewport ? { previewViewport } : {}),
	});
	const currentPagination = state?.pagination || {};
	store.dispatch(
		setPagination({
			...currentPagination,
			perPage: derived.perPage,
			totalItems: core.length,
			totalPages: derived.enabled
				? Math.max(1, Math.ceil(core.length / derived.perPage))
				: 1,
		})
	);
}

/**
 * @param {unknown[]} [items]
 * @return {number}
 */
function countEmbeddedGalleryItems(items) {
	if (!Array.isArray(items)) {
		return 0;
	}
	return items.filter((row) => isEmbeddedGalleryItemRow(row)).length;
}

/**
 * CSS width for #modula-{id} from grouped general.width (v2 string or number).
 *
 * @param {unknown} raw
 * @param {unknown} [galleryType] general.type — masonry (`grid`) clamps % over 100.
 * @return {string} CSS width value, or 100% when unset or unsafe.
 */
export function previewGalleryWidthCss(raw, galleryType) {
	return resolveGalleryWidthCss(clampMasonryGalleryWidth(raw, galleryType), {
		fallback: '100%',
	});
}

/**
 * Responsive gallery min-height (creative / uniform fixed) for editor preview segments.
 *
 * @param {unknown}                     heightRaw general.height
 * @param {'desktop'|'tablet'|'mobile'} viewport
 * @return {number} Min-height in pixels for the preview shell.
 */
export function previewGalleryHeightPx(heightRaw, viewport) {
	const fallback = 800;
	const arr = Array.isArray(heightRaw)
		? heightRaw
		: [fallback, fallback, fallback];
	let idx = 0;
	if (viewport === 'mobile') {
		idx = 2;
	} else if (viewport === 'tablet') {
		idx = 1;
	}
	const n = parseInt(arr[idx] ?? arr[0] ?? fallback, 10);
	return Number.isFinite(n) && n > 0 ? n : fallback;
}

/**
 * Avoid sharing object refs between React Query cache and Redux preloaded items
 * (buildPreloadedState only shallow-copies the items array).
 *
 * @param {unknown[]} items Raw bootstrap item rows.
 * @return {unknown[]} Shallow-cloned rows with cloned img attribute objects.
 */
export function cloneBootstrapItemsForPreviewStore(items) {
	if (!Array.isArray(items)) {
		return items;
	}
	return items.map((row) => {
		if (!row || typeof row !== 'object') {
			return row;
		}
		const next = { ...row };
		if (
			next.itemKind === 'content_block' ||
			next.itemKind === 'shortcode'
		) {
			const eid = next.embeddedId ?? next.id;
			if (eid !== undefined && eid !== null && String(eid) !== '') {
				const s = String(eid);
				next.embeddedId = next.embeddedId ?? s;
				next.id =
					next.id !== undefined &&
					next.id !== null &&
					String(next.id) !== ''
						? next.id
						: s;
			}
		}
		if (next.imgAttributes && typeof next.imgAttributes === 'object') {
			next.imgAttributes = { ...next.imgAttributes };
		}
		if (next.img_attributes && typeof next.img_attributes === 'object') {
			next.img_attributes = { ...next.img_attributes };
		}
		return next;
	});
}

/**
 * Build preloaded Redux state for the takeover live preview (same shape as createGalleryStore).
 *
 * @param {{ bootstrap: object, groupedSettings: object, previewViewport: 'desktop'|'tablet'|'mobile' }} args
 * @return {Object} Preloaded state object
 */
export function buildTakeoverLivePreviewPreloadedState({
	bootstrap,
	groupedSettings,
	previewViewport,
	galleryTitle,
}) {
	const normalizedGrouped = cloneGroupedSettings(groupedSettings || {});
	normalizeGroupedDefaults(normalizedGrouped);
	const galleryType =
		typeof normalizedGrouped.general?.type === 'string'
			? normalizedGrouped.general.type
			: '';
	const merged = {
		...bootstrap,
		settings: normalizedGrouped,
		metadata: {
			...(bootstrap?.metadata && typeof bootstrap.metadata === 'object'
				? bootstrap.metadata
				: {}),
			...(typeof galleryTitle === 'string' && galleryTitle.trim() !== ''
				? { galleryTitle: galleryTitle.trim() }
				: {}),
			displayContext: 'settings-editor-preview',
			...(galleryType === 'story' ||
			bootstrap?.metadata?.staticStoryLayout === true
				? { staticStoryLayout: true }
				: {}),
		},
		items: Array.isArray(bootstrap?.items)
			? cloneBootstrapItemsForPreviewStore(bootstrap.items)
			: bootstrap?.items,
		previewViewport,
	};
	const preloaded = buildPreloadedState(merged, null);
	const previewH = previewGalleryHeightPx(
		groupedSettings?.general?.height,
		previewViewport
	);
	preloaded.gallery = {
		...preloaded.gallery,
		config: {
			...preloaded.gallery.config,
			previewViewport,
			height: previewH,
			desktopHeight: previewH,
		},
	};
	return preloaded;
}

/**
 * Push latest bootstrap + form settings into an existing preview store without recreating it.
 * Keeps the same store instance when React Query refetches bootstrap so react-grid-layout does not remount.
 *
 * @param {import('@reduxjs/toolkit').Store}              store
 * @param {{
 *   bootstrap: object,
 *   groupedSettings: object,
 *   previewViewport: 'desktop'|'tablet'|'mobile',
 *   preserveItems?: boolean,
 * }} args
 */
/**
 * Update only preview viewport + responsive height on an existing store (items unchanged).
 *
 * @param {import('@reduxjs/toolkit').Store} store
 * @param {Object}                           groupedSettings
 * @param {'desktop'|'tablet'|'mobile'}      previewViewport
 */
export function applyPreviewViewportToGalleryStore(
	store,
	groupedSettings,
	previewViewport
) {
	if (!store) {
		return;
	}
	const previewH = previewGalleryHeightPx(
		groupedSettings?.general?.height,
		previewViewport
	);
	const current = store.getState()?.gallery ?? {};
	const normalizedGrouped = cloneGroupedSettings(groupedSettings || {});
	normalizeGroupedDefaults(normalizedGrouped);
	const preloaded = buildPreloadedState(
		{
			...(current.metadata ? { metadata: current.metadata } : {}),
			settings: normalizedGrouped,
			items: store.getState()?.items?.items ?? [],
			previewViewport,
		},
		null
	);
	const nextConfig = {
		...(preloaded.gallery?.config || current.config || {}),
		previewViewport,
		height: previewH,
		desktopHeight: previewH,
	};
	markCustomGridRepackAfterGalleryTypeChange(
		current.config?.type,
		nextConfig.type,
		store.getState()?.items?.items
	);
	store.dispatch(
		setGallery({
			settings: normalizedGrouped,
			config: nextConfig,
		})
	);
	refreshPreviewCatalogPagination(store);
}

export function hydrateTakeoverLivePreviewStore(store, args) {
	if (!store) {
		return;
	}
	const preloaded = buildTakeoverLivePreviewPreloadedState(args);
	const incomingEmbedded = countEmbeddedGalleryItems(preloaded.items.items);
	const currentEmbedded = countEmbeddedGalleryItems(
		store.getState()?.items?.items
	);
	const wouldDropEmbedded = currentEmbedded > 0 && incomingEmbedded === 0;
	const preserveItems = Boolean(args.preserveItems) || wouldDropEmbedded;
	store.dispatch(setGallery(preloaded.gallery));
	if (!preserveItems) {
		const mergedItems = mergeBootstrapItemsPreservingEmbedded(
			asGalleryItemList(store.getState()?.items?.items ?? []),
			asGalleryItemList(preloaded.items.items)
		);
		store.dispatch(setItems(mergedItems));
		store.dispatch(setOriginalItems(asGalleryItemList(mergedItems)));
		refreshPreviewCatalogPagination(store);
	} else {
		refreshPreviewCatalogPagination(store);
	}
	store.dispatch(setPagination(preloaded.pagination));
	store.dispatch(setFiltering(preloaded.filtering));
}

/**
 * Build the Redux store used by the takeover live preview.
 *
 * @param {{ bootstrap: object, groupedSettings: object, previewViewport: 'desktop'|'tablet'|'mobile' }} args
 * @return {*} Configured gallery preview store (createGalleryStore result).
 */
export function createTakeoverLivePreviewReduxStore(args) {
	const preloaded = buildTakeoverLivePreviewPreloadedState(args);
	return createGalleryStore(preloaded);
}
