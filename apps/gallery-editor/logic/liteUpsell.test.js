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
import { resolveCategoryLiteLock, resolveLiteUpsell } from './liteUpsell';
import { resolveOmitControlInLite } from './proGateLock';

const LITE = { isPro: false, upgradeUrl: 'https://wp-modula.com/pricing/' };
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

		expect(upsell.title).toBe('Trying to add a video to your gallery?');
		expect(upsell.message).toMatch(/^Adding a video gallery/);
		expect(upsell.ctaLabel).toBe('Get Premium!');
		expect(upsell.href).toMatch(/utm_campaign=modula-video/);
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
		expect(upsell.ctaLabel).toBe('Get Premium!');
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
