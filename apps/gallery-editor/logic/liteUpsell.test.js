/**
 * Seam: Lite lock presentation (editor redesign ticket 15) on the real
 * generated navigation and schema. Locks and upsell copy come from the
 * schema's Lite flags and upsells only.
 *
 * @jest-environment node
 */

jest.mock('gallery-shared/preview', () => ({}));

import { SETTINGS_EDITOR_CATEGORIES } from '../constants/editorStructure';
import { getEnrichedFieldByGroupedPath } from '../data/formSchema';
import { isFieldVisible } from './fieldVisibility';
import {
	liteUpsellPopoverText,
	resolveCategoryLiteLock,
	resolveLiteUpsell,
	resolveLockedOptionUpsell,
	resolveProCoreUpsell,
} from './liteUpsell';
import { resolveOmitControlInLite } from './proGateLock';

/** Shape of `Modula_Extension_Catalog::paywall()` plus the license key link, as the editor config carries it. */
const PAYWALL = {
	plans: { starter: 'Starter', trio: 'Trio', business: 'Business' },
	extensionPlans: {
		'modula-video': 'starter',
		'modula-slideshow': 'starter',
		'modula-speedup': 'trio',
		'modula-image-guardian': 'trio',
		'modula-password-protect': 'trio',
		'modula-albums': 'trio',
		'modula-slider': 'trio',
		'modula-image-licensing': 'trio',
		'modula-instagram': 'trio',
		'modula-zoom': 'business',
		'modula-exif': 'business',
		'modula-watermark': 'business',
		'modula-pagination': 'business',
		'modula-image-proofing': 'business',
		'modula-comments': 'business',
		'modula-download': 'business',
	},
	extensionNames: {
		'modula-video': 'Video',
		'modula-slideshow': 'Slideshow',
		'modula-speedup': 'Speed Up',
		'modula-image-guardian': 'Image Guardian',
		'modula-password-protect': 'Password Protect',
		'modula-albums': 'Albums',
		'modula-image-licensing': 'Image Licensing',
		'modula-instagram': 'Instagram',
		'modula-exif': 'EXIF',
		'modula-watermark': 'Watermark',
		'modula-image-proofing': 'Image Proofing',
		'modula-download': 'Download',
	},
	corePlan: 'starter',
	guarantee: '14-day money-back guarantee',
	licenseKeyUrl: 'https://wp-modula.com/my-account/',
};

const LITE = {
	isPro: false,
	upgradeUrl: 'https://wp-modula.com/pricing/',
	litePaywall: PAYWALL,
};
const PRO = { ...LITE, isPro: true, extensionEntitlements: {} };

/**
 * @param {Object}                                  editor
 * @param {Record<string, Record<string, unknown>>} [values]
 * @return {Record<string, string[]>} Locked category name → the settings its card stands for.
 */
function lockedCategories(editor, values = {}) {
	const out = {};
	for (const category of SETTINGS_EDITOR_CATEGORIES) {
		const lock = resolveCategoryLiteLock(category, values, editor);
		if (lock) {
			out[category.name] = lock.anchors;
		}
	}
	return out;
}

const videoCategory = SETTINGS_EDITOR_CATEGORIES.find(
	(category) => category.name === 'video'
);

/**
 * @param {string} path
 * @return {Object} The field's schema.
 */
const schemaOf = (path) => getEnrichedFieldByGroupedPath(path).field.schema;

describe('locked rail categories', () => {
	it('locks in Lite the categories whose every setting is an upsell, and Video behind its extension', () => {
		expect(lockedCategories(LITE)).toEqual({
			filters: ['filters.filters'],
			protection: ['passwordProtect.enablePassword'],
			instagram: ['instagram.syncWithInstagram'],
			proofing: ['proofing.imageProofing'],
			video: [],
		});
	});

	it('locks nothing with Pro, with or without Video on the plan', () => {
		expect(lockedCategories(PRO)).toEqual({});
		expect(
			lockedCategories({
				...PRO,
				extensionEntitlements: {
					'modula-video': { available: true, enabled: true },
				},
			})
		).toEqual({});
	});

	it('keeps a category its gallery type hides unlocked', () => {
		const locked = lockedCategories(LITE, { general: { type: 'slider' } });

		expect(locked).not.toHaveProperty('video');
		expect(locked).not.toHaveProperty('filters');
	});

	it('opens the Video tab on the Video upsell', () => {
		const { upsell } = resolveCategoryLiteLock(videoCategory, {}, LITE);

		expect(upsell.title).toBe('Add videos to your galleries');
		expect(upsell.message).toMatch(/^Adding a video gallery/);
		expect(upsell.ctaLabel).toBe('Get Starter');
		expect(upsell.href).toMatch(/utm_campaign=modula-video/);
	});
});

