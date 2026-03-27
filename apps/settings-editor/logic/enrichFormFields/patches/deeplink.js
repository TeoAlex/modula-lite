import { __ } from '@wordpress/i18n';

export function patchDeeplinkFields(field) {
	const path = field.groupedPath || '';
	if (path === 'deeplink.modulaDeeplink') {
		return {
			...field,
			editorLabel: __('Deeplink', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'deeplink.customLinkName') {
		return {
			...field,
			editorLabel: __('Custom link name', 'modula-best-grid-gallery'),
		};
	}
	return field;
}
