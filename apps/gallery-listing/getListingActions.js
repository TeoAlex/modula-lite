import { __ } from '@wordpress/i18n';
import { copyText } from './copyText';

/**
 * DataViews row actions for the gallery listing (ticket 03).
 *
 * @param {Object} options
 * @param {(item: Object) => Promise<{ id: number, editUrl?: string }>} options.duplicateListingRow
 * @return {Object[]}
 */
export function getListingActions({ duplicateListingRow }) {
	return [
		{
			id: 'edit',
			label: __('Edit', 'modula-best-grid-gallery'),
			isPrimary: true,
			isEligible: (item) => Boolean(item.editUrl) && item.status !== 'trash',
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
				item.type === 'gallery' &&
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
	];
}
