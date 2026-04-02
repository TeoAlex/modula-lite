/**
 * Modula Gallery - Build preloaded Redux state from raw JSON data
 *
 * Baseline: initial items and settings come from the DOM – PHP prints a JSON
 * object in a <script type="application/json"> tag next to the gallery.
 * Settings are grouped (v2). We derive config from settings for the UI.
 *
 * @package
 */

import { settingsToConfig } from './settingsToConfig';
import { insertEditorPreviewPageBreaks } from './editorPreviewPageBreaks';
import {
	editorPreviewPageBreakStep,
	isPaginationModeEnabledFromFlatLike,
	paginationFlatFromGroupedSettings,
	paginationFromGroupedSettings,
} from './paginationFromSettings';

/**
 * Build fetchFunction for server-side pagination/filter (REST modula/v2/gallery/{id}/items).
 *
 * @param {string} itemsUrl Absolute or relative REST URL from PHP catalogApi.itemsUrl.
 * @return {null|(function(Object): Promise<Object>)} Fetcher, or null if URL missing.
 */
export function buildCatalogFetchFunction(itemsUrl) {
	if (!itemsUrl || typeof itemsUrl !== 'string') {
		return null;
	}
	return async (params) => {
		const origin =
			typeof window !== 'undefined' ? window.location.origin : '';
		const url = new URL(itemsUrl, origin || 'http://localhost');
		url.searchParams.set('page', String(params.page ?? 1));
		url.searchParams.set('per_page', String(params.perPage ?? 12));
		const filters = params.filters ?? [];
		if (Array.isArray(filters) && filters.length > 0) {
			url.searchParams.set('filters', JSON.stringify(filters));
		}
		const res = await fetch(url.toString(), { credentials: 'same-origin' });
		if (!res.ok) {
			let message = res.statusText;
			try {
				const errBody = await res.json();
				if (errBody?.message) {
					message = errBody.message;
				}
			} catch {
				// ignore
			}
			throw new Error(message || `HTTP ${res.status}`);
		}
		return res.json();
	};
}

/**
 * Normalize raw gallery data into preloaded state (mirrors DataManager logic).
 * Used at bootstrap: loadGalleryData(element) → buildPreloadedState(data, element) → createGalleryStore(preloadedState).
 *
 * @param {Object}      data    - Raw gallery data from script tag (PHP output). data.settings = grouped (v2).
 * @param {HTMLElement} element - Gallery container (for galleryId fallback)
 * @return {Object} Preloaded state for configureStore
 */
export function buildPreloadedState(data, element) {
	const settings = data.settings || {};

	const rawItems = Array.isArray(data.items) ? data.items : [];
	const metadata = { ...(data.metadata || {}) };
	const isSettingsEditorPreview =
		metadata.displayContext === 'settings-editor-preview';
	const bootstrapPagination =
		data.pagination && typeof data.pagination === 'object'
			? { ...data.pagination }
			: {};

	let effectivePaginationBootstrap = bootstrapPagination;
	const shouldDerivePaginationFromSettings = Object.keys(settings).length > 0;

	if (shouldDerivePaginationFromSettings) {
		const paginationModeOn = isPaginationModeEnabledFromFlatLike(
			paginationFlatFromGroupedSettings(settings)
		);
		let serverCatalogForDerive =
			paginationModeOn &&
			(bootstrapPagination.type === 'server' ||
				metadata.catalogPaged === true);
		if (isSettingsEditorPreview) {
			serverCatalogForDerive = false;
		}
		const totalImagesForPagination = serverCatalogForDerive
			? Number(bootstrapPagination.totalItems ?? rawItems.length)
			: rawItems.length;
		effectivePaginationBootstrap = {
			...bootstrapPagination,
			...paginationFromGroupedSettings(settings, {
				totalItems: totalImagesForPagination,
				serverCatalog: serverCatalogForDerive,
			}),
		};
	}

	const galleryId =
		metadata.galleryId ||
		(element && (element.id || element.getAttribute('data-gallery-id'))) ||
		null;

	// Derive flat config from grouped settings (v2). Fallback to legacy data.config if no settings.
	let config;
	if (Object.keys(settings).length > 0) {
		config = settingsToConfig(settings);
	} else {
		config = { ...(data.config || {}) };
	}

	const paginationMode = effectivePaginationBootstrap.mode || 'page';
	const paginationType =
		paginationMode === 'infinite-scroll'
			? 'server'
			: effectivePaginationBootstrap.type || 'client';

	const visitorPaginationEnabled = isSettingsEditorPreview
		? false
		: effectivePaginationBootstrap.enabled || false;

	let isServerCatalog =
		visitorPaginationEnabled &&
		(effectivePaginationBootstrap.type === 'server' ||
			data.metadata?.catalogPaged === true);
	if (isSettingsEditorPreview) {
		isServerCatalog = false;
	}

	const pagination = {
		enabled: visitorPaginationEnabled,
		mode: paginationMode,
		type: paginationType,
		perPage: effectivePaginationBootstrap.perPage || 12,
		currentPage: effectivePaginationBootstrap.currentPage || 1,
		totalItems: isServerCatalog
			? Number(effectivePaginationBootstrap.totalItems ?? rawItems.length)
			: rawItems.length,
		totalPages: isServerCatalog
			? Math.max(1, Number(effectivePaginationBootstrap.totalPages ?? 1))
			: 1,
		hasMore: false,
		loading: false,
	};

	const filtering = {
		enabled: isSettingsEditorPreview
			? false
			: data.filtering?.enabled || false,
		type: data.filtering?.type || 'client',
		activeFilters: [],
		availableFilters: data.filtering?.availableFilters || [],
	};

	// Initial display items: if client pagination, slice; else all (or server will replace)
	let items = [...rawItems];
	if (
		pagination.enabled &&
		pagination.type === 'client' &&
		pagination.mode === 'page'
	) {
		const start = (pagination.currentPage - 1) * pagination.perPage;
		items = rawItems.slice(start, start + pagination.perPage);
		pagination.totalItems = rawItems.length;
		pagination.totalPages =
			Math.ceil(rawItems.length / pagination.perPage) || 1;
	}

	if (isServerCatalog) {
		pagination.hasMore = pagination.currentPage < pagination.totalPages;
	}

	const layoutType = config.type || 'creative-gallery';
	const skipEditorPageBreakLayouts = new Set([
		'slider',
		'story',
		'bnb',
		'parallax-masonry',
	]);
	if (
		isSettingsEditorPreview &&
		!skipEditorPageBreakLayouts.has(layoutType)
	) {
		const step = editorPreviewPageBreakStep(settings);
		if (step !== null) {
			items = insertEditorPreviewPageBreaks(items, step);
		}
	}

	const catalogFetch = isSettingsEditorPreview
		? null
		: buildCatalogFetchFunction(data.catalogApi?.itemsUrl);

	const catalogFetchResolved = isSettingsEditorPreview
		? null
		: data.fetchFunction || catalogFetch || null;

	const needsCatalogItemsFetch =
		isServerCatalog ||
		(filtering.enabled && filtering.type === 'server');

	return {
		gallery: {
			settings,
			config,
			metadata,
			galleryId,
			fetchFunction: needsCatalogItemsFetch ? catalogFetchResolved : null,
		},
		items: {
			items,
			originalItems: [...rawItems],
			filteredItems: null,
		},
		pagination,
		filtering,
	};
}
