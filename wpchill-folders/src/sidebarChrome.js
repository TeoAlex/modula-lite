/**
 * Pure helpers for Media Library sidebar width, collapse, and persistence.
 */

export const SIDEBAR_WIDTH_MIN = 180;
export const SIDEBAR_WIDTH_MAX = 480;
export const SIDEBAR_WIDTH_DEFAULT = 240;
export const SIDEBAR_COLLAPSED_WIDTH = 36;

const STORAGE_PREFIX = 'wpchill-folders-sidebar-chrome';

/**
 * @param {unknown} raw Candidate width.
 * @return {number} Width inside the documented range.
 */
export function clampSidebarWidth(raw) {
	const value = Number(raw);
	if (!Number.isFinite(value)) {
		return SIDEBAR_WIDTH_DEFAULT;
	}
	return Math.min(
		SIDEBAR_WIDTH_MAX,
		Math.max(SIDEBAR_WIDTH_MIN, Math.round(value))
	);
}

/**
 * @param {{ startWidth: number, startX: number, clientX: number }} args Pointer resize.
 * @return {number} Clamped width.
 */
export function nextWidthFromPointer({ startWidth, startX, clientX } = {}) {
	return clampSidebarWidth(
		Number(startWidth) + (Number(clientX) - Number(startX))
	);
}

/**
 * @param {unknown} userId WordPress user id.
 * @return {string} localStorage key for that user.
 */
export function sidebarChromeStorageKey(userId) {
	const id = Number(userId);
	const suffix = Number.isInteger(id) && id > 0 ? String(id) : '0';
	return `${STORAGE_PREFIX}:${suffix}`;
}

/**
 * @param {unknown} raw Stored chrome payload.
 * @return {{ width: number, collapsed: boolean }}
 */
export function parseSidebarChrome(raw) {
	if (!raw || typeof raw !== 'object') {
		return {
			width: SIDEBAR_WIDTH_DEFAULT,
			collapsed: false,
		};
	}
	return {
		width: clampSidebarWidth(raw.width),
		collapsed: raw.collapsed === true,
	};
}

/**
 * @param {{ getItem?: Function }|null|undefined} storage Web storage.
 * @param {unknown} userId WordPress user id.
 * @return {{ width: number, collapsed: boolean }}
 */
export function readSidebarChrome(storage, userId) {
	if (!storage || typeof storage.getItem !== 'function') {
		return parseSidebarChrome(null);
	}
	const raw = storage.getItem(sidebarChromeStorageKey(userId));
	if (!raw) {
		return parseSidebarChrome(null);
	}
	try {
		return parseSidebarChrome(JSON.parse(raw));
	} catch (err) {
		return parseSidebarChrome(null);
	}
}

/**
 * @param {{ setItem?: Function }|null|undefined} storage Web storage.
 * @param {unknown} userId WordPress user id.
 * @param {{ width?: unknown, collapsed?: unknown }} chrome Chrome to persist.
 * @return {{ width: number, collapsed: boolean }} Parsed chrome that was written.
 */
export function writeSidebarChrome(storage, userId, chrome) {
	const next = parseSidebarChrome(chrome);
	if (storage && typeof storage.setItem === 'function') {
		storage.setItem(sidebarChromeStorageKey(userId), JSON.stringify(next));
	}
	return next;
}

/**
 * @param {{ collapsed: boolean, libraryMode: string }} args Host state.
 * @return {string} Class names for the sidebar host.
 */
export function sidebarHostClassNames({ collapsed, libraryMode } = {}) {
	const classes = ['wpchill-folders-sidebar'];
	if (libraryMode === 'modal') {
		classes.push('wpchill-folders-sidebar--modal');
		return classes.join(' ');
	}
	if (collapsed) {
		classes.push('is-collapsed');
	}
	return classes.join(' ');
}

/**
 * @param {{ collapsed: boolean, width: unknown, libraryMode: string }} args Host state.
 * @return {{ flexBasis?: string, width?: string }} Inline style for the host.
 */
export function sidebarHostStyle({ collapsed, width, libraryMode } = {}) {
	if (libraryMode === 'modal') {
		return {};
	}
	if (collapsed) {
		return {
			flexBasis: `${SIDEBAR_COLLAPSED_WIDTH}px`,
			width: `${SIDEBAR_COLLAPSED_WIDTH}px`,
		};
	}
	const clamped = clampSidebarWidth(width);
	return {
		flexBasis: `${clamped}px`,
		width: `${clamped}px`,
	};
}

/**
 * @param {boolean} collapsed Whether the rail is collapsed.
 * @return {string} Layout wrapper class name.
 */
export function mediaLayoutClassName(collapsed) {
	const classes = ['wpchill-folders-media-layout'];
	if (collapsed) {
		classes.push('is-sidebar-collapsed');
	}
	return classes.join(' ');
}

/**
 * @param {{ collapsed: boolean, libraryMode: string }} args Chrome state.
 * @return {boolean} Whether the expand control should mount.
 */
export function shouldRenderExpandControl({ collapsed, libraryMode } = {}) {
	if (libraryMode === 'modal') {
		return false;
	}
	return Boolean(collapsed);
}
