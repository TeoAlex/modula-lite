/**
 * Embed popover rows for a gallery: Shortcode and PHP for the primary
 * `[modula id]` code, then the extra rows PHP provides through
 * `modula_admin_aditional_shortcodes_dropdown` (Pro: Modula Link, download
 * button, permalink).
 */
import { __, sprintf } from '@wordpress/i18n';

// Editor copy for known extra rows; other rows keep the label PHP sends.
const EXTRA_ROW_COPY = {
	modula_link: {
		label: __(
			'Modula Link (opens the gallery in a lightbox)',
			'modula-best-grid-gallery'
		),
		copyLabel: __('Copy Modula Link', 'modula-best-grid-gallery'),
	},
	standalone_permalink: {
		copyLabel: __('Copy URL', 'modula-best-grid-gallery'),
	},
};

/**
 * @typedef {Object} GalleryEmbedRow
 * @property {string} id        Stable key (shortcode, php, or the PHP row id).
 * @property {string} label     Visible row label.
 * @property {string} code      Text the Copy button writes.
 * @property {string} copyLabel Accessible name of the Copy button.
 */

/**
 * @param {{ id: string, label: string, code: string }} row Extra PHP row.
 * @return {GalleryEmbedRow} Embed row with the editor's copy.
 */
function toEmbedRow(row) {
	const copy = EXTRA_ROW_COPY[row.id] || {};
	const label = copy.label || row.label;

	return {
		id: row.id,
		label,
		code: row.code,
		copyLabel:
			copy.copyLabel ||
			sprintf(
				/* translators: %s: embed row label (e.g. Download button) */
				__('Copy %s', 'modula-best-grid-gallery'),
				label
			),
	};
}

/**
 * @param {unknown} row
 * @return {boolean} Whether a PHP row has the id and code an embed row needs.
 */
function isShortcodeRow(row) {
	return (
		typeof row?.id === 'string' &&
		row.id !== '' &&
		typeof row.code === 'string' &&
		row.code !== ''
	);
}

/**
 * @param {number}  galleryId
 * @param {unknown} phpRows   `galleryShortcodes.rows` from the editor config; the first is the primary shortcode.
 * @return {GalleryEmbedRow[]} Rows in display order; empty without a gallery.
 */
export function buildGalleryEmbedRows(galleryId, phpRows) {
	const id = Number(galleryId);
	if (!id) {
		return [];
	}

	const rows = (Array.isArray(phpRows) ? phpRows : []).filter(isShortcodeRow);
	// PHP sends the primary `[modula id]` row first.
	const shortcode = rows[0]?.code || `[modula id="${id}"]`;
	// The shortcode sits in a single-quoted PHP string.
	const phpShortcode = shortcode.replace(/[\\']/g, '\\$&');

	return [
		{
			id: 'shortcode',
			label: __('Shortcode', 'modula-best-grid-gallery'),
			code: shortcode,
			copyLabel: __('Copy gallery shortcode', 'modula-best-grid-gallery'),
		},
		{
			id: 'php',
			label: __('PHP (theme templates)', 'modula-best-grid-gallery'),
			code: `<?php echo do_shortcode( '${phpShortcode}' ); ?>`,
			copyLabel: __('Copy PHP code', 'modula-best-grid-gallery'),
		},
		...rows.slice(1).map(toEmbedRow),
	];
}
