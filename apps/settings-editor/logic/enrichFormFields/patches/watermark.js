import { __ } from '@wordpress/i18n';

export function patchWatermarkFields(field) {
	const path = field.groupedPath || '';
	if (path === 'watermark.enableWatermark') {
		return {
			...field,
			editorLabel: __('Watermark', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'watermark.customSettingsWatermark') {
		return {
			...field,
			editorLabel: __('Use custom settings', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'watermark.watermarkImage') {
		return {
			...field,
			editorLabel: __('Watermark image', 'modula-best-grid-gallery'),
			schema: {
				...field.schema,
				description: __(
					'Media attachment ID for the watermark graphic.',
					'modula-best-grid-gallery'
				),
			},
		};
	}
	if (path === 'watermark.watermarkPosition') {
		const opts = [
			'top_left',
			'top_right',
			'bottom_right',
			'bottom_left',
			'center',
		];
		const optionLabels = {
			top_left: __('Top left', 'modula-best-grid-gallery'),
			top_right: __('Top right', 'modula-best-grid-gallery'),
			bottom_right: __('Bottom right', 'modula-best-grid-gallery'),
			bottom_left: __('Bottom left', 'modula-best-grid-gallery'),
			center: __('Center', 'modula-best-grid-gallery'),
		};
		return {
			...field,
			editorLabel: __('Position', 'modula-best-grid-gallery'),
			control: {
				...field.control,
				kind: 'select',
				options: opts,
				optionLabels,
			},
		};
	}
	if (path === 'watermark.watermarkMargin') {
		return {
			...field,
			editorLabel: __('Margin', 'modula-best-grid-gallery'),
			schema: {
				...field.schema,
				description: __(
					'Space from the edge of the image (0–50 px).',
					'modula-best-grid-gallery'
				),
			},
		};
	}
	if (path === 'watermark.watermarkImageDimensionWidth') {
		return {
			...field,
			editorLabel: __('Width', 'modula-best-grid-gallery'),
			schema: {
				...field.schema,
				description: __(
					'Max width in pixels (0 = automatic).',
					'modula-best-grid-gallery'
				),
			},
		};
	}
	if (path === 'watermark.watermarkImageDimensionHeight') {
		return {
			...field,
			editorLabel: __('Height', 'modula-best-grid-gallery'),
			schema: {
				...field.schema,
				description: __(
					'Max height in pixels (0 = automatic).',
					'modula-best-grid-gallery'
				),
			},
		};
	}
	if (path === 'watermark.watermarkEnableBackup') {
		return {
			...field,
			editorLabel: __('Backup images', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'watermark.watermarkApplyToExistingImages') {
		return {
			...field,
			editorLabel: __(
				'Watermark inserted images',
				'modula-best-grid-gallery'
			),
			control: {
				kind: 'actionButton',
				action: 'apply_watermark',
				buttonLabel: __(
					'Watermark images',
					'modula-best-grid-gallery'
				),
				saveFirstMessage: __(
					'You need to save your gallery before applying watermark.',
					'modula-best-grid-gallery'
				),
			},
		};
	}
	if (path === 'watermark.watermarkRemoveWatermark') {
		return {
			...field,
			editorLabel: __('Remove watermark', 'modula-best-grid-gallery'),
			control: {
				kind: 'actionButton',
				action: 'remove_watermark',
				buttonLabel: __(
					'Remove watermark',
					'modula-best-grid-gallery'
				),
				saveFirstMessage: __(
					'You need to save your gallery before removing watermark.',
					'modula-best-grid-gallery'
				),
			},
		};
	}
	return field;
}
