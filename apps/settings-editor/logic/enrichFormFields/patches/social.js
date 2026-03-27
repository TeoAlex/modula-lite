import { __ } from '@wordpress/i18n';

/** @type {Record<string, string>} */
const SOCIAL_PROVIDER_EDITOR_LABELS = {
	'social.enableFacebook': __('Facebook', 'modula-best-grid-gallery'),
	'social.enableTwitter': __('Twitter', 'modula-best-grid-gallery'),
	'social.enableLinkedin': __('LinkedIn', 'modula-best-grid-gallery'),
	'social.enablePinterest': __('Pinterest', 'modula-best-grid-gallery'),
	'social.enableWhatsapp': __('WhatsApp', 'modula-best-grid-gallery'),
	'social.enableEmail': __('Email', 'modula-best-grid-gallery'),
};

/** @type {Record<string, string>} */
const SOCIAL_ICON_EDITOR_LABELS = {
	'social.socialIconColor': __('Icon color', 'modula-best-grid-gallery'),
	'social.socialIconSize': __('Icon size', 'modula-best-grid-gallery'),
	'social.socialIconPadding': __('Icon padding', 'modula-best-grid-gallery'),
};

export function patchSocialFields(field) {
	const { groupedPath } = field;
	if (groupedPath === 'social.enableSocial') {
		return {
			...field,
			editorLabel: __(
				'Show social bar',
				'modula-best-grid-gallery'
			),
		};
	}
	const providerLabel = SOCIAL_PROVIDER_EDITOR_LABELS[groupedPath];
	if (providerLabel) {
		return {
			...field,
			editorLabel: providerLabel,
		};
	}
	const iconLabel = SOCIAL_ICON_EDITOR_LABELS[groupedPath];
	if (iconLabel) {
		return {
			...field,
			editorLabel: iconLabel,
		};
	}
	return field;
}
