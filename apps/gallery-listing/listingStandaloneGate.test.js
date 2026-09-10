/**
 * View on site Standalone entitlement (reuses editor proGateLock).
 *
 * @jest-environment node
 */

import {
	STANDALONE_EXTENSION_SLUG,
	getViewOnSiteClickTarget,
	isStandaloneEntitled,
} from './listingStandaloneGate';

const UPGRADE_URL = 'https://wp-modula.com/pricing';
const EXTENSIONS_URL =
	'https://example.com/wp-admin/edit.php?post_type=modula-gallery&page=modula-addons';
const VIEW_URL = 'https://example.com/?p=10';

describe('listingStandaloneGate', () => {
	it('treats Lite as not entitled to Standalone', () => {
		expect(
			isStandaloneEntitled({
				isPro: false,
				extensionEntitlements: {},
			})
		).toBe(false);
	});

	it('treats Pro with Standalone available and enabled as entitled', () => {
		expect(
			isStandaloneEntitled({
				isPro: true,
				extensionEntitlements: {
					[STANDALONE_EXTENSION_SLUG]: {
						available: true,
						enabled: true,
					},
				},
			})
		).toBe(true);
	});

	it('treats Pro without Standalone on the plan as not entitled', () => {
		expect(
			isStandaloneEntitled({
				isPro: true,
				extensionEntitlements: {
					[STANDALONE_EXTENSION_SLUG]: {
						available: false,
						enabled: false,
					},
				},
			})
		).toBe(false);
	});

	it('opens the Standalone upsell on Lite instead of the permalink', () => {
		expect(
			getViewOnSiteClickTarget(
				{
					isPro: false,
					upgradeUrl: UPGRADE_URL,
					standaloneUpsellUrl: `${UPGRADE_URL}?utm_campaign=modula-standalone&utm_content=v3`,
				},
				VIEW_URL
			)
		).toEqual({
			type: 'upsell',
			url: `${UPGRADE_URL}?utm_campaign=modula-standalone&utm_content=v3`,
		});
	});

	it('opens the permalink when Standalone is entitled', () => {
		expect(
			getViewOnSiteClickTarget(
				{
					isPro: true,
					extensionEntitlements: {
						[STANDALONE_EXTENSION_SLUG]: {
							available: true,
							enabled: true,
						},
					},
					upgradeUrl: UPGRADE_URL,
				},
				VIEW_URL
			)
		).toEqual({
			type: 'permalink',
			url: VIEW_URL,
		});
	});

	it('opens the extensions screen when Standalone is available but disabled', () => {
		expect(
			getViewOnSiteClickTarget(
				{
					isPro: true,
					extensionEntitlements: {
						[STANDALONE_EXTENSION_SLUG]: {
							available: true,
							enabled: false,
						},
					},
					upgradeUrl: UPGRADE_URL,
					extensionsAdminUrl: EXTENSIONS_URL,
				},
				VIEW_URL
			)
		).toEqual({
			type: 'upsell',
			url: EXTENSIONS_URL,
		});
	});
});
