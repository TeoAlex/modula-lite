import { __ } from '@wordpress/i18n';

/** @typedef {'edit'|'try-new-editor'|'convert-new-editor'|'quick-edit'|'view'|'copy-shortcode'|'duplicate'|'export'|'trash'|'restore'|'delete-permanently'} ListingRowActionId */

/**
 * @typedef {Object} ListingRowActionDef
 * @property {ListingRowActionId} id
 * @property {(item: Object) => string} getLabel
 * @property {(item: Object) => string} [getDescription]
 * @property {(item: Object) => boolean} isEligible
 * @property {boolean} [isDestructive]
 * @property {boolean} [isStub]
 */

/** @type {Record<ListingRowActionId, ListingRowActionDef>} */
export const LISTING_ROW_ACTION_DEFS = {
	edit: {
		id: 'edit',
		getLabel: (item) =>
			item.type === 'album'
				? __('Edit album', 'modula-best-grid-gallery')
				: __('Edit gallery', 'modula-best-grid-gallery'),
		getDescription: (item) =>
			item.type === 'album'
				? __(
						'Galleries, layout, everything',
						'modula-best-grid-gallery'
					)
				: __('Photos, layout, everything', 'modula-best-grid-gallery'),
		isEligible: (item) => Boolean(item.editUrl) && item.status !== 'trash',
	},
	'try-new-editor': {
		id: 'try-new-editor',
		getLabel: () => __('Try the new editor', 'modula-best-grid-gallery'),
		getDescription: (item) =>
			item.type === 'album'
				? __(
						'Beta copy — original album unchanged',
						'modula-best-grid-gallery'
					)
				: __(
						'Beta copy — original gallery unchanged',
						'modula-best-grid-gallery'
					),
		isEligible: (item) =>
			(item.type === 'gallery' || item.type === 'album') &&
			!item.isBeta &&
			Boolean(item.editUrl) &&
			item.status !== 'trash',
	},
	'convert-new-editor': {
		id: 'convert-new-editor',
		getLabel: () => __('Convert to new editor', 'modula-best-grid-gallery'),
		getDescription: (item) =>
			item.type === 'album'
				? __('Same album and shortcode', 'modula-best-grid-gallery')
				: __('Same gallery and shortcode', 'modula-best-grid-gallery'),
		isEligible: (item) =>
			(item.type === 'gallery' || item.type === 'album') &&
			!item.isBeta &&
			Boolean(item.editUrl) &&
			item.status !== 'trash',
	},
	'quick-edit': {
		id: 'quick-edit',
		getLabel: () => __('Quick edit', 'modula-best-grid-gallery'),
		getDescription: () =>
			__('Name, status, password', 'modula-best-grid-gallery'),
		isEligible: (item) => item.status !== 'trash',
		isStub: true,
	},
	view: {
		id: 'view',
		getLabel: () => __('View on site', 'modula-best-grid-gallery'),
		isEligible: (item) =>
			Boolean(item.viewUrl) && item.status === 'publish',
	},
	'copy-shortcode': {
		id: 'copy-shortcode',
		getLabel: () => __('Copy shortcode', 'modula-best-grid-gallery'),
		isEligible: (item) => Boolean(item.shortcode),
	},
	duplicate: {
		id: 'duplicate',
		getLabel: (item) =>
			item.type === 'album'
				? __('Duplicate album', 'modula-best-grid-gallery')
				: __('Duplicate gallery', 'modula-best-grid-gallery'),
		isEligible: (item) =>
			(item.type === 'gallery' || item.type === 'album') &&
			Boolean(item.editUrl) &&
			item.status !== 'trash',
	},
	export: {
		id: 'export',
		getLabel: (item) =>
			item.type === 'album'
				? __('Export album', 'modula-best-grid-gallery')
				: __('Export gallery', 'modula-best-grid-gallery'),
		isEligible: (item) => item.status !== 'trash',
		isStub: true,
	},
	trash: {
		id: 'trash',
		getLabel: () => __('Move to trash', 'modula-best-grid-gallery'),
		isEligible: (item) =>
			item.status !== 'trash' && item.canDelete === true,
		isDestructive: true,
	},
	restore: {
		id: 'restore',
		getLabel: () => __('Restore', 'modula-best-grid-gallery'),
		isEligible: (item) => item.status === 'trash' && item.canEdit === true,
	},
	'delete-permanently': {
		id: 'delete-permanently',
		getLabel: () => __('Delete permanently', 'modula-best-grid-gallery'),
		isEligible: (item) =>
			item.status === 'trash' && item.canDelete === true,
		isDestructive: true,
	},
};

/** @type {ListingRowActionId[][]} */
const LIVE_ROW_MENU_GROUPS = [
	['edit', 'try-new-editor', 'convert-new-editor', 'quick-edit', 'view'],
	['copy-shortcode', 'duplicate', 'export'],
	['trash'],
];

/** @type {ListingRowActionId[][]} */
const TRASH_ROW_MENU_GROUPS = [['restore', 'delete-permanently']];

/**
 * @param {ListingRowActionId[][]} groups
 * @param {Object} item
 * @return {ListingRowActionDef[][]}
 */
function filterMenuGroups(groups, item) {
	return groups
		.map((group) =>
			group
				.map((id) => LISTING_ROW_ACTION_DEFS[id])
				.filter((action) => action.isEligible(item))
		)
		.filter((group) => group.length > 0);
}

/**
 * Menu groups for a listing row (dividers between groups).
 *
 * @param {Object} item
 * @return {ListingRowActionDef[][]}
 */
export function getListingRowMenuGroups(item) {
	if (item?.status === 'trash') {
		return filterMenuGroups(TRASH_ROW_MENU_GROUPS, item);
	}
	return filterMenuGroups(LIVE_ROW_MENU_GROUPS, item);
}

/**
 * @param {ListingRowActionId} actionId
 * @param {Object} item
 * @return {boolean}
 */
export function isListingRowActionEligible(actionId, item) {
	const def = LISTING_ROW_ACTION_DEFS[actionId];
	return def ? def.isEligible(item) : false;
}

/**
 * @param {ListingRowActionId} actionId
 * @param {Object} item
 * @return {string}
 */
export function getListingRowActionLabel(actionId, item) {
	const def = LISTING_ROW_ACTION_DEFS[actionId];
	return def ? def.getLabel(item) : actionId;
}
