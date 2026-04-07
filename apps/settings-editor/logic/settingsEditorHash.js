/**
 * Settings takeover: URL hash (#!category) is the source of truth for the open panel.
 * Maps legacy metabox tab hashes (#!modula-general, …) to v2 editor category `name` values.
 */

/**
 * Legacy `data-tab` / hash segment (from classic Modula settings) → v2 `SETTINGS_EDITOR_CATEGORIES[].name`.
 * @type {Record<string, string>}
 */
const LEGACY_HASH_TO_CATEGORY = {
	'modula-general': 'gallery',
	'modula-lightboxes': 'lightbox',
	'modula-filters': 'filters',
	'modula-captions': 'appearance',
	'modula-social': 'social',
	'modula-image-loaded-effects': 'appearance',
	'modula-image_licensing': 'imageLicensing',
	'modula-hover-effect': 'hover',
	'modula-video': 'video',
	'modula-style': 'appearance',
	'modula-speedup': 'performance',
	'modula-exif': 'privacy',
	'modula-download': 'download',
	'modula-zoom': 'interaction',
	'modula-responsive': 'gallery',
	'modula-misc': 'imageGuardian',
	'modula-slideshow': 'playback',
	'modula-password_protect': 'imageGuardian',
	'modula-watermark': 'imageGuardian',
	'modula-customizations': 'custom',
	'modula-comments': 'interaction',
	'modula-pagination': 'pagination',
	'modula-proofing': 'proofing',
	'modula-instagram': 'interaction',
};

/**
 * @return {string}
 */
export function parseHashFragment() {
	if (typeof window === 'undefined') {
		return '';
	}
	const raw = window.location.hash || '';
	const bang = raw.match(/^#!(.+)$/);
	if (bang) {
		return decodeURIComponent(bang[1].trim());
	}
	const plain = raw.replace(/^#/, '').trim();
	return plain.startsWith('!')
		? decodeURIComponent(plain.slice(1).trim())
		: decodeURIComponent(plain);
}

/**
 * @param {string}   fragment
 * @param {string[]} validCategoryNames
 * @return {string|null} Resolved v2 category slug, or null if unknown / empty.
 */
export function resolveEditorCategoryFromHash(fragment, validCategoryNames) {
	if (!fragment || !validCategoryNames.length) {
		return null;
	}
	const set = new Set(validCategoryNames);
	if (set.has(fragment)) {
		return fragment;
	}
	const legacy = LEGACY_HASH_TO_CATEGORY[fragment];
	if (legacy && set.has(legacy)) {
		return legacy;
	}
	return null;
}

/**
 * @param {{ name: string }[]} categories
 * @return {{ activeCategory: string, sidebarMode: 'menu' | 'settings' }}
 */
export function getTakeoverStateFromLocationHash(categories) {
	const names = categories.map((c) => c.name);
	const first = names[0] ?? 'gallery';
	const fragment = parseHashFragment();
	if (!fragment) {
		return { activeCategory: first, sidebarMode: 'menu' };
	}
	const resolved = resolveEditorCategoryFromHash(fragment, names);
	return {
		activeCategory: resolved || first,
		sidebarMode: resolved ? 'settings' : 'menu',
	};
}

/**
 * @param {string} categoryName
 */
export function replaceSettingsEditorHash(categoryName) {
	if (typeof window === 'undefined' || !categoryName) {
		return;
	}
	const path = `${window.location.pathname}${window.location.search}`;
	const desiredHash = `#!${categoryName}`;
	if (window.location.hash !== desiredHash) {
		window.history.replaceState(null, '', `${path}${desiredHash}`);
	}
}

/** Remove #! fragment (e.g. when returning to the category list). */
export function clearSettingsEditorHash() {
	if (typeof window === 'undefined') {
		return;
	}
	const path = `${window.location.pathname}${window.location.search}`;
	if (window.location.hash) {
		window.history.replaceState(null, '', path);
	}
}
