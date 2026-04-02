/**
 * Derive pagination bootstrap fields from grouped v2 settings.
 * Redux `enabled` follows the settings UI (numbered / infinite / load-more toggles only).
 * `maxImagesCount` alone does not turn pagination on, so default saved counts do not hide images.
 *
 * @package
 */

/**
 * @param {unknown} v
 * @return {boolean} True when the UI flag is in an “on” state.
 */
function isTruthyPaginationFlag(v) {
	if (v === true || v === 1 || v === '1') {
		return true;
	}
	if (typeof v === 'string' && v.toLowerCase().trim() === 'true') {
		return true;
	}
	return false;
}

/**
 * Rough mobile match for per-page (parity with wp_is_mobile() in PHP).
 * @return {boolean} True when the viewport is treated as mobile (narrow).
 */
function isLikelyMobileViewport() {
	if (typeof window === 'undefined') {
		return false;
	}
	try {
		return window.matchMedia('(max-width: 782px)').matches;
	} catch {
		return false;
	}
}

/**
 * @param {Record<string, unknown>} flat
 * @return {number} 0 when unset / unlimited
 */
export function resolvePerPageFromFlatLike(flat) {
	const mobile = isLikelyMobileViewport();
	const mMobile = flat.maxImagesCount_mobile;
	const mDesk = flat.maxImagesCount;
	if (
		mobile &&
		mMobile !== undefined &&
		mMobile !== null &&
		mMobile !== '' &&
		!Number.isNaN(Number(mMobile)) &&
		Number(mMobile) > 0
	) {
		return Math.floor(Number(mMobile));
	}
	if (
		mDesk !== undefined &&
		mDesk !== null &&
		mDesk !== '' &&
		!Number.isNaN(Number(mDesk)) &&
		Number(mDesk) > 0
	) {
		return Math.floor(Number(mDesk));
	}
	return 0;
}

function isTruthyPaginationSettingValue(val) {
	if (
		val === undefined ||
		val === null ||
		val === false ||
		val === 0 ||
		val === '0' ||
		val === ''
	) {
		return false;
	}
	if (typeof val === 'string') {
		const t = val.toLowerCase().trim();
		if (t === 'false' || t === 'no' || t === 'off' || t === '0') {
			return false;
		}
	}
	return true;
}

/**
 * Numbered / infinite / load-more toggles only (matches what users enable in settings).
 * Does not treat `maxImagesCount` alone as pagination on.
 *
 * @param {Record<string, unknown>} flat
 * @return {boolean} True when at least one pagination mode is on.
 */
export function isPaginationModeEnabledFromFlatLike(flat) {
	for (const k of [
		'enable_pagination',
		'enable_infinite_scroll',
		'enable_load_more',
	]) {
		if (isTruthyPaginationSettingValue(flat[k])) {
			return true;
		}
	}

	return false;
}

/**
 * Same idea as PHP `Modern_Gallery::is_any_pagination_enabled` (includes max-per-page).
 *
 * @param {Record<string, unknown>} flat
 * @return {boolean} True when max-per-page or any pagination mode is active.
 */
export function isAnyPaginationEnabledFromFlatLike(flat) {
	if (resolvePerPageFromFlatLike(flat) > 0) {
		return true;
	}
	return isPaginationModeEnabledFromFlatLike(flat);
}

/**
 * Flat pagination keys from grouped `settings.pagination` (modula_settings_v2).
 *
 * @param {Object} settings Grouped v2 settings.
 * @return {Record<string, unknown>} Shape compatible with resolvePerPage / isAnyEnabled helpers.
 */
export function paginationFlatFromGroupedSettings(settings) {
	const pg =
		settings &&
		typeof settings === 'object' &&
		settings.pagination &&
		typeof settings.pagination === 'object'
			? settings.pagination
			: {};
	return {
		maxImagesCount: pg.maxImagesCount,
		maxImagesCount_mobile: pg.maxImagesCountMobile,
		enable_pagination: pg.enablePagination,
		enable_infinite_scroll: pg.enableInfiniteScroll,
		enable_load_more: pg.enableLoadMore,
	};
}

/**
 * Step (items per “page”) for settings-editor preview dividers, or null when nothing limits the grid.
 * Requires a pagination mode toggle; `maxImagesCount` alone does not insert dividers.
 *
 * @param {Object} settings Grouped v2 settings.
 * @return {number|null} Positive step, or null when pagination is fully off.
 */
export function editorPreviewPageBreakStep(settings) {
	const flat = paginationFlatFromGroupedSettings(settings);
	if (!isPaginationModeEnabledFromFlatLike(flat)) {
		return null;
	}
	let per = resolvePerPageFromFlatLike(flat);
	if (per <= 0) {
		per = 12;
	}
	return Math.max(1, per);
}

/**
 * Build pagination slice fields from grouped settings.pagination (and totals from bootstrap).
 *
 * @param {Object}  settings              Grouped v2 settings.
 * @param {Object}  options
 * @param {number}  options.totalItems    Item count for totalPages (full gallery or first page + meta).
 * @param {boolean} options.serverCatalog Same as bootstrap server paging.
 * @return {Object} Partial pagination payload (enabled, mode, type, perPage, currentPage, totalItems, totalPages).
 */
export function paginationFromGroupedSettings(settings, options = {}) {
	const { totalItems = 0, serverCatalog = false } = options;
	const flat = paginationFlatFromGroupedSettings(settings);

	let perPage = resolvePerPageFromFlatLike(flat);
	if (perPage <= 0) {
		perPage = 12;
	}
	const enabled = isPaginationModeEnabledFromFlatLike(flat);

	let mode = 'page';
	if (isTruthyPaginationFlag(flat.enable_infinite_scroll)) {
		mode = 'infinite-scroll';
	}

	const type = serverCatalog && enabled ? 'server' : 'client';

	let totalPages =
		enabled && perPage > 0 ? Math.ceil(Number(totalItems) / perPage) : 1;
	if (totalPages < 1) {
		totalPages = 1;
	}

	return {
		enabled,
		mode,
		type,
		perPage,
		currentPage: 1,
		totalItems,
		totalPages,
	};
}
