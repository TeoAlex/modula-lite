/**
 * Bootstrap helpers for the takeover live preview Redux store (dimensions + item cloning).
 */
import { createGalleryStore } from 'gallery-shared/store';
import { buildPreloadedState } from 'gallery-shared/utils/preloadState';

/**
 * CSS width for #modula-{id} from grouped general.width (v2 string or number).
 *
 * @param {unknown} raw
 * @return {string} CSS width value, or 100% when unset or unsafe.
 */
export function previewGalleryWidthCss(raw) {
	if (raw === undefined || raw === null) {
		return '100%';
	}
	const s =
		typeof raw === 'number' && Number.isFinite(raw)
			? `${Math.round(raw)}px`
			: String(raw).trim();
	if (!s) {
		return '100%';
	}
	if (/^\d+(\.\d+)?$/.test(s)) {
		return `${s}px`;
	}
	if (s.length > 64) {
		return '100%';
	}
	return s;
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
 * Build the Redux store used by the takeover live preview.
 *
 * @param {{ bootstrap: object, groupedSettings: object, previewViewport: 'desktop'|'tablet'|'mobile' }} args
 * @return {*} Configured gallery preview store (createGalleryStore result).
 */
export function createTakeoverLivePreviewReduxStore({
	bootstrap,
	groupedSettings,
	previewViewport,
}) {
	const galleryType =
		groupedSettings?.general?.type &&
		typeof groupedSettings.general.type === 'string'
			? groupedSettings.general.type
			: '';
	const merged = {
		...bootstrap,
		settings: groupedSettings,
		metadata: {
			...(bootstrap?.metadata && typeof bootstrap.metadata === 'object'
				? bootstrap.metadata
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
			height: previewH,
			desktopHeight: previewH,
		},
	};
	return createGalleryStore(preloaded);
}
