import { __ } from '@wordpress/i18n';
import { copyText } from './copyText';

/**
 * DataViews row actions for the gallery listing.
 *
 * @param {Object} options
 * @param {(item: Object) => Promise<{ id: number, editUrl?: string }>} options.duplicateListingRow
 * @param {(items: Object[]) => Promise<unknown>} options.trashListingRows
 * @param {(items: Object[]) => Promise<unknown>} options.restoreListingRows
 * @param {(items: Object[]) => Promise<unknown>} options.deleteListingRows
 * @return {Object[]}
 */
export function getListingActions({
	duplicateListingRow,
	trashListingRows,
	restoreListingRows,
	deleteListingRows,
} = {}) {
	return [
		{
			id: 'edit',
			label: __('Edit', 'modula-best-grid-gallery'),
			isPrimary: true,
			isEligible: (item) =>
				Boolean(item.editUrl) && item.status !== 'trash',
			callback: (items) => {
				const item = items[0];
				if (item?.editUrl) {
					window.location.href = item.editUrl;
				}
			},
		},
		{
			id: 'view',
			label: __('View on site', 'modula-best-grid-gallery'),
			isEligible: (item) =>
				Boolean(item.viewUrl) && item.status === 'publish',
			callback: (items) => {
				const item = items[0];
				if (item?.viewUrl) {
					window.open(item.viewUrl, '_blank', 'noopener,noreferrer');
				}
			},
		},
		{
			id: 'copy-shortcode',
			label: __('Copy shortcode', 'modula-best-grid-gallery'),
			isEligible: (item) => Boolean(item.shortcode),
			callback: async (items) => {
				const shortcode = items[0]?.shortcode;
				if (!shortcode) {
					return;
				}
				try {
					await copyText(shortcode);
				} catch (e) {
					// Ignore copy failures.
				}
			},
		},
		{
			id: 'duplicate',
			label: __('Duplicate', 'modula-best-grid-gallery'),
			isEligible: (item) =>
				(item.type === 'gallery' || item.type === 'album') &&
				Boolean(item.editUrl) &&
				item.status !== 'trash',
			callback: async (items) => {
				const item = items[0];
				if (!item || typeof duplicateListingRow !== 'function') {
					return;
				}
				try {
					const result = await duplicateListingRow(item);
					if (result?.editUrl) {
						window.location.href = result.editUrl;
					}
				} catch (e) {
					// Leave the user on the listing; toast comes later.
				}
			},
		},
		{
			id: 'trash',
			label: __('Move to trash', 'modula-best-grid-gallery'),
			supportsBulk: true,
			isEligible: (item) =>
				item.status !== 'trash' && item.canDelete === true,
			callback: async (items) => {
				if (typeof trashListingRows !== 'function' || !items?.length) {
					return;
				}
				try {
					await trashListingRows(items);
				} catch (e) {
					// Leave the user on the listing; toast comes later.
				}
			},
		},
		{
			id: 'restore',
			label: __('Restore', 'modula-best-grid-gallery'),
			supportsBulk: true,
			isEligible: (item) =>
				item.status === 'trash' && item.canEdit === true,
			callback: async (items) => {
				if (
					typeof restoreListingRows !== 'function' ||
					!items?.length
				) {
					return;
				}
				try {
					await restoreListingRows(items);
				} catch (e) {
					// Leave the user on the listing; toast comes later.
				}
			},
		},
		{
			id: 'delete-permanently',
			label: __('Delete permanently', 'modula-best-grid-gallery'),
			supportsBulk: true,
			isEligible: (item) =>
				item.status === 'trash' && item.canDelete === true,
			callback: async (items) => {
				if (
					typeof deleteListingRows !== 'function' ||
					!items?.length
				) {
					return;
				}
				try {
					await deleteListingRows(items);
				} catch (e) {
					// Leave the user on the listing; toast comes later.
				}
			},
		},
	];
}
