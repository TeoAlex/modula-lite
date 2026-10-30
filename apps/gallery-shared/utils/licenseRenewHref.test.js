/**
 * @jest-environment node
 */

import { licenseRenewHref } from './licenseRenewHref';

const RENEW_QUERY =
	'utm_source=modula-pro&utm_medium=gallery-editor-expired-banner&utm_campaign=renew&utm_content=v3';

describe('licenseRenewHref', () => {
	it('renews on the bootstrap’s upgrade URL', () => {
		expect(licenseRenewHref('https://wp-modula.com/pricing')).toBe(
			`https://wp-modula.com/pricing?${RENEW_QUERY}`
		);
	});

	it('keeps a query the upgrade URL already has', () => {
		expect(licenseRenewHref('https://example.test/upgrade?ref=1')).toBe(
			`https://example.test/upgrade?ref=1&${RENEW_QUERY}`
		);
	});

	it.each([undefined, '', '  ', 42])(
		'falls back to the pricing page for %p',
		(upgradeUrl) => {
			expect(licenseRenewHref(upgradeUrl)).toBe(
				`https://wp-modula.com/pricing/?${RENEW_QUERY}`
			);
		}
	);
});
