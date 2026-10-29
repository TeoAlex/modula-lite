/**
 * Enable sharing (social.enableSocial) is the stored master over the networks
 * (editor-qa ticket 13). Turning it off keeps the network choices.
 *
 * @package
 */

import { isWpTruthy } from './wpTruthy';

const SOCIAL_NETWORK_GROUPED_KEYS = [
	'enableTwitter',
	'enableFacebook',
	'enableWhatsapp',
	'enableLinkedin',
	'enablePinterest',
	'enableEmail',
];

/*
 * The networks classic Modula turned on for a new gallery before 2.3 (LinkedIn
 * came later, Google+ is gone). Classic now starts with none, which would make
 * Enable sharing a toggle that shows nothing.
 */
const DEFAULT_SOCIAL_NETWORK_KEYS = [
	'enableTwitter',
	'enableFacebook',
	'enableWhatsapp',
	'enablePinterest',
	'enableEmail',
];

/**
 * @param {Record<string, unknown>|undefined|null} social
 * @return {boolean} True when at least one network is on.
 */
function anySocialNetworkEnabled(social) {
	if (!social || typeof social !== 'object') {
		return false;
	}
	return SOCIAL_NETWORK_GROUPED_KEYS.some((key) => isWpTruthy(social[key]));
}

/**
 * Turning sharing on with no network chosen selects the default networks.
 *
 * @param {import('@tanstack/react-form').FormApi} form
 * @param {string}                                 groupedPath
 * @param {unknown}                                [value]     Current value just written for groupedPath.
 */
export function applySocialEnableSideEffects(form, groupedPath, value) {
	if (groupedPath !== 'social.enableSocial' || !isWpTruthy(value)) {
		return;
	}
	if (anySocialNetworkEnabled(form.getFieldValue('social'))) {
		return;
	}
	for (const key of DEFAULT_SOCIAL_NETWORK_KEYS) {
		form.setFieldValue(`social.${key}`, true);
	}
}
