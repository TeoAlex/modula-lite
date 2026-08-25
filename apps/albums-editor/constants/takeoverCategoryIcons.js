/**
 * Main sidebar category icons — @wordpress/icons only (WP admin bundle).
 * Keys match SETTINGS_EDITOR_CATEGORIES[].name (same taxonomy as gallery-editor).
 */
import {
	code,
	grid,
	image,
	link,
	settings,
	shield,
	tag,
	video,
} from '@wordpress/icons';

export const TAKEOVER_CATEGORY_ICONS = {
	layout: grid,
	lightbox: image,
	filters: tag,
	interaction: link,
	protection: shield,
	advanced: settings,
	video,
	custom: code,
};
