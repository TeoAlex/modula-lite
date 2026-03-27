import { __ } from '@wordpress/i18n';

export function patchImageGuardianFields(field) {
	const path = field.groupedPath || '';
	if (path === 'passwordProtect.enablePassword') {
		return {
			...field,
			editorLabel: __('Password', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'passwordProtect.password') {
		return {
			...field,
			editorLabel: __('Set password', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'passwordProtect.passwordProtectText') {
		return {
			...field,
			editorLabel: __('Protect text', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'passwordProtect.passwordProtectUsername') {
		return {
			...field,
			editorLabel: __('Username', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'protection.protection') {
		return {
			...field,
			editorLabel: __(
				'Enable right click protection',
				'modula-best-grid-gallery'
			),
		};
	}
	if (path === 'protection.blurProtection') {
		return {
			...field,
			editorLabel: __(
				'Blur images on focus loss',
				'modula-best-grid-gallery'
			),
		};
	}
	if (path === 'protection.urlProtection') {
		return {
			...field,
			editorLabel: __('Protect image URLs', 'modula-best-grid-gallery'),
		};
	}
	return field;
}
