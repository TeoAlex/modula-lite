/**
 * Modula Gallery - Data Loader
 * Loads gallery data from JS object near the gallery element
 *
 * @package
 */

/**
 * Find and load gallery data object from script tag near the gallery
 *
 * @param {HTMLElement} element - Gallery container element
 * @return {Object|null} Gallery data object or null
 */
export function loadGalleryData(element) {
	// Look for script tag with data-modula-gallery-id matching the gallery
	const galleryId = element.id || element.getAttribute('data-gallery-id');

	if (!galleryId) {
		// Try to find script tag immediately before or after the gallery
		const scriptTag = element.previousElementSibling;
		if (
			scriptTag &&
			scriptTag.tagName === 'SCRIPT' &&
			scriptTag.type === 'application/json' &&
			scriptTag.hasAttribute('data-modula-gallery')
		) {
			return parseScriptData(scriptTag);
		}

		// Try next sibling
		const nextScriptTag = element.nextElementSibling;
		if (
			nextScriptTag &&
			nextScriptTag.tagName === 'SCRIPT' &&
			nextScriptTag.type === 'application/json' &&
			nextScriptTag.hasAttribute('data-modula-gallery')
		) {
			return parseScriptData(nextScriptTag);
		}

		// Try parent's previous sibling
		const parent = element.parentElement;
		if (parent) {
			const parentPrevScript = parent.previousElementSibling;
			if (
				parentPrevScript &&
				parentPrevScript.tagName === 'SCRIPT' &&
				parentPrevScript.type === 'application/json' &&
				parentPrevScript.hasAttribute('data-modula-gallery')
			) {
				return parseScriptData(parentPrevScript);
			}
		}

		return null;
	}

	// Look for script tag with matching ID
	const scriptSelector = `script[data-modula-gallery-id="${galleryId}"]`;
	const scriptTag = document.querySelector(scriptSelector);

	if (scriptTag) {
		return parseScriptData(scriptTag);
	}

	// Fallback: look for window object
	if (typeof window !== 'undefined' && window.modulaGalleries) {
		const galleryData = window.modulaGalleries[galleryId];
		if (galleryData) {
			return galleryData;
		}
	}

	return null;
}

/**
 * Parse data from script tag
 *
 * @param {HTMLElement} scriptTag - Script element
 * @return {Object|null} Parsed data or null
 */
function parseScriptData(scriptTag) {
	try {
		const textContent = scriptTag.textContent || scriptTag.innerHTML;
		if (!textContent) {
			return null;
		}

		return JSON.parse(textContent);
	} catch (error) {
		console.error('Modula: Failed to parse gallery data from script tag', error);
		return null;
	}
}

/**
 * Create default data structure
 *
 * @param {HTMLElement} element - Gallery element
 * @return {Object} Default data structure
 */
export function createDefaultData(element) {
	// Try to parse from data-config as fallback
	const dataConfig = element.getAttribute('data-config');
	let config = {};

	if (dataConfig) {
		try {
			config = JSON.parse(dataConfig);
		} catch (e) {
			console.warn('Modula: Failed to parse data-config', e);
		}
	}

	return {
		config,
		items: [],
		metadata: {},
		pagination: {
			enabled: false,
			type: 'client',
			perPage: 12,
			currentPage: 1,
		},
		filtering: {
			enabled: false,
			type: 'client',
			activeFilters: [],
			availableFilters: [],
		},
	};
}
