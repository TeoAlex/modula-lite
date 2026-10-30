/**
 * Seam: Quick edit (listing) eligibility and row identity.
 *
 * @jest-environment node
 */

import {
	getListingQuickEditSavedMessage,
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
	it('matches the content table row id for gallery and album rows', () => {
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

describe('getListingQuickEditSavedMessage', () => {
	const live = ['publish', 'draft', 'private'];

	it('confirms a save the refreshed page still lists', () => {
		expect(
			getListingQuickEditSavedMessage({
				item: row(),
				saved: { status: 'publish' },
				isListed: true,
				viewStatuses: live,
			})
		).toBe('Changes saved.');
	});

	it('says why a row left the page: the status filter, or the view', () => {
		expect(
			getListingQuickEditSavedMessage({
				item: row(),
				saved: { status: 'draft' },
				isListed: false,
				viewStatuses: ['publish'],
			})
		).toBe('Changes saved. This item no longer matches the status filter.');
		// A renamed row that moved to another page under A–Z.
		expect(
			getListingQuickEditSavedMessage({
				item: row(),
				saved: { status: 'publish' },
				isListed: false,
				viewStatuses: live,
			})
		).toBe(
			'Changes saved. This item is not visible in the current listing view.'
		);
	});

	it('explains a scheduled gallery, listed or not', () => {
		const scheduled = expect.stringContaining('This gallery is scheduled');
		for (const isListed of [true, false]) {
			expect(
				getListingQuickEditSavedMessage({
					item: row(),
					saved: { status: 'future' },
					isListed,
					viewStatuses: live,
				})
			).toEqual(scheduled);
		}
		expect(
			getListingQuickEditSavedMessage({
				item: row({ type: 'album' }),
				saved: { status: 'future' },
				isListed: true,
				viewStatuses: live,
			})
		).toBe('Changes saved.');
	});
});
