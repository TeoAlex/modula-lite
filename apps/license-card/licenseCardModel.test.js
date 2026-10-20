import {
	actionFailedMessage,
	activatedMessage,
	cardView,
	isLicense,
	maskedKey,
	sitesMeterWidth,
	sitesText,
	statusBadge,
	summaryActions,
	termText,
} from './licenseCardModel';

/**
 * A license as the license route returns it.
 *
 * @param {Object} fields Fields over an active Agency license.
 * @return {Object} License.
 */
function license(fields = {}) {
	return {
		state: 'active',
		product: 'Agency license',
		lifetime: false,
		expires: 1893456000,
		renewal_grace_ends: null,
		key_last_four: '7F3A',
		sites: { used: 1, limit: 99 },
		...fields,
	};
}

const none = license({
	state: 'none',
	product: '',
	expires: null,
	key_last_four: '',
	sites: { used: 0, limit: null },
});

const formatDate = (timestamp) => `date:${timestamp}`;

describe('isLicense', () => {
	it('accepts the route’s answer', () => {
		expect(isLicense(license())).toBe(true);
		expect(isLicense(none)).toBe(true);
		expect(isLicense(license({ state: 'renewal_grace' }))).toBe(true);
	});

	it('rejects anything else', () => {
		expect(isLicense(null)).toBe(false);
		expect(isLicense(false)).toBe(false);
		expect(isLicense(license({ state: 'mystery' }))).toBe(false);
		expect(isLicense(license({ product: null }))).toBe(false);
		expect(isLicense(license({ expires: '1893456000' }))).toBe(false);
		expect(isLicense(license({ sites: { used: 1 } }))).toBe(false);
		expect(isLicense(license({ sites: null }))).toBe(false);
		expect(isLicense(license({ key_last_four: 7 }))).toBe(false);
	});
});

describe('cardView', () => {
	it('shows the key form without a license', () => {
		expect(cardView(none, false)).toBe('enter');
		expect(cardView(none, true)).toBe('enter');
	});

	it('shows the license, or the key form while changing the key', () => {
		expect(cardView(license(), false)).toBe('summary');
		expect(cardView(license(), true)).toBe('change');
	});

	it('shows an expired license as a license', () => {
		expect(cardView(license({ state: 'expired' }), false)).toBe('summary');
		expect(cardView(license({ state: 'renewal_grace' }), false)).toBe(
			'summary'
		);
	});
});

describe('statusBadge', () => {
	it('names each state', () => {
		expect(statusBadge('active')).toEqual({
			label: 'Active',
			tone: 'active',
		});
		expect(statusBadge('none')).toEqual({
			label: 'Not active',
			tone: 'inactive',
		});
		expect(statusBadge('expired').label).toBe('Expired');
		expect(statusBadge('renewal_grace').label).toBe('Expired');
	});

	it('warns in renewal grace and alarms once the extensions are locked', () => {
		expect(statusBadge('renewal_grace').tone).toBe('warning');
		expect(statusBadge('expired').tone).toBe('danger');
	});

	it('rejects an unknown state', () => {
		expect(() => statusBadge('mystery')).toThrow();
	});
});

describe('termText', () => {
	it('says Lifetime for a lifetime license', () => {
		expect(
			termText(license({ lifetime: true, expires: null }), formatDate)
		).toBe('Lifetime');
	});

	it('gives the renewal date of an active license', () => {
		expect(termText(license(), formatDate)).toBe('Renews date:1893456000');
	});

	it('gives the expiry date of an expired license', () => {
		expect(termText(license({ state: 'expired' }), formatDate)).toBe(
			'Expired date:1893456000'
		);
	});

	it('says until when the extensions stay on in renewal grace', () => {
		expect(
			termText(
				license({
					state: 'renewal_grace',
					renewal_grace_ends: 1894665600,
				}),
				formatDate
			)
		).toBe('Extensions stay on until date:1894665600');
	});

	it('gives the expiry date in renewal grace without an end date', () => {
		expect(termText(license({ state: 'renewal_grace' }), formatDate)).toBe(
			'Expired date:1893456000'
		);
	});

	it('says nothing without a date', () => {
		expect(termText(license({ expires: null }), formatDate)).toBe('');
	});
});

