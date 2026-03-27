import { __ } from '@wordpress/i18n';

export function patchAppearanceCaptionsFields(field) {
	const { groupedPath } = field;
	if (groupedPath === 'captions.galleryTitleType') {
		const opt = field.control?.options || [];
		const headingTypeLabels = {
			p: __('Paragraph', 'modula-best-grid-gallery'),
			h1: __('Heading 1', 'modula-best-grid-gallery'),
			h2: __('Heading 2', 'modula-best-grid-gallery'),
			h3: __('Heading 3', 'modula-best-grid-gallery'),
			h4: __('Heading 4', 'modula-best-grid-gallery'),
			h5: __('Heading 5', 'modula-best-grid-gallery'),
			h6: __('Heading 6', 'modula-best-grid-gallery'),
		};
		const optionLabels = {};
		for (const k of opt) {
			optionLabels[k] = headingTypeLabels[k] ?? k;
		}
		return {
			...field,
			editorLabel: __('Gallery title markup', 'modula-best-grid-gallery'),
			control: { ...field.control, optionLabels },
		};
	}
	if (groupedPath === 'captions.titleFontSize') {
		return {
			...field,
			editorLabel: __('Font size (px)', 'modula-best-grid-gallery'),
		};
	}
	if (groupedPath === 'captions.titleFontWeight') {
		const opt = field.control?.options || [];
		const optionLabels = {
			default: __('Default', 'modula-best-grid-gallery'),
			300: __('Light (300)', 'modula-best-grid-gallery'),
			400: __('Regular (400)', 'modula-best-grid-gallery'),
			700: __('Bold (700)', 'modula-best-grid-gallery'),
		};
		const merged = {};
		for (const k of opt) {
			merged[k] = optionLabels[k] ?? k;
		}
		return {
			...field,
			editorLabel: __('Font weight', 'modula-best-grid-gallery'),
			control: { ...field.control, optionLabels: merged },
		};
	}
	if (groupedPath === 'captions.captionFontSize') {
		return {
			...field,
			editorLabel: __('Font size (px)', 'modula-best-grid-gallery'),
		};
	}
	if (groupedPath === 'captions.captionFontWeight') {
		const opt = field.control?.options || [];
		const optionLabels = {
			normal: __('Default', 'modula-best-grid-gallery'),
			300: __('Light (300)', 'modula-best-grid-gallery'),
			400: __('Regular (400)', 'modula-best-grid-gallery'),
			700: __('Bold (700)', 'modula-best-grid-gallery'),
		};
		const merged = {};
		for (const k of opt) {
			merged[k] = optionLabels[k] ?? k;
		}
		return {
			...field,
			editorLabel: __('Font weight', 'modula-best-grid-gallery'),
			control: { ...field.control, optionLabels: merged },
		};
	}
	if (groupedPath === 'captions.mobileCaptionCopy') {
		const desc = __(
			'When the lightbox shows the image caption, visitors on phones and tablets can copy it with a double-tap.',
			'modula-best-grid-gallery'
		);
		return {
			...field,
			editorLabel: __(
				'Copy caption on double-tap (mobile)',
				'modula-best-grid-gallery'
			),
			schema: {
				...field.schema,
				description: desc,
			},
		};
	}
	if (groupedPath === 'captions.showGalleryTitle') {
		return {
			...field,
			editorLabel: __('Show gallery title', 'modula-best-grid-gallery'),
		};
	}
	if (groupedPath === 'captions.hideTitle') {
		return {
			...field,
			editorLabel: __('Hide image title', 'modula-best-grid-gallery'),
		};
	}
	if (groupedPath === 'captions.hideDescription') {
		return {
			...field,
			editorLabel: __('Hide image caption', 'modula-best-grid-gallery'),
		};
	}
	return field;
}
