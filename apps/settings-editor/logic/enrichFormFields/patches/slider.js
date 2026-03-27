import { __ } from '@wordpress/i18n';
import { resolveAllowsCustomImageSize } from '../allowsCustomImageSize';

/**
 * Slider image size: WP intermediate sizes + Custom (Pro parity). Dimensions + crop only apply when Custom.
 *
 * @param {Object} field Raw form-schema field.
 * @return {Object} Patched field or the original when unchanged.
 */
export function patchSliderImageFields(field) {
	const groupedPath = field.groupedPath || '';
	if (groupedPath === 'slider.imageSize') {
		const allowsCustom = resolveAllowsCustomImageSize(field);
		const cfg =
			typeof window !== 'undefined'
				? allowsCustom
					? (window.modulaSettingsEditor?.sliderImageSizes ??
							window.modulaSettingsEditor?.gridImageSizes)
					: window.modulaSettingsEditor?.gridImageSizes
				: null;
		if (cfg && typeof cfg === 'object' && !Array.isArray(cfg)) {
			const options = Object.keys(cfg);
			return {
				...field,
				editorLabel: __(
					'Slider image size',
					'modula-best-grid-gallery'
				),
				control: {
					...field.control,
					kind: 'select',
					options,
					optionLabels: { ...cfg },
					allowsCustomImageSize: allowsCustom,
				},
				schema: {
					...field.schema,
					description: __(
						'Pick a registered WordPress size, or Custom dimensions to set width and height below.',
						'modula-best-grid-gallery'
					),
				},
			};
		}
	}
	if (groupedPath === 'slider.imageDimensions') {
		return {
			...field,
			editorLabel: __('Width and height', 'modula-best-grid-gallery'),
			schema: {
				...field.schema,
				description: __(
					'Used when Slider image size is Custom. “Crop to dimensions” controls hard crop vs preserving aspect ratio.',
					'modula-best-grid-gallery'
				),
			},
		};
	}
	if (groupedPath === 'slider.imageCrop') {
		return {
			...field,
			editorLabel: __('Crop to dimensions', 'modula-best-grid-gallery'),
			schema: {
				...field.schema,
				description: __(
					'When on, images are cropped to the exact width and height. When off, proportions are preserved within that box.',
					'modula-best-grid-gallery'
				),
			},
		};
	}
	if (groupedPath === 'slider.syncingNavSize') {
		const cfg =
			typeof window !== 'undefined'
				? window.modulaSettingsEditor?.sliderSyncingNavSizes
				: null;
		if (cfg && typeof cfg === 'object' && !Array.isArray(cfg)) {
			const options = Object.keys(cfg);
			return {
				...field,
				editorLabel: __(
					'Thumbnail image size',
					'modula-best-grid-gallery'
				),
				control: {
					kind: 'select',
					options,
					optionLabels: { ...cfg },
				},
				schema: {
					...field.schema,
					description: __(
						'Size of thumbnails in the strip. Choose Custom to set width and height below.',
						'modula-best-grid-gallery'
					),
				},
			};
		}
	}
	if (groupedPath === 'slider.syncingNavImageDimensions') {
		return {
			...field,
			editorLabel: __('Width and height', 'modula-best-grid-gallery'),
			schema: {
				...field.schema,
				description: __(
					'Used when Thumbnail image size is Custom. “Crop to dimensions” applies to the thumbnail strip.',
					'modula-best-grid-gallery'
				),
			},
		};
	}
	if (groupedPath === 'slider.syncingNavImageCrop') {
		return {
			...field,
			editorLabel: __(
				'Crop thumbnails to dimensions',
				'modula-best-grid-gallery'
			),
			schema: {
				...field.schema,
				description: __(
					'When on, thumbnails are cropped to the exact width and height above.',
					'modula-best-grid-gallery'
				),
			},
		};
	}
	return field;
}
