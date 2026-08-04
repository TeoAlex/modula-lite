/**
 * Copy and helper strings for sidebar layout V2 (nav + hub rows).
 */
import { __ } from '@wordpress/i18n';
import { humanizeKey } from '../logic/humanizeKey';

/** @type {Record<string, string>} */
export const SIDEBAR_V2_CATEGORY_NAV_HELP = {
	layout: __('Structure and image sizing', 'modula-best-grid-gallery'),
	lightbox: __('Image viewing experience', 'modula-best-grid-gallery'),
	filters: __('Filter bar and sorting options', 'modula-best-grid-gallery'),
	interaction: __('Hover, clicks, and effects', 'modula-best-grid-gallery'),
	protection: __(
		'Right-click, copy and security',
		'modula-best-grid-gallery'
	),
	advanced: __('Tools to optimize your gallery', 'modula-best-grid-gallery'),
	video: __('Playback and in-gallery preview', 'modula-best-grid-gallery'),
};

/** Short panel intro under the section title in V2. */
/** @type {Record<string, string>} */
export const SIDEBAR_V2_CATEGORY_PANEL_DESC = {
	layout: __(
		'Control gallery structure, spacing, captions, and responsive behavior.',
		'modula-best-grid-gallery'
	),
	lightbox: __(
		'Control how images open and behave in the lightbox experience.',
		'modula-best-grid-gallery'
	),
	filters: __(
		'Manage filter labels, appearance, and mobile behavior.',
		'modula-best-grid-gallery'
	),
	interaction: __(
		'Configure downloads, social sharing, and visitor comments.',
		'modula-best-grid-gallery'
	),
	protection: __(
		'Watermark, password protection, licensing, and image guardian.',
		'modula-best-grid-gallery'
	),
	advanced: __(
		'EXIF, performance, integrations, and technical options.',
		'modula-best-grid-gallery'
	),
	video: __(
		'Video playback, icons, and in-gallery preview settings.',
		'modula-best-grid-gallery'
	),
};

/**
 * Hub row helper text keyed by groupedPath or `drill:${label}` or `group:${key}`.
 * @type {Record<string, string>}
 */
export const SIDEBAR_V2_HUB_ROW_HELP = {
	'lightbox.lightbox': __(
		'Choose what happens when an image is clicked.',
		'modula-best-grid-gallery'
	),
	'drill:Behavior': __(
		'Background, closing, and focus behavior',
		'modula-best-grid-gallery'
	),
	'drill:Navigation': __(
		'Arrow keys, swipe, and close controls',
		'modula-best-grid-gallery'
	),
	'lightbox.toolbar': __(
		'Show or hide the top toolbar',
		'modula-best-grid-gallery'
	),
	'drill:Captions': __(
		'Show captions and control placement',
		'modula-best-grid-gallery'
	),
	'slideshow.enableSlideshow': __(
		'Auto-play and timing settings',
		'modula-best-grid-gallery'
	),
	'pagination.enablePagination': __(
		'Split large galleries into pages',
		'modula-best-grid-gallery'
	),
	'download.enableDownload': __(
		'Allow visitors to download images',
		'modula-best-grid-gallery'
	),
	'social.enableSocial': __(
		'Add social sharing buttons to the gallery',
		'modula-best-grid-gallery'
	),
	'comments.commentStatus': __(
		'Enable comments on gallery images',
		'modula-best-grid-gallery'
	),
	'watermark.enableWatermark': __(
		'Add a watermark overlay to images',
		'modula-best-grid-gallery'
	),
	'passwordProtect.enablePassword': __(
		'Require a password to view the gallery',
		'modula-best-grid-gallery'
	),
	'exif.enableExif': __(
		'Display camera metadata on images',
		'modula-best-grid-gallery'
	),
	'zoom.enableZoom': __(
		'Enable zoom on image hover or click',
		'modula-best-grid-gallery'
	),
	'deeplink.modulaDeeplink': __(
		'Link directly to a specific image',
		'modula-best-grid-gallery'
	),
};

/**
 * @param {object|null} field
 * @returns {string}
 */
export function resolveHubV2FieldLabel(field) {
	if (!field) {
		return '';
	}
	if (typeof field.editorLabel === 'string' && field.editorLabel !== '') {
		return field.editorLabel;
	}
	return humanizeKey(field.groupedKey || '');
}

/**
 * @param {object} section
 * @param {object|null} [field]
 * @param {string} [drillLabel]
 * @returns {string}
 */
export function getSidebarV2HubRowHelp(section, field = null, drillLabel = '') {
	if (section?.type === 'field' && typeof section.groupedPath === 'string') {
		const byPath = SIDEBAR_V2_HUB_ROW_HELP[section.groupedPath.trim()];
		if (byPath) {
			return byPath;
		}
	}
	if (section?.type === 'drill') {
		const label =
			drillLabel ||
			(typeof section.label === 'string' ? section.label.trim() : '');
		if (label !== '') {
			const byDrill = SIDEBAR_V2_HUB_ROW_HELP[`drill:${label}`];
			if (byDrill) {
				return byDrill;
			}
		}
		if (typeof section.group === 'string' && section.group !== '') {
			const byGroup = SIDEBAR_V2_HUB_ROW_HELP[`group:${section.group}`];
			if (byGroup) {
				return byGroup;
			}
		}
	}
	if (
		field?.editorDescription &&
		typeof field.editorDescription === 'string'
	) {
		return field.editorDescription.trim();
	}
	return '';
}

/**
 * Footnote under featured cards — omitted when it would repeat the helper.
 * @param {object|null} field
 * @param {string} helper
 * @returns {string}
 */
export function getSidebarV2HubRowFootnote(field, helper = '') {
	if (!field || typeof field.editorDescription !== 'string') {
		return '';
	}
	const foot = field.editorDescription.trim();
	if (!foot || foot === helper) {
		return '';
	}
	// Upsell copy is rendered under the control; skip long schema descriptions.
	if (
		field.schema?.editorGalleryTypeUpsell ||
		field.schema?.editorLightboxLiteUpsell
	) {
		return '';
	}
	return foot;
}

/**
 * @param {string} categoryName
 * @param {string} [fallbackDescription]
 * @returns {string}
 */
export function getSidebarV2CategoryNavHelp(
	categoryName,
	fallbackDescription = ''
) {
	return (
		SIDEBAR_V2_CATEGORY_NAV_HELP[categoryName] || fallbackDescription || ''
	);
}

/**
 * @param {string} categoryName
 * @param {string} [fallbackDescription]
 * @returns {string}
 */
export function getSidebarV2CategoryPanelDesc(
	categoryName,
	fallbackDescription = ''
) {
	return (
		SIDEBAR_V2_CATEGORY_PANEL_DESC[categoryName] ||
		fallbackDescription ||
		''
	);
}
