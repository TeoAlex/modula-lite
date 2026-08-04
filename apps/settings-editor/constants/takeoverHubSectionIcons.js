/**
 * Hub submenu / hub-field icons — keys match `icon` on `hubSections` items from `editorNavigation` (PHP).
 */
import {
	atSymbol,
	brush,
	caption,
	capturePhoto,
	chartBar,
	cog,
	comment,
	desktop,
	download,
	fullscreen,
	gallery,
	image,
	info,
	layout as layoutIcon,
	link,
	lock,
	menu,
	mobile,
	navigation,
	next,
	people,
	queryPagination,
	search,
	share,
	shield,
	shuffle,
	styles,
} from '@wordpress/icons';

/** @type {Record<string, object>} */
export const TAKEOVER_HUB_ICON_BY_ID = {
	atSymbol,
	brush,
	caption,
	capturePhoto,
	chartBar,
	cog,
	comment,
	desktop,
	download,
	fullscreen,
	gallery,
	image,
	info,
	layout: layoutIcon,
	link,
	lock,
	menu,
	mobile,
	navigation,
	next,
	people,
	queryPagination,
	search,
	share,
	shield,
	shuffle,
	styles,
};

/**
 * @param {object|null|undefined} section Hub drill/field section from `editorNavigation`.
 * @return {object|null} WordPress `Icon` component source, or null when unknown/missing.
 */
export function resolveTakeoverHubSectionIcon(section) {
	if (!section || typeof section !== 'object') {
		return null;
	}
	const id = typeof section.icon === 'string' ? section.icon.trim() : '';
	if (id && TAKEOVER_HUB_ICON_BY_ID[id]) {
		return TAKEOVER_HUB_ICON_BY_ID[id];
	}
	return null;
}
