import { __ } from '@wordpress/i18n';

export function patchVideoFields(field) {
	const path = field.groupedPath || '';
	if (path === 'video.playlistPosition') {
		const opt = field.control?.options || ['right', 'bottom'];
		const optionLabels = {
			right: __('Right', 'modula-best-grid-gallery'),
			bottom: __('Bottom', 'modula-best-grid-gallery'),
		};
		const merged = {};
		for (const k of opt) {
			merged[k] = optionLabels[k] ?? k;
		}
		return {
			...field,
			editorLabel: __('Playlist position', 'modula-best-grid-gallery'),
			control: {
				...field.control,
				kind: 'select',
				options: opt,
				optionLabels: merged,
			},
		};
	}
	return field;
}
