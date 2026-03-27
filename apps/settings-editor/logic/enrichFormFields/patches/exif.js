import { __ } from '@wordpress/i18n';

export function patchExifFields(field) {
	const path = field.groupedPath || '';
	if (path === 'exif.enableExif') {
		return {
			...field,
			editorLabel: __('Display EXIF data', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'exif.exifAperture') {
		return {
			...field,
			editorLabel: __('Aperture', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'exif.exifCamera') {
		return {
			...field,
			editorLabel: __('Camera', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'exif.exifDate') {
		return {
			...field,
			editorLabel: __('Date & time', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'exif.exifFocalLength') {
		return {
			...field,
			editorLabel: __('Focal length', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'exif.exifIso') {
		return {
			...field,
			editorLabel: __('ISO', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'exif.exifLens') {
		return {
			...field,
			editorLabel: __('Lens', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'exif.exifShutterSpeed') {
		return {
			...field,
			editorLabel: __('Shutter speed', 'modula-best-grid-gallery'),
		};
	}
	return field;
}