describe('locked tab cards', () => {
	/**
	 * @param {string} name Category name.
	 * @return {import('./liteUpsell').LiteUpsell} Its card.
	 */
	const cardOf = (name) =>
		resolveCategoryLiteLock(
			SETTINGS_EDITOR_CATEGORIES.find(
				(category) => category.name === name
			),
			{},
			LITE
		).upsell;

	it('gives each tab its short title, pitch and plan, with the link of the upsell it stands for', () => {
		const cards = {};
		for (const name of [
			'filters',
			'protection',
			'instagram',
			'proofing',
			'video',
		]) {
			const { title, pitch, plan, ctaLabel, href } = cardOf(name);
			cards[name] = [title, pitch, plan.label, ctaLabel, href];
		}

		expect(cards).toEqual({
			filters: [
				'Let visitors filter the gallery',
				'Sort photos into categories people can click.',
				'Starter',
				'Get Starter',
				expect.stringMatching(/utm_medium=filters_tab_upsell-tab/),
			],
			protection: [
				'Protect your photos',
				'Stop people from copying or reusing your images.',
				'Trio',
				'Get Trio',
				expect.stringMatching(/utm_campaign=password-protect-addon/),
			],
			instagram: [
				'Show your Instagram photos',
				'Bring the photos from your Instagram account into this gallery.',
				'Trio',
				'Get Trio',
				expect.stringMatching(/utm_campaign=instagram-extension/),
			],
			proofing: [
				'Let clients pick their favorites',
				'Share the gallery with a client. They mark the photos they like and you get the list.',
				'Business',
				'Get Business',
				expect.stringMatching(/utm_campaign=proofing-extension/),
			],
			video: [
				'Add videos to your galleries',
				'Mix YouTube, Vimeo and your own videos with photos.',
				'Starter',
				'Get Starter',
				expect.stringMatching(/utm_campaign=modula-video/),
			],
		});
	});

	it('lists catalog extensions by name, tagging those a dearer plan adds', () => {
		expect(cardOf('protection').points).toEqual([
			{ label: 'Password Protect', tag: '' },
			{ label: 'Image Guardian', tag: '' },
			{ label: 'Image Licensing', tag: '' },
			{ label: 'Watermark', tag: 'Business' },
		]);
		expect(cardOf('video').points).toEqual([
			{ label: 'Video', tag: '' },
			{ label: 'Slideshow', tag: '' },
			{ label: 'Filter galleries by category', tag: '' },
			{ label: 'Image sorting', tag: '' },
		]);
		expect(cardOf('proofing').points.map((point) => point.label)).toEqual([
			'Image Proofing',
			'Watermark',
			'EXIF',
			'Download',
		]);
	});

	it('closes with the guarantee and the license key link', () => {
		const card = cardOf('instagram');

		expect(card.guarantee).toBe('14-day money-back guarantee');
		expect(card.licenseKeyUrl).toBe('https://wp-modula.com/my-account/');
	});

	it('without the catalog data, keeps the upsell CTA and drops what needs a plan', () => {
		const card = resolveCategoryLiteLock(
			SETTINGS_EDITOR_CATEGORIES.find(
				(category) => category.name === 'protection'
			),
			{},
			{ ...LITE, litePaywall: undefined }
		).upsell;

		expect(card.plan).toBeNull();
		expect(card.ctaLabel).toBe('Get Premium!');
		expect(card.points).toEqual([]);
		expect(card.guarantee).toBe('');
		expect(card.licenseKeyUrl).toBe('');
	});

	it('has no plan for an extension the catalog does not list', () => {
		const card = resolveCategoryLiteLock(
			videoCategory,
			{},
			{
				...LITE,
				litePaywall: { ...PAYWALL, extensionPlans: {} },
			}
		).upsell;

		expect(card.plan).toBeNull();
		expect(card.ctaLabel).toBe('Get Premium!');
	});
});

describe('PRO row popover', () => {
	it.each([
		['pagination.enablePagination', 'Pagination', 'Business'],
		['zoom.enableZoom', 'Zoom', 'Business'],
		['slideshow.enableSlideshow', 'Slideshow', 'Starter'],
		['download.enableDownload', 'Download', 'Business'],
		['comments.commentStatus', 'Comments', 'Business'],
		['lightbox.loop', 'Loop', 'Starter'],
	])('%s is part of its plan', (path, feature, plan) => {
		const upsell = resolveLiteUpsell(schemaOf(path), LITE);

		expect(upsell.ctaLabel).toBe(`Get ${plan}`);
		expect(liteUpsellPopoverText({ ...upsell, feature })).toEqual({
			title: `${feature} is part of Modula ${plan}`,
			line: `Included in ${plan}`,
		});
	});

	it('puts a locked gallery type on the plan its gate needs', () => {
		const field = getEnrichedFieldByGroupedPath('general.type').field;
		const upsell = resolveLiteUpsell(field.schema, LITE);
		const slider = resolveLockedOptionUpsell(
			upsell,
			field,
			{ value: 'slider', label: 'Slider' },
			LITE
		);
		const story = resolveLockedOptionUpsell(
			upsell,
			field,
			{ value: 'story', label: 'Story' },
			LITE
		);

		expect(slider.feature).toBe('Slider');
		expect(slider.ctaLabel).toBe('Get Trio');
		expect(slider.href).toMatch(/settings-editor-gallery-type/);
		expect(liteUpsellPopoverText(story).title).toBe(
			'Story is part of Modula Starter'
		);
	});

	it('names the feature without a plan when the catalog data is missing', () => {
		const upsell = resolveLiteUpsell(schemaOf('zoom.enableZoom'), {
			...LITE,
			litePaywall: undefined,
		});

		expect(liteUpsellPopoverText({ ...upsell, feature: 'Zoom' })).toEqual({
			title: 'Zoom needs Modula PRO',
			line: '',
		});
	});

	it('keeps its own heading when no feature is named', () => {
		const upsell = resolveLiteUpsell(schemaOf('zoom.enableZoom'), LITE);

		expect(liteUpsellPopoverText(upsell)).toEqual({
			title: 'Want zoom inside the lightbox?',
			line: 'Included in Business',
		});
	});
});

