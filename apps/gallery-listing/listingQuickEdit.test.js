/**
 * Seam: Quick edit (listing) eligibility and row identity.
 *
 * @jest-environment node
 */

import {
	isListingQuickEditEligible,
	listingQuickEditItemKey,
} from './listingQuickEdit';

/**
 * @param {Record<string, unknown>} [overrides]
 */
function row(overrides = {}) {
	return {
		id: 42,
		type: 'gallery',
		status: 'publish',
		title: 'Autumn engagement',
		canEdit: true,
		...overrides,
	};
}

describe('isListingQuickEditEligible', () => {
	it('allows live gallery and album rows the admin can edit', () => {
		expect(isListingQuickEditEligible(row())).toBe(true);
		expect(isListingQuickEditEligible(row({ type: 'album' }))).toBe(true);
		expect(isListingQuickEditEligible(row({ status: 'draft' }))).toBe(true);
		expect(isListingQuickEditEligible(row({ status: 'private' }))).toBe(
			true
		);
	});

	it('rejects trash rows and rows without edit capability', () => {
		expect(isListingQuickEditEligible(row({ status: 'trash' }))).toBe(
			false
		);
		expect(isListingQuickEditEligible(row({ canEdit: false }))).toBe(false);
		expect(isListingQuickEditEligible(row({ canEdit: undefined }))).toBe(
			false
		);
	});

	it('rejects unknown row types and empty items', () => {
		expect(isListingQuickEditEligible(row({ type: 'preset' }))).toBe(false);
		expect(isListingQuickEditEligible(null)).toBe(false);
		expect(isListingQuickEditEligible(undefined)).toBe(false);
	});
});

describe('listingQuickEditItemKey', () => {
	it('matches DataViews getItemId for gallery and album rows', () => {
		expect(listingQuickEditItemKey(row())).toBe('gallery-42');
		expect(listingQuickEditItemKey(row({ type: 'album', id: 7 }))).toBe(
			'album-7'
		);
	});

	it('returns null when type or id is missing', () => {
		expect(listingQuickEditItemKey(row({ type: undefined }))).toBe(null);
		expect(listingQuickEditItemKey(row({ id: undefined }))).toBe(null);
		expect(listingQuickEditItemKey(null)).toBe(null);
	});
});
