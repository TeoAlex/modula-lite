/*
 * Seam: the admin-ui license expired banner as the gallery editor (canvas)
 * and the Content page (page) show it (Content page ticket 04). The caller
 * passes the license state it already reads and the renewal URL.
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import { LicenseExpiredBanner } from './LicenseExpiredBanner';

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

const RENEW = 'https://wp-modula.com/pricing/?utm_medium=expired-banner';

describe('LicenseExpiredBanner', () => {
	let mount;
	let root;

	beforeEach(() => {
		mount = document.createElement('div');
		document.body.appendChild(mount);
		root = createRoot(mount);
	});

	afterEach(() => {
		act(() => root.unmount());
		mount.remove();
	});

	function render(props) {
		act(() => {
			root.render(
				createElement(LicenseExpiredBanner, {
					renewHref: RENEW,
					...props,
				})
			);
		});
	}

	const banner = () => mount.querySelector('[role="status"]');
	const message = () =>
		mount.querySelector('.modula-admin-license-banner__text').textContent;

	it.each([['active'], ['none'], [''], [undefined]])(
		'renders nothing for license state %p',
		(licenseState) => {
			render({ licenseState });
			expect(mount.innerHTML).toBe('');

			render({ licenseState, variant: 'page', count: 3 });
			expect(mount.innerHTML).toBe('');
		}
	);

	describe('canvas (gallery editor)', () => {
		it('keeps the editor wording after expiry', () => {
			render({ licenseState: 'expired' });
			expect(banner().className).toContain('is-canvas');
			expect(message()).toBe(
				'PRO license expiredPRO features are locked until you renew.'
			);
		});

		it('keeps the editor wording in renewal grace', () => {
			render({ licenseState: 'renewal_grace' });
			expect(message()).toBe(
				'PRO license expiredYour PRO features still work for a short while. Renew to keep them.'
			);
		});

		it('takes the host class for its placement', () => {
			render({
				licenseState: 'expired',
				className: 'modula-takeover__license-expired',
			});
			expect(banner().classList).toContain(
				'modula-takeover__license-expired'
			);
		});
	});

	describe('page (Content page)', () => {
		it('counts the galleries that use PRO features after expiry', () => {
			render({ licenseState: 'expired', variant: 'page', count: 4 });
			expect(banner().className).toContain('is-page');
			expect(message()).toBe(
				'Your PRO license expired. 4 galleries use PRO features. Visitors still see them, but you can’t edit them until you renew.'
			);
		});

		it('reads one gallery in the singular', () => {
			render({ licenseState: 'expired', variant: 'page', count: 1 });
			expect(message()).toBe(
				'Your PRO license expired. 1 gallery uses PRO features. Visitors still see it, but you can’t edit it until you renew.'
			);
		});

		it('does not say the galleries are locked in renewal grace', () => {
			render({
				licenseState: 'renewal_grace',
				variant: 'page',
				count: 2,
			});
			expect(message()).toBe(
				'Your PRO license expired. 2 galleries use PRO features. You can still edit them for a short while. Renew to keep editing them.'
			);
		});
	});

	it.each([['canvas'], ['page']])(
		'%s: Renew PRO opens the renewal URL in a new tab',
		(variant) => {
			render({ licenseState: 'expired', variant, count: 2 });
			const renew = mount.querySelector('a');

			expect(renew.textContent).toBe('Renew PRO(opens in a new tab)');
			expect(renew.getAttribute('href')).toBe(RENEW);
			expect(renew.getAttribute('target')).toBe('_blank');
			expect(renew.getAttribute('rel')).toBe('noopener noreferrer');
		}
	);
});