describe('Lite upsell copy', () => {
	it('takes a setting upsell from its schema', () => {
		const upsell = resolveLiteUpsell(
			schemaOf('pagination.enablePagination'),
			LITE
		);

		expect(upsell.title).toBe('Looking to paginate your gallery?');
		expect(upsell.message).toMatch(/^Upgrade to Modula Premium/);
		expect(upsell.ctaLabel).toBe('Get Business');
		expect(upsell.href).toMatch(
			/^https:\/\/wp-modula\.com\/pricing\/\?.*settings-editor-pagination/
		);
	});

	it('takes the gallery type upsell from its schema', () => {
		const upsell = resolveLiteUpsell(schemaOf('general.type'), LITE);

		expect(upsell.title).toBe('');
		expect(upsell.message).toMatch(/^Modula Pro unlocks/);
		expect(upsell.ctaLabel).toBe('View plans');
		expect(upsell.href).toMatch(/settings-editor-gallery-type/);
	});

	it('has none with Pro or without an upsell', () => {
		expect(
			resolveLiteUpsell(schemaOf('pagination.enablePagination'), PRO)
		).toBeNull();
		expect(resolveLiteUpsell(schemaOf('general.width'), LITE)).toBeNull();
	});
});

describe('Lite Lightbox tab', () => {
	const PRO_LIGHTBOX_SETTINGS = [
		'lightbox.openOn',
		'lightbox.loop',
		'lightbox.backgroundColor',
		'lightbox.transitionEffect',
		'lightbox.showTitle',
		'lightbox.showCaption',
		'lightbox.showThumbnails',
	];

	it.each(PRO_LIGHTBOX_SETTINGS)(
		'locks %s in Lite behind the lightbox hub upsell',
		(path) => {
			const schema = schemaOf(path);

			expect(isFieldVisible({ groupedPath: path, schema }, {})).toBe(
				true
			);
			expect(resolveOmitControlInLite(schema, LITE)).toBe(true);
			expect(resolveLiteUpsell(schema, LITE)).toEqual(
				resolveLiteUpsell(schemaOf('lightbox.lightbox'), LITE)
			);
			expect(resolveOmitControlInLite(schema, PRO)).toBe(false);
		}
	);

	it('keeps the arrows free and hides the dependents of locked settings', () => {
		const parentsOn = {
			lightbox: {
				showTitle: true,
				showCaption: true,
				showThumbnails: true,
			},
		};

		expect(
			resolveOmitControlInLite(schemaOf('lightbox.showNavigation'), LITE)
		).toBe(false);
		for (const path of [
			'lightbox.captionPosition',
			'lightbox.thumbsPosition',
		]) {
			expect(
				isFieldVisible(
					{ groupedPath: path, schema: schemaOf(path) },
					parentsOn
				)
			).toBe(false);
		}
	});
});

describe('Pro core upsell outside the schema (hover builder Customize)', () => {
	const feature = {
		needsProMessage: 'Unlock full hover customization.',
		ctaLabel: 'Get Pro',
		pricingQuery: 'utm_campaign=hover-effects',
	};

	it("sells Pro core's plan from the catalog, on the pricing page with the feature's UTM", () => {
		const upsell = resolveProCoreUpsell(feature, LITE);

		expect(upsell.message).toBe('Unlock full hover customization.');
		expect(upsell.plan).toEqual({ slug: 'starter', label: 'Starter' });
		expect(upsell.ctaLabel).toBe('Get Starter');
		expect(upsell.href).toMatch(
			/^https:\/\/wp-modula\.com\/pricing\/\?utm_campaign=hover-effects/
		);
		expect(upsell.href).toContain('utm_content=v3');
		expect(upsell.guarantee).toBe('14-day money-back guarantee');
	});

	it("keeps the feature's CTA without the catalog data", () => {
		const upsell = resolveProCoreUpsell(feature, {
			...LITE,
			litePaywall: undefined,
		});

		expect(upsell.plan).toBeNull();
		expect(upsell.ctaLabel).toBe('Get Pro');
	});

	it('has none in Pro', () => {
		expect(resolveProCoreUpsell(feature, PRO)).toBeNull();
	});
});
