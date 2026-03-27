import { __ } from '@wordpress/i18n';
import { resolveAllowsCustomImageSize } from '../allowsCustomImageSize';

export function patchDownloadFields(field) {
	const path = field.groupedPath || '';
	if (path === 'download.enableDownload') {
		return {
			...field,
			editorLabel: __('Download', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'download.downloadImageSizes') {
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
				editorLabel: __('Image size', 'modula-best-grid-gallery'),
				control: {
					...field.control,
					kind: 'select',
					options,
					optionLabels: { ...cfg },
					allowsCustomImageSize: allowsCustom,
				},
			};
		}
	}
	if (path === 'download.downloadGalleryButton') {
		return {
			...field,
			editorLabel: __('Download button', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'download.downloadAllGalleryButton') {
		return {
			...field,
			editorLabel: __('Download all', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'download.downloadAllColor') {
		return {
			...field,
			editorLabel: __('Text color', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'download.downloadAllBackgroundColor') {
		return {
			...field,
			editorLabel: __('Background color', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'download.downloadAllHposition') {
		const opts = ['left', 'right', 'center'];
		const optionLabels = {
			left: __('Left', 'modula-best-grid-gallery'),
			right: __('Right', 'modula-best-grid-gallery'),
			center: __('Center', 'modula-best-grid-gallery'),
		};
		return {
			...field,
			editorLabel: __('Horizontal position', 'modula-best-grid-gallery'),
			control: {
				...field.control,
				kind: 'select',
				options: opts,
				optionLabels,
			},
		};
	}
	if (path === 'download.downloadAllPosition') {
		const opts = [
			'above_gallery',
			'below_gallery',
			'above_below_gallery',
		];
		const optionLabels = {
			above_gallery: __('Above gallery', 'modula-best-grid-gallery'),
			below_gallery: __('Below gallery', 'modula-best-grid-gallery'),
			above_below_gallery: __(
				'Above & below gallery',
				'modula-best-grid-gallery'
			),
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
	if (path === 'download.downloadAllLabel') {
		return {
			...field,
			editorLabel: __('Button label', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'download.downloadAllGalleryButtonIcon') {
		return {
			...field,
			editorLabel: __('Show icon next to label', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'download.downloadAllGalleryIconColor') {
		return {
			...field,
			editorLabel: __('Icon color', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'download.customZipName') {
		return {
			...field,
			editorLabel: __('Custom zip name', 'modula-best-grid-gallery'),
		};
	}
	return field;
}
