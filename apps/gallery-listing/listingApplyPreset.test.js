/**
 * Seam: Apply preset (listing) entitlement + eligibility + open.
 *
 * @jest-environment node
 */

import {
	getListingApplyPresetFeedback,
	isListingApplyPresetEligible,
	isListingApplyPresetEntitled,
	openListingApplyPreset,
} from './listingApplyPreset';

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

describe('isListingApplyPresetEntitled', () => {
	it('is entitled only when Defaults enables Apply preset on the listing', () => {
		expect(isListingApplyPresetEntitled({ canUseApplyPreset: true })).toBe(
			true
		);
		expect(isListingApplyPresetEntitled({ canUseApplyPreset: false })).toBe(
			false
		);
		expect(isListingApplyPresetEntitled({ canUseBulkEditor: true })).toBe(
			false
		);
		expect(isListingApplyPresetEntitled({ isPro: true })).toBe(false);
		expect(isListingApplyPresetEntitled({})).toBe(false);
		expect(isListingApplyPresetEntitled(null)).toBe(false);
	});
});

describe('isListingApplyPresetEligible', () => {
	it('allows live gallery and album rows when entitled and editable', () => {
		expect(
			isListingApplyPresetEligible(row(), { canUseApplyPreset: true })
		).toBe(true);
		expect(
			isListingApplyPresetEligible(row({ isBeta: true }), {
				canUseApplyPreset: true,
			})
		).toBe(true);
		expect(
			isListingApplyPresetEligible(row({ type: 'album' }), {
				canUseApplyPreset: true,
			})
		).toBe(true);
		expect(
			isListingApplyPresetEligible(row({ status: 'draft' }), {
				canUseApplyPreset: true,
			})
		).toBe(true);
	});

	it('hides Apply preset when not entitled', () => {
		expect(
			isListingApplyPresetEligible(row(), { canUseApplyPreset: false })
		).toBe(false);
		expect(isListingApplyPresetEligible(row(), {})).toBe(false);
	});

	it('omits trash rows and non-editable rows', () => {
		expect(
			isListingApplyPresetEligible(row({ status: 'trash' }), {
				canUseApplyPreset: true,
			})
		).toBe(false);
		expect(
			isListingApplyPresetEligible(row({ canEdit: false }), {
				canUseApplyPreset: true,
			})
		).toBe(false);
		expect(
			isListingApplyPresetEligible(
				row({ type: 'album', status: 'trash' }),
				{ canUseApplyPreset: true }
			)
		).toBe(false);
	});

	it('rejects unknown or empty items', () => {
		expect(
			isListingApplyPresetEligible(row({ type: 'preset' }), {
				canUseApplyPreset: true,
			})
		).toBe(false);
		expect(
			isListingApplyPresetEligible(null, { canUseApplyPreset: true })
		).toBe(false);
		expect(
			isListingApplyPresetEligible(undefined, { canUseApplyPreset: true })
		).toBe(false);
	});
});

describe('openListingApplyPreset', () => {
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

	it('opens the Pro Apply preset flow for listing rows and returns its result', async () => {
		const open = jest.fn().mockResolvedValue({ applied: 2, failed: 0 });
		global.window = global.window || {};
		global.window.modula = { applyPreset: { open } };

		const items = [row({ id: 1 }), row({ id: 2 })];
		await expect(openListingApplyPreset(items)).resolves.toEqual({
			applied: 2,
			failed: 0,
		});
		expect(open).toHaveBeenCalledWith(items);
	});

	it('returns unavailable when the Pro open API is missing', async () => {
		global.window = global.window || {};
		global.window.modula = {};

		await expect(
			openListingApplyPreset([row(), row({ id: 2 })])
		).resolves.toEqual({
			applied: 0,
			failed: 2,
			unavailable: true,
		});
	});
});

describe('getListingApplyPresetFeedback', () => {
	it('returns no feedback when the flow was cancelled', () => {
		expect(getListingApplyPresetFeedback(null)).toBe(null);
		expect(getListingApplyPresetFeedback(undefined)).toBe(null);
	});

	it('returns an error notice when the Pro host is unavailable', () => {
		expect(
			getListingApplyPresetFeedback({
				applied: 0,
				failed: 2,
				unavailable: true,
			})
		).toEqual({
			type: 'notice',
			message:
				'Apply preset is unavailable right now. Refresh the page and try again.',
		});
	});

	it('returns a toast for completed applies including zero applied', () => {
		expect(
			getListingApplyPresetFeedback({
				applied: 2,
				failed: 0,
				message: 'Preset applied to 2 galleries.',
			})
		).toEqual({
			type: 'toast',
			message: 'Preset applied to 2 galleries.',
		});
		expect(
			getListingApplyPresetFeedback({
				applied: 0,
				failed: 2,
				message: 'Could not apply preset to 2 galleries.',
			})
		).toEqual({
			type: 'toast',
			message: 'Could not apply preset to 2 galleries.',
		});
	});
});
