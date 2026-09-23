/* @jest-environment node */

/**
 * Seam: create-only listing empty state vs listing toolbar.
 *
 * @package
 */

import { shouldShowCreateOnlyEmptyState } from './listingEmptyState';

describe('listingEmptyState', () => {
	it('reserves the create-only empty state for a listing with no SHOW rows', () => {
		expect(
			shouldShowCreateOnlyEmptyState({
				publish: 0,
				draft: 0,
				private: 0,
				trash: 0,
			})
		).toBe(true);
		expect(
			shouldShowCreateOnlyEmptyState({
				publish: 0,
				draft: 0,
				private: 0,
				trash: 2,
			})
		).toBe(false);
		expect(
			shouldShowCreateOnlyEmptyState({
				publish: 0,
				draft: 3,
				private: 0,
				trash: 0,
			})
		).toBe(false);
		expect(
			shouldShowCreateOnlyEmptyState({
				publish: 0,
				draft: 0,
				private: 1,
				trash: 0,
			})
		).toBe(false);
		expect(
			shouldShowCreateOnlyEmptyState({
				publish: 4,
				draft: 0,
				private: 0,
				trash: 0,
			})
		).toBe(false);
	});

	it('keeps the listing toolbar when SHOW counts are unknown', () => {
		expect(shouldShowCreateOnlyEmptyState(null)).toBe(false);
		expect(shouldShowCreateOnlyEmptyState(undefined)).toBe(false);
	});
});
