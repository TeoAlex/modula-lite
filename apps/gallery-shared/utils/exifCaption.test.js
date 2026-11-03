/**
 * Seam: buildExifCaptionHtml(), the editor preview's mirror of Pro's
 * modula_build_exif_caption_html(). Both run the cases in
 * exifCaption.parity.json, so the editor and the visitor show the same line.
 */

import { buildExifCaptionHtml, EXIF_ROW_FIELDS } from './exifCaption';
import parity from './exifCaption.parity.json';

/** Row field → grouped `exif` setting. */
const FIELD_SETTINGS = {
	exif_camera: 'exifCamera',
	exif_lens: 'exifLens',
	exif_shutter_speed: 'exifShutterSpeed',
	exif_aperture: 'exifAperture',
	exif_focal_length: 'exifFocalLength',
	exif_iso: 'exifIso',
	exif_date: 'exifDate',
};

const CONFIG = { icon: '{icon}', months: parity.months };

/**
 * @param {{ fields?: string[], showExif?: boolean }} testCase
 * @return {Object} Grouped `exif` settings.
 */
function exifSettingsFor(testCase) {
	const fieldsOn = testCase.fields ?? EXIF_ROW_FIELDS;
	const settings = { enableExif: testCase.showExif ?? true };
	for (const field of EXIF_ROW_FIELDS) {
		settings[FIELD_SETTINGS[field]] = fieldsOn.includes(field);
	}
	return settings;
}

describe('buildExifCaptionHtml parity cases', () => {
	it.each(parity.cases.map((testCase) => [testCase.name, testCase]))(
		'%s',
		(_name, testCase) => {
			expect(
				buildExifCaptionHtml(
					testCase.row,
					exifSettingsFor(testCase),
					CONFIG
				)
			).toBe(testCase.expected);
		}
	);
});

describe('buildExifCaptionHtml without the EXIF extension', () => {
	const row = { exif_camera: 'Leica Q2' };
	const settings = { enableExif: true, exifCamera: true };

	it('shows nothing without the config from Pro', () => {
		expect(buildExifCaptionHtml(row, settings, undefined)).toBe('');
	});

	it('shows nothing without the month names', () => {
		expect(buildExifCaptionHtml(row, settings, { icon: '{icon}' })).toBe(
			''
		);
	});
});
