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
import { storySettingsToCarousel } from './storySettingsToCarousel';

/**
 * Force story layout on any gallery (debug). Enable via:
 * - URL: ?modula_debug_story=1
 * - or before gallery init: window.ModulaDebugStory = true
 *
 * @return {boolean}
 */
export function isStoryLayoutDebugForced() {
	if (typeof window === 'undefined') {
		return false;
	}
	if (window.ModulaDebugStory === true) {
		return true;
	}
	try {
		const q = new URLSearchParams(window.location.search || '');
		if (
			q.get('modula_debug_story') === '1' ||
			q.get('modula_story') === '1'
		) {
			return true;
		}
	} catch {
		// ignore
	}
	return false;
}

/**
 * Force uniform-grid layout on any gallery (debug). Enable via:
 * - URL: ?modula_debug_uniform_grid=1 or ?modula_uniform_grid=1
 * - or before gallery init: window.ModulaDebugUniformGrid = true
 *
 * Story debug takes precedence if both are enabled.
 *
 * @return {boolean}
 */
export function isUniformGridLayoutDebugForced() {
	if (typeof window === 'undefined') {
		return false;
	}
	if (window.ModulaDebugUniformGrid === true) {
		return true;
	}
	try {
		const q = new URLSearchParams(window.location.search || '');
		if (
			q.get('modula_debug_uniform_grid') === '1' ||
			q.get('modula_uniform_grid') === '1'
		) {
			return true;
		}
	} catch {
		// ignore
	}
	return false;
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
	const rawSettings = data.settings || {};
	const debugStory = isStoryLayoutDebugForced();
	const debugUniform =
		!debugStory && isUniformGridLayoutDebugForced();
	const settings =
		debugStory && Object.keys(rawSettings).length > 0
			? {
					...rawSettings,
					general: {
						...(rawSettings.general || {}),
						type: 'story',
					},
				}
			: debugUniform && Object.keys(rawSettings).length > 0
				? {
						...rawSettings,
						general: {
							...(rawSettings.general || {}),
							type: 'uniform-grid',
						},
					}
				: rawSettings;

	const rawItems = Array.isArray(data.items) ? data.items : [];
	const metadata = data.metadata || {};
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
		if (debugStory) {
			config = {
				...config,
				type: 'story',
				storyCarousel: storySettingsToCarousel({}),
			};
		} else if (debugUniform) {
			config = {
				...config,
				type: 'uniform-grid',
				columns: 4,
				gutter: 10,
				desktopGutter: 10,
				tabletGutter: 10,
				mobileGutter: 10,
				grid_type: 'automatic',
				height: 280,
				desktopHeight: 280,
				tabletHeight: 280,
				mobileHeight: 280,
				enableResponsive: 1,
				tabletColumns: 2,
				mobileColumns: 1,
				lightbox: config.lightbox || 'fancybox',
			};
		}
	}

	const paginationMode = data.pagination?.mode || 'page';
	const paginationType =
		paginationMode === 'infinite-scroll'
			? 'server'
			: data.pagination?.type || 'client';

	const pagination = {
		enabled: data.pagination?.enabled || false,
		mode: paginationMode,
		type: paginationType,
		perPage: data.pagination?.perPage || 12,
		currentPage: data.pagination?.currentPage || 1,
		totalItems: rawItems.length,
		totalPages: 1,
		hasMore: false,
		loading: false,
	};

	const filtering = {
		enabled: data.filtering?.enabled || false,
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

	return {
		gallery: {
			settings,
			config,
			metadata,
			galleryId,
			fetchFunction: data.fetchFunction || null,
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
