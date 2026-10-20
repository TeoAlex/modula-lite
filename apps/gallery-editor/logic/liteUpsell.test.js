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
import { findCategoryLockField, resolveLiteUpsell } from './liteUpsell';

const LITE = { isPro: false, upgradeUrl: 'https://wp-modula.com/pricing/' };
const PRO = { ...LITE, isPro: true, extensionEntitlements: {} };

/**
 * @param {Object} editor
 * @return {Record<string, string>} Locked category name → the field standing for it.
 */
function lockedCategories(editor) {
	const out = {};
	for (const category of SETTINGS_EDITOR_CATEGORIES) {
		const field = findCategoryLockField(category, {}, editor);
		if (field) {
			out[category.name] = field.groupedPath;
		}
	}
	return out;
}

/**
 * @param {string} path
 * @return {Object} The field's schema.
 */
const schemaOf = (path) => getEnrichedFieldByGroupedPath(path).field.schema;

describe('locked rail categories', () => {
	it('locks in Lite the categories whose every setting is an upsell', () => {
		expect(lockedCategories(LITE)).toEqual({
			filters: 'filters.filters',
			protection: 'passwordProtect.enablePassword',
			instagram: 'instagram.syncWithInstagram',
			proofing: 'proofing.imageProofing',
		});
	});

	it('locks nothing with Pro', () => {
		expect(lockedCategories(PRO)).toEqual({});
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
