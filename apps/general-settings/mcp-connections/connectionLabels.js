import { dateI18n, getSettings } from '@wordpress/date';
import { __ } from '@wordpress/i18n';

/**
 * Connection kinds, as the connections list and the activity show them. `administrator`
 * marks a site-wide activity row, labelled with the administrator who acted.
 */
export const KIND_LABELS = {
	oauth: () => __('Signed in', 'modula-best-grid-gallery'),
	password: () => __('Password', 'modula-best-grid-gallery'),
	administrator: () => __('Administrator', 'modula-best-grid-gallery'),
};

/** @param {string} kind Connection kind; an unknown one shows as itself. */
export function kindLabel(kind) {
	return KIND_LABELS[kind]?.() ?? kind;
}

/** @param {number} timestamp Unix time, in the site's date and time format. */
export function formatTime(timestamp) {
	return dateI18n(getSettings().formats.datetime, new Date(timestamp * 1000));
}
