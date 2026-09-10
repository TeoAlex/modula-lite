/**
 * Listing row hover actions — Edit / Quick Edit / Bulk Editor / Trash under the title.
 *
 * Hover is a shortcut; the ⋮ menu stays complete.
 */

import { __ } from '@wordpress/i18n';
import { isListingBulkEditorEligible } from './listingBulkEditor';
import { isListingQuickEditEligible } from './listingQuickEdit';
import { isListingRowActionEligible } from './listingRowActions';

/** @typedef {'edit'|'quick-edit'|'bulk-editor'|'trash'} ListingRowHoverActionId */

/**
 * @typedef {Object} ListingRowHoverAction
 * @property {ListingRowHoverActionId} id              Action id.
 * @property {string}                  label           Visible hover link label.
 * @property {boolean}                 [isDestructive] Whether the action is destructive.
 */

/**
 * @typedef {Object} ListingRowHoverActionDef
 * @property {ListingRowHoverActionId}   id              Action id.
 * @property {string}                    label           Visible hover link label.
 * @property {boolean}                   [isDestructive] Whether the action is destructive.
 * @property {(item: Object, options?: { canUseBulkEditor?: boolean }) => boolean} isEligible Whether the action applies to the row.
 */

/** @type {ListingRowHoverActionDef[]} */
const LIVE_ROW_HOVER_ACTIONS = [
	{
		id: 'edit',
		label: __('Edit', 'modula-best-grid-gallery'),
		isEligible: (item) => isListingRowActionEligible('edit', item),
	},
	{
		id: 'quick-edit',
		label: __('Quick Edit', 'modula-best-grid-gallery'),
		isEligible: (item) => isListingQuickEditEligible(item),
	},
	{
		id: 'bulk-editor',
		label: __('Bulk Editor', 'modula-best-grid-gallery'),
		isEligible: (item, options) =>
			isListingBulkEditorEligible(item, options),
	},
	{
		id: 'trash',
		label: __('Trash', 'modula-best-grid-gallery'),
		isDestructive: true,
		isEligible: (item) => isListingRowActionEligible('trash', item),
	},
];

/**
 * Ordered hover actions for a live gallery or album row.
 *
 * Trash rows and non-gallery/album rows get none.
 * Bulk Editor (listing) only when entitled (galleries only; never albums).
 *
 * @param {Object|null|undefined}                                    item Listing row.
 * @param {{ canUseBulkEditor?: boolean }}                  [options]
 * @return {ListingRowHoverAction[]} Eligible hover actions in display order.
 */
export function getListingRowHoverActions(item, options = {}) {
	if (!item || (item.type !== 'gallery' && item.type !== 'album')) {
		return [];
	}
	if (item.status === 'trash') {
		return [];
	}

	return LIVE_ROW_HOVER_ACTIONS.filter((action) =>
		action.isEligible(item, options)
	).map(({ id, label, isDestructive }) =>
		isDestructive ? { id, label, isDestructive } : { id, label }
	);
}
