/**
 * Visual navigation model for the v2 settings editor — maps schema v2 groups into UX categories.
 * Field rendering will attach to `groups[]` keys later; this file is the single source of tab structure.
 */
import { __ } from '@wordpress/i18n';

/**
 * @typedef {Object} SettingsEditorCategory
 * @property {string}   name          Stable slug for TabPanel.
 * @property {string}   title         Primary tab label.
 * @property {string}   description   Short subtitle shown in panel header.
 * @property {string[]} groups        V2 group keys (REST / schema) covered in this tab.
 * @property {Object}   [visibleWhen] Optional. If set, category is listed only when `evaluateWhen` passes (same shape as form-rules `when`).
 */

/** @type {SettingsEditorCategory[]} */
export const SETTINGS_EDITOR_CATEGORIES = [
	{
		name: 'gallery',
		title: __('Gallery & layout', 'modula-best-grid-gallery'),
		description: __(
			'Gallery type, dimensions, shuffle, grid layout, responsive columns — and all Slider-type options when the gallery is a slider (same placement as the legacy General tab).',
			'modula-best-grid-gallery'
		),
		groups: ['general', 'slider', 'layout', 'responsive'],
	},
	{
		name: 'performance',
		title: __('Performance', 'modula-best-grid-gallery'),
		description: __(
			'Loading strategy and performance-related options.',
			'modula-best-grid-gallery'
		),
		groups: ['performance'],
	},
	{
		name: 'appearance',
		title: __('Appearance', 'modula-best-grid-gallery'),
		description: __(
			'Captions, loading animations, and surface styling.',
			'modula-best-grid-gallery'
		),
		groups: ['captions', 'style', 'loadingEffects'],
	},
	{
		name: 'hover',
		title: __('Hover', 'modula-best-grid-gallery'),
		description: __(
			'Hover effects and cursor behavior (more controls later).',
			'modula-best-grid-gallery'
		),
		groups: ['hover'],
	},
	{
		name: 'lightbox',
		title: __('Lightbox', 'modula-best-grid-gallery'),
		description: __(
			'Flow: how images open → title/caption in the lightbox → keyboard/touch/wheel → fullscreen & toolbar buttons → slide controls → transitions → show-all / thumbnail strip → advanced styling.',
			'modula-best-grid-gallery'
		),
		groups: ['lightbox'],
	},
	{
		name: 'playback',
		title: __('Slideshow', 'modula-best-grid-gallery'),
		description: __(
			'Slideshow timing when that mode is enabled (separate from per-gallery slider layout, which lives under Gallery & layout).',
			'modula-best-grid-gallery'
		),
		groups: ['slideshow'],
	},
	{
		name: 'video',
		title: __('Video', 'modula-best-grid-gallery'),
		description: __(
			'Video playback, icons, and in-gallery preview. Shown when the gallery type is Video.',
			'modula-best-grid-gallery'
		),
		groups: ['video'],
		visibleWhen: { path: 'general.type', eq: 'video' },
	},
	{
		name: 'social',
		title: __('Enable social sharing', 'modula-best-grid-gallery'),
		description: __(
			'Show a bar of sharing buttons on each image and configure networks.',
			'modula-best-grid-gallery'
		),
		groups: ['social'],
	},
	{
		name: 'interaction',
		title: __('Interaction', 'modula-best-grid-gallery'),
		description: __(
			'Instagram sync, comments, deeplinks, and zoom.',
			'modula-best-grid-gallery'
		),
		groups: ['deeplink', 'instagram', 'comments', 'zoom'],
	},
	{
		name: 'filters',
		title: __('Filters', 'modula-best-grid-gallery'),
		description: __(
			'Front-end gallery filters and how visitors narrow the visible images.',
			'modula-best-grid-gallery'
		),
		groups: ['filters'],
	},
	{
		name: 'pagination',
		title: __('Pagination', 'modula-best-grid-gallery'),
		description: __(
			'Paging, load more, infinite scroll, and pagination styling.',
			'modula-best-grid-gallery'
		),
		groups: ['pagination'],
	},
	{
		name: 'privacy',
		title: __('Metadata & licensing', 'modula-best-grid-gallery'),
		description: __(
			'Photo metadata and image licensing.',
			'modula-best-grid-gallery'
		),
		groups: ['exif', 'licensing'],
	},
	{
		name: 'imageGuardian',
		title: __('Image Guardian', 'modula-best-grid-gallery'),
		description: __(
			'Password protection, image protection, and watermarking.',
			'modula-best-grid-gallery'
		),
		groups: ['passwordProtect', 'protection', 'watermark'],
	},
	{
		name: 'download',
		title: __('Download', 'modula-best-grid-gallery'),
		description: __(
			'Visitor download controls and download button behavior.',
			'modula-best-grid-gallery'
		),
		groups: ['download'],
	},
	{
		name: 'proofing',
		title: __('Image proofing', 'modula-best-grid-gallery'),
		description: __(
			'Let clients select images, limits, and notices for approval workflows.',
			'modula-best-grid-gallery'
		),
		groups: ['proofing'],
	},
	{
		name: 'custom',
		title: __('Customizations', 'modula-best-grid-gallery'),
		description: __(
			'Custom CSS and editor preferences.',
			'modula-best-grid-gallery'
		),
		groups: ['customizations'],
	},
];

/** Human-readable labels per v2 group key (cards, future field chrome). */
export const GROUP_LABELS = {
	general: __('General', 'modula-best-grid-gallery'),
	layout: __('Layout', 'modula-best-grid-gallery'),
	responsive: __('Responsive', 'modula-best-grid-gallery'),
	performance: __('Performance', 'modula-best-grid-gallery'),
	captions: __('Captions & titles', 'modula-best-grid-gallery'),
	hover: __('Hover', 'modula-best-grid-gallery'),
	style: __('Style', 'modula-best-grid-gallery'),
	loadingEffects: __('Loading effects', 'modula-best-grid-gallery'),
	lightbox: __('Lightbox', 'modula-best-grid-gallery'),
	slider: __('Slider', 'modula-best-grid-gallery'),
	video: __('Video', 'modula-best-grid-gallery'),
	slideshow: __('Slideshow', 'modula-best-grid-gallery'),
	social: __('Enable social sharing', 'modula-best-grid-gallery'),
	filters: __('Filters', 'modula-best-grid-gallery'),
	pagination: __('Pagination', 'modula-best-grid-gallery'),
	deeplink: __('Deeplink', 'modula-best-grid-gallery'),
	passwordProtect: __('Password', 'modula-best-grid-gallery'),
	protection: __('Protection', 'modula-best-grid-gallery'),
	download: __('Download', 'modula-best-grid-gallery'),
	zoom: __('Zoom', 'modula-best-grid-gallery'),
	watermark: __('Watermark', 'modula-best-grid-gallery'),
	exif: __('Photo metadata', 'modula-best-grid-gallery'),
	licensing: __('Licensing', 'modula-best-grid-gallery'),
	comments: __('Comments', 'modula-best-grid-gallery'),
	proofing: __('Image proofing', 'modula-best-grid-gallery'),
	instagram: __('Instagram', 'modula-best-grid-gallery'),
	customizations: __('Customizations', 'modula-best-grid-gallery'),
};
