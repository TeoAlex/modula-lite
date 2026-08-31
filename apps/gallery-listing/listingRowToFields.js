/**
 * Listing row → labels/badges for gallery listing columns.
 */

import { _n, sprintf } from '@wordpress/i18n';

/**
 * @typedef {Object} ListingRowItems
 * @property {number} images
 * @property {number} videos
 * @property {number} galleries
 * @property {number} total
 */

/**
 * @typedef {Object} ListingRow
 * @property {number} id
 * @property {'gallery'|'album'} type
 * @property {string} title
 * @property {string} status
 * @property {boolean} isBeta
 * @property {boolean} hasPassword
 * @property {boolean} hasProofing
 * @property {boolean} inAlbum
 * @property {string} thumbnailUrl
 * @property {string[]} [thumbnailUrls]
 * @property {string} layoutLabel
 * @property {ListingRowItems} items
 * @property {string} shortcode
 * @property {string} updatedAt
 * @property {string} createdAt
 * @property {{ name: string, initials: string }} author
 * @property {string} editUrl
 * @property {string} viewUrl
 * @property {boolean} [canEdit]
 * @property {boolean} [canDelete]
 * @property {string} [restoreStatus]
 */

/**
 * @typedef {'beta'|'proofing'|'password'|'inAlbum'} ListingBadgeId
 */

/**
 * @typedef {Object} ListingRowFields
 * @property {string} shortcode
 * @property {ListingBadgeId[]} badges
 * @property {string} itemsPrimary
 * @property {string} itemsSecondary
 * @property {string} status
 */

/**
 * @param {number} n
 * @param {string} one   msgid singular with %d
 * @param {string} many  msgid plural with %d
 * @return {string}
 */
function countLabel(n, one, many) {
	return sprintf(
		// translators: %d: count of gallery items (photos, videos, etc.).
		_n(one, many, n, 'modula-best-grid-gallery'),
		n
	);
}

/**
 * @param {ListingRowItems} items
 * @param {'gallery'|'album'} type
 * @return {{ primary: string, secondary: string }}
 */
function formatItems(items, type) {
	const images = Number(items?.images) || 0;
	const videos = Number(items?.videos) || 0;
	const galleries = Number(items?.galleries) || 0;
	const total = Number(items?.total) || images + videos + galleries;

	if (galleries > 0 && (type === 'album' || images + videos === 0)) {
		return {
			primary: countLabel(galleries, '%d gallery', '%d galleries'),
			secondary: '',
		};
	}

	if (images > 0 && videos === 0) {
		return {
			primary: countLabel(images, '%d photo', '%d photos'),
			secondary: '',
		};
	}

	if (videos > 0 && images === 0) {
		return {
			primary: countLabel(videos, '%d video', '%d videos'),
			secondary: '',
		};
	}

	if (images > 0 && videos > 0) {
		return {
			primary: countLabel(total, '%d item', '%d items'),
			secondary: `${countLabel(images, '%d photo', '%d photos')}, ${countLabel(
				videos,
				'%d video',
				'%d videos'
			)}`,
		};
	}

	return {
		primary: countLabel(total, '%d item', '%d items'),
		secondary: '',
	};
}

/**
 * Map a listing row to column presentation fields.
 *
 * @param {ListingRow} row
 * @return {ListingRowFields}
 */
export function listingRowToFields(row) {
	/** @type {ListingBadgeId[]} */
	const badges = [];
	if (row.isBeta) {
		badges.push('beta');
	}
	if (row.hasProofing) {
		badges.push('proofing');
	}
	if (row.hasPassword) {
		badges.push('password');
	}
	if (row.inAlbum) {
		badges.push('inAlbum');
	}

	const items = formatItems(row.items || {}, row.type || 'gallery');

	return {
		shortcode: typeof row.shortcode === 'string' ? row.shortcode : '',
		badges,
		itemsPrimary: items.primary,
		itemsSecondary: items.secondary,
		status: row.status || '',
	};
}
