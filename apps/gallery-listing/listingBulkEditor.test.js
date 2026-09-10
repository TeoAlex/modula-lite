/**
 * Seam: Bulk Editor (listing) entitlement + eligibility + open.
 *
 * @jest-environment node
 */

import {
	isListingBulkEditorEligible,
	isListingBulkEditorEntitled,
	openListingBulkEditor,
} from './listingBulkEditor';

/**
 * @param {Record<string, unknown>} [overrides]
 */
function row(overrides = {}) {
	return {
		id: 10,
		type: 'gallery',
		status: 'publish',
		isBeta: false,
		canEdit: true,
		...overrides,
	};
}

describe('isListingBulkEditorEntitled', () => {
	it('is entitled only when licensed Compatible Pro enables Bulk Editor', () => {
		expect(isListingBulkEditorEntitled({ canUseBulkEditor: true })).toBe(
			true
		);
		expect(isListingBulkEditorEntitled({ canUseBulkEditor: false })).toBe(
			false
		);
		expect(isListingBulkEditorEntitled({ isPro: true })).toBe(false);
		expect(isListingBulkEditorEntitled({})).toBe(false);
		expect(isListingBulkEditorEntitled(null)).toBe(false);
	});
});

describe('isListingBulkEditorEligible', () => {
	it('allows live classic and Beta gallery rows when entitled', () => {
		expect(
			isListingBulkEditorEligible(row(), { canUseBulkEditor: true })
		).toBe(true);
		expect(
			isListingBulkEditorEligible(row({ isBeta: true }), {
				canUseBulkEditor: true,
			})
		).toBe(true);
		expect(
			isListingBulkEditorEligible(row({ status: 'draft' }), {
				canUseBulkEditor: true,
			})
		).toBe(true);
	});

	it('hides Bulk Editor when not entitled', () => {
		expect(
			isListingBulkEditorEligible(row(), { canUseBulkEditor: false })
		).toBe(false);
		expect(isListingBulkEditorEligible(row(), {})).toBe(false);
	});

	it('never shows Bulk Editor on album rows', () => {
		expect(
			isListingBulkEditorEligible(row({ type: 'album' }), {
				canUseBulkEditor: true,
			})
		).toBe(false);
	});

	it('omits trash rows and non-editable rows', () => {
		expect(
			isListingBulkEditorEligible(row({ status: 'trash' }), {
				canUseBulkEditor: true,
			})
		).toBe(false);
		expect(
			isListingBulkEditorEligible(row({ canEdit: false }), {
				canUseBulkEditor: true,
			})
		).toBe(false);
	});

	it('rejects unknown or empty items', () => {
		expect(
			isListingBulkEditorEligible(row({ type: 'preset' }), {
				canUseBulkEditor: true,
			})
		).toBe(false);
		expect(
			isListingBulkEditorEligible(null, { canUseBulkEditor: true })
		).toBe(false);
		expect(
			isListingBulkEditorEligible(undefined, { canUseBulkEditor: true })
		).toBe(false);
	});
});

describe('openListingBulkEditor', () => {
	const originalModula = global.window?.modula;

	afterEach(() => {
		if (typeof global.window === 'undefined') {
			return;
		}
		if (originalModula === undefined) {
			delete global.window.modula;
		} else {
			global.window.modula = originalModula;
		}
	});

	it('opens the Pro classic Bulk Editor in list mode for that gallery id', () => {
		const open = jest.fn();
		global.window = global.window || {};
		global.window.modula = { bulkEditor: { open } };

		expect(openListingBulkEditor(42)).toBe(true);
		expect(open).toHaveBeenCalledWith(42);
	});

	it('returns false when the Pro open API is missing', () => {
		global.window = global.window || {};
		global.window.modula = {};

		expect(openListingBulkEditor(42)).toBe(false);
	});
});
