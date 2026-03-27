import { __, sprintf } from '@wordpress/i18n';
import { getGalleryTypeOptionLabels } from '../../../constants/galleryTypeLabels';

export function patchGalleryAndLayoutFields(field) {
	const { groupedPath } = field;
	if (groupedPath === 'general.type') {
		const opt = field.control?.options || [];
		const optionLabels = { ...getGalleryTypeOptionLabels() };
		const merged = {};
		for (const k of opt) {
			merged[k] = optionLabels[k] ?? k;
		}
		return {
			...field,
			control: { ...field.control, optionLabels: merged },
		};
	}
	if (groupedPath === 'layout.gridType') {
		const opt = field.control?.options || [];
		const optionLabels = {};
		for (const k of opt) {
			const n = parseInt(k, 10);
			optionLabels[k] = Number.isFinite(n)
				? sprintf(
						/* translators: %d: number of columns */
						__('%d columns', 'modula-best-grid-gallery'),
						n
					)
				: k;
		}
		return {
			...field,
			editorLabel: __('Columns', 'modula-best-grid-gallery'),
			control: { ...field.control, optionLabels },
		};
	}
	if (groupedPath === 'layout.gridImageSize') {
		const cfg =
			typeof window !== 'undefined'
				? window.modulaSettingsEditor?.gridImageSizes
				: null;
		if (cfg && typeof cfg === 'object' && !Array.isArray(cfg)) {
			const options = Object.keys(cfg);
			return {
				...field,
				control: {
					kind: 'select',
					options,
					optionLabels: { ...cfg },
				},
			};
		}
	}
	if (groupedPath === 'layout.gutter') {
		return {
			...field,
			editorLabel: __('Desktop', 'modula-best-grid-gallery'),
		};
	}
	if (groupedPath === 'layout.tabletGutter') {
		return {
			...field,
			editorLabel: __('Tablet', 'modula-best-grid-gallery'),
		};
	}
	if (groupedPath === 'layout.mobileGutter') {
		return {
			...field,
			editorLabel: __('Mobile', 'modula-best-grid-gallery'),
		};
	}
	return field;
}
