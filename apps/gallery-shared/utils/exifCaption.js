/**
 * EXIF lines for the settings-editor lightbox preview.
 *
 * The visitor gets this HTML from Pro on the server (`captionExtraHtml`,
 * `modula_build_exif_caption_html()`), built from the saved settings. The
 * editor preview builds it here from the current form values so it follows
 * "Show shooting data" and the field toggles before they are saved. Keep the
 * field order, the skipped values and the markup in step with the Pro helper.
 *
 * @package
 */

import { isLightboxToggleOn } from './lightboxSettingsToFancyboxOpts';

/**
 * Row field → grouped `exif` setting, in the order the visitor lists them.
 * `skip` holds the stored values that mean "no data" besides '' and 'N/A'.
 */
const EXIF_CAPTION_FIELDS = [
	{ field: 'exif_camera', setting: 'exifCamera', skip: [] },
	{ field: 'exif_lens', setting: 'exifLens', skip: [] },
	{ field: 'exif_focal_length', setting: 'exifFocalLength', skip: [] },
	{ field: 'exif_shutter_speed', setting: 'exifShutterSpeed', skip: ['sec'] },
	{ field: 'exif_aperture', setting: 'exifAperture', skip: [] },
	{ field: 'exif_iso', setting: 'exifIso', skip: [] },
	{ field: 'exif_date', setting: 'exifDate', skip: ['0'] },
];

/** Row fields the preview row keeps for {@link buildExifCaptionHtml}. */
export const EXIF_ROW_FIELDS = EXIF_CAPTION_FIELDS.map(({ field }) => field);

/**
 * @param {string} text
 * @return {string}
 */
function escapeHtml(text) {
	return text
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#039;');
}

/**
 * @param {unknown}  value Stored row value.
 * @param {string[]} skip  Field-specific "no data" values.
 * @return {string} The value to show, or '' when there is none.
 */
function exifDisplayValue(value, skip) {
	if (typeof value !== 'string' && typeof value !== 'number') {
		return '';
	}
	const text = String(value);
	if (text === '' || text === 'N/A' || skip.includes(text)) {
		return '';
	}
	return text;
}

/**
 * @param {Record<string, unknown>|null|undefined} row          Item row with `exif_*` fields.
 * @param {Object|null|undefined}                  exifSettings Grouped `exif` settings.
 * @param {Record<string, string>|null|undefined}  icons        Row field → icon SVG, from Pro (`exifIcons` in the editor config); missing while the EXIF extension is off.
 * @return {string} HTML fragment, empty when nothing is shown.
 */
export function buildExifCaptionHtml(row, exifSettings, icons) {
	if (!row || !icons || !isLightboxToggleOn(exifSettings?.enableExif)) {
		return '';
	}

	let html = '';
	for (const { field, setting, skip } of EXIF_CAPTION_FIELDS) {
		if (!isLightboxToggleOn(exifSettings[setting])) {
			continue;
		}
		const value = exifDisplayValue(row[field], skip);
		if (value === '') {
			continue;
		}
		const icon = typeof icons[field] === 'string' ? icons[field] : '';
		html += `<div class="modula-exif">${icon}<span>${escapeHtml(value)}</span></div>`;
	}
	return html;
}