describe('summaryActions', () => {
	it('changes or deactivates an active license', () => {
		expect(summaryActions('active')).toEqual(['change', 'deactivate']);
	});

	it('offers Renew first in renewal grace, with the key actions', () => {
		expect(summaryActions('renewal_grace')).toEqual([
			'renew',
			'change',
			'deactivate',
		]);
	});

	it('offers Renew and Change key once the license has expired', () => {
		expect(summaryActions('expired')).toEqual(['renew', 'change']);
	});

	it('rejects a state without a license summary', () => {
		expect(() => summaryActions('none')).toThrow();
		expect(() => summaryActions('mystery')).toThrow();
	});
});

describe('sites', () => {
	it('counts the sites used of the limit', () => {
		expect(sitesText({ used: 1, limit: 99 })).toBe('1 of 99 used');
		expect(sitesMeterWidth({ used: 1, limit: 99 })).toBe('1%');
		expect(sitesMeterWidth({ used: 3, limit: 5 })).toBe('60%');
	});

	it('fills the meter at most', () => {
		expect(sitesMeterWidth({ used: 7, limit: 5 })).toBe('100%');
	});

	it('has no limit and no meter for unlimited sites', () => {
		expect(sitesText({ used: 4, limit: null })).toBe('Unlimited sites');
		expect(sitesMeterWidth({ used: 4, limit: null })).toBeNull();
	});
});

describe('maskedKey', () => {
	it('shows only the last four characters', () => {
		expect(maskedKey('7F3A')).toBe('•••• •••• •••• 7F3A');
	});

	it('shows nothing without them', () => {
		expect(maskedKey('')).toBe('');
	});
});

describe('activatedMessage', () => {
	it('confirms an active license', () => {
		expect(activatedMessage(license())).toBe('License activated');
	});

	it('says an expired key was saved and needs renewing', () => {
		const message =
			'Key saved. This license has expired: renew it in My Account.';
		expect(activatedMessage(license({ state: 'renewal_grace' }))).toBe(
			message
		);
		expect(activatedMessage(license({ state: 'expired' }))).toBe(message);
	});

	it('rejects a state no activation leaves', () => {
		expect(() => activatedMessage(none)).toThrow();
	});
});

describe('actionFailedMessage', () => {
	it('uses the route’s message for a key it refused', () => {
		const refused = {
			code: 'modula_license_not_activated',
			message: 'That key doesn’t look right. Check it and try again.',
		};
		expect(actionFailedMessage('activate', refused)).toBe(refused.message);
		expect(
			actionFailedMessage('activate', {
				code: 'modula_license_key_missing',
				message: 'Enter your license key.',
			})
		).toBe('Enter your license key.');
		expect(
			actionFailedMessage('deactivate', {
				code: 'modula_license_not_deactivated',
				message: 'Server says no.',
			})
		).toBe('Server says no.');
	});

	it('falls back to its own message for other failures', () => {
		expect(
			actionFailedMessage('activate', {
				code: 'fetch_error',
				message: 'You are probably offline.',
			})
		).toBe('The key could not be activated. Try again in a few minutes.');
		expect(actionFailedMessage('deactivate', new Error('x'))).toBe(
			'The license could not be deactivated. Try again in a few minutes.'
		);
		expect(
			actionFailedMessage('activate', {
				code: 'modula_license_not_activated',
				message: '',
			})
		).toBe('The key could not be activated. Try again in a few minutes.');
	});

	it('rejects an unknown action', () => {
		expect(() => actionFailedMessage('delete', null)).toThrow();
	});
});
