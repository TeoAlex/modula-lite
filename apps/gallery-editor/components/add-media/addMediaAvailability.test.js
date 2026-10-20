import {
	resolveFolderFilterAvailability,
	resolveVideoLinkAvailability,
} from './addMediaAvailability';

const proWithVideo = (ent) => ({
	isPro: true,
	upgradeUrl: 'https://wp-modula.com/pricing',
	extensionsAdminUrl: '/wp-admin/addons',
	extensionEntitlements: { 'modula-video': ent },
});

describe('resolveVideoLinkAvailability', () => {
	it('is available when the Video extension is on the plan and enabled', () => {
		expect(
			resolveVideoLinkAvailability(
				proWithVideo({ available: true, enabled: true })
			)
		).toEqual({ available: true });
	});

	it('locks Lite behind PRO and links to the pricing page', () => {
		const result = resolveVideoLinkAvailability({
			isPro: false,
			upgradeUrl: 'https://wp-modula.com/pricing',
		});

		expect(result.available).toBe(false);
		expect(result.reason).toBe('needs_pro');
		expect(result.upsellHref).toContain('https://wp-modula.com/pricing?');
		expect(result.upsellHref).toContain('utm_content=v3');
	});

	it('sends a plan without Video to the pricing page', () => {
		const result = resolveVideoLinkAvailability(
			proWithVideo({ available: false, enabled: false })
		);

		expect(result.reason).toBe('needs_plan_upgrade');
		expect(result.upsellHref).toContain('https://wp-modula.com/pricing?');
	});

	it('sends a disabled extension to the extensions page', () => {
		const result = resolveVideoLinkAvailability(
			proWithVideo({ available: true, enabled: false })
		);

		expect(result).toEqual({
			available: false,
			reason: 'needs_enable',
			upsellHref: '/wp-admin/addons',
		});
	});

	it('never reads the plan name', () => {
		const result = resolveVideoLinkAvailability({
			isPro: true,
			plan: 'agency',
			extensionEntitlements: {},
		});

		expect(result.available).toBe(false);
	});
});

describe('resolveFolderFilterAvailability', () => {
	it('follows the media folders check from PHP', () => {
		expect(
			resolveFolderFilterAvailability({
				mediaFolders: { available: true, upsellUrl: 'https://u.test' },
			})
		).toEqual({ available: true });
	});

	it('links a missing media-folder library to its upsell', () => {
		expect(
			resolveFolderFilterAvailability({
				mediaFolders: {
					available: false,
					upsellUrl: 'https://u.test/x',
				},
			})
		).toEqual({
			available: false,
			upsellHref: 'https://u.test/x?utm_content=v3',
		});
	});

	it('falls back to the pricing page without config', () => {
		expect(
			resolveFolderFilterAvailability({
				upgradeUrl: 'https://wp-modula.com/pricing',
			})
		).toEqual({
			available: false,
			upsellHref: 'https://wp-modula.com/pricing?utm_content=v3',
		});
	});
});
