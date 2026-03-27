import { __ } from '@wordpress/i18n';

export function patchLightboxTabFields(field) {
	const { groupedPath } = field;
	if (groupedPath === 'lightbox.openOn') {
		const opt = field.control?.options || [];
		const optionLabels = {
			both: __('Both desktop and mobile', 'modula-best-grid-gallery'),
			desktop: __('Desktop', 'modula-best-grid-gallery'),
			mobile: __('Mobile', 'modula-best-grid-gallery'),
		};
		const merged = {};
		for (const k of opt) {
			merged[k] = optionLabels[k] ?? k;
		}
		return {
			...field,
			editorLabel: __('Open lightbox on', 'modula-best-grid-gallery'),
			control: { ...field.control, optionLabels: merged },
		};
	}
	if (groupedPath === 'lightbox.doubleClick') {
		return {
			...field,
			editorLabel: __(
				'Double-click / double-tap to open',
				'modula-best-grid-gallery'
			),
			schema: {
				...field.schema,
				description: __(
					'On desktop, use a double-click to open the lightbox; on phones and tablets, use a double-tap. Helps prevent accidental opens.',
					'modula-best-grid-gallery'
				),
			},
		};
	}
	if (groupedPath === 'lightbox.captionPosition') {
		const opt = field.control?.options || [];
		const optionLabels = {
			left: __('Left', 'modula-best-grid-gallery'),
			right: __('Right', 'modula-best-grid-gallery'),
			center: __('Center', 'modula-best-grid-gallery'),
		};
		const merged = {};
		for (const k of opt) {
			merged[k] = optionLabels[k] ?? k;
		}
		return {
			...field,
			editorLabel: __(
				'Title and caption position',
				'modula-best-grid-gallery'
			),
			schema: {
				...field.schema,
				description: __(
					'Applies when the lightbox shows the title, the caption, or both.',
					'modula-best-grid-gallery'
				),
			},
			control: { ...field.control, optionLabels: merged },
		};
	}
	if (groupedPath === 'lightbox.touch') {
		return {
			...field,
			editorLabel: __('Touch navigation', 'modula-best-grid-gallery'),
			schema: {
				...field.schema,
				description: __(
					'Swipe and pinch-zoom on the lightbox image (Fancybox Panzoom). Turn off if you need to scroll the page behind the overlay.',
					'modula-best-grid-gallery'
				),
			},
		};
	}
	if (groupedPath === 'lightbox.showThumbnails') {
		return {
			...field,
			editorLabel: __('Show thumbnails', 'modula-best-grid-gallery'),
			schema: {
				...field.schema,
				description: __(
					'Show the thumbnail strip when the lightbox opens (legacy key: thumbsAutoStart).',
					'modula-best-grid-gallery'
				),
			},
		};
	}
	if (groupedPath === 'lightbox.thumbsPosition') {
		const opt = field.control?.options || [];
		const optionLabels = {
			left: __('Left', 'modula-best-grid-gallery'),
			bottom: __('Bottom', 'modula-best-grid-gallery'),
			right: __('Right', 'modula-best-grid-gallery'),
		};
		const merged = {};
		for (const k of opt) {
			merged[k] = optionLabels[k] ?? k;
		}
		return {
			...field,
			editorLabel: __('Thumbnails position', 'modula-best-grid-gallery'),
			control: { ...field.control, optionLabels: merged },
		};
	}
	if (groupedPath === 'lightbox.downloadAllButton') {
		return {
			...field,
			editorLabel: __('Download all button', 'modula-best-grid-gallery'),
		};
	}
	if (groupedPath === 'lightbox.animationEffect') {
		const opt = field.control?.options || [];
		const optionLabels = {
			false: __('None', 'modula-best-grid-gallery'),
			fade: __('Fade', 'modula-best-grid-gallery'),
			zoom: __('Zoom', 'modula-best-grid-gallery'),
			'zoom-in-out': __('Zoom-in-out', 'modula-best-grid-gallery'),
		};
		const merged = {};
		for (const k of opt) {
			merged[k] = optionLabels[k] ?? k;
		}
		return {
			...field,
			editorLabel: __(
				'Select open/close animation',
				'modula-best-grid-gallery'
			),
			control: { ...field.control, optionLabels: merged },
		};
	}
	if (groupedPath === 'lightbox.transitionEffect') {
		const opt = field.control?.options || [];
		const optionLabels = {
			fade: __('Fade', 'modula-best-grid-gallery'),
			crossfade: __('Crossfade', 'modula-best-grid-gallery'),
			slide: __('Slide', 'modula-best-grid-gallery'),
			classic: __('Classic', 'modula-best-grid-gallery'),
		};
		const merged = {};
		for (const k of opt) {
			merged[k] = optionLabels[k] ?? k;
		}
		return {
			...field,
			editorLabel: __('Transition effect', 'modula-best-grid-gallery'),
			control: { ...field.control, optionLabels: merged },
		};
	}
	if (groupedPath !== 'lightbox.lightbox') {
		return field;
	}
	const order = ['no-link', 'direct', 'external-url', 'fancybox'];
	const optionLabels = {
		'no-link': __('No link', 'modula-best-grid-gallery'),
		direct: __('Direct link to image', 'modula-best-grid-gallery'),
		'external-url': __('External URL', 'modula-best-grid-gallery'),
		fancybox: __('Open images in a lightbox', 'modula-best-grid-gallery'),
	};
	const existing = Array.isArray(field.control?.options)
		? field.control.options
		: [];
	const nextOpts = [
		...order.filter((k) => existing.includes(k)),
		...existing.filter((k) => !order.includes(k)),
	];
	return {
		...field,
		editorLabel: __('Image click behavior', 'modula-best-grid-gallery'),
		schema: {
			...field.schema,
			description: __(
				'Lightbox options below apply only when Open images in a lightbox is selected.',
				'modula-best-grid-gallery'
			),
		},
		control: {
			...field.control,
			options: nextOpts,
			optionLabels,
		},
	};
}
