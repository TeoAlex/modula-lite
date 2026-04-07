/**
 * Sidebar category icons — @wordpress/icons only (same bundle as WP admin).
 * Keys match SETTINGS_EDITOR_CATEGORIES[].name
 */
import {
	chartBar,
	code,
	color,
	details,
	download,
	filter,
	fullscreen,
	layout,
	link,
	media,
	page,
	people,
	shadow,
	shield,
	info,
	share,
	video,
} from '@wordpress/icons';

export const TAKEOVER_CATEGORY_ICONS = {
	gallery: layout,
	performance: chartBar,
	appearance: color,
	hover: shadow,
	lightbox: fullscreen,
	playback: media,
	video,
	social: share,
	interaction: link,
	filters: filter,
	pagination: page,
	privacy: details,
	imageLicensing: info,
	imageGuardian: shield,
	download,
	proofing: people,
	custom: code,
};
