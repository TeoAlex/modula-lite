/**
 * Seam: the post fragments a v2 write response carries next to its body
 * (status, and the saved-state marker the recovery copy compares).
 */

import { readRestSavedState, stripRestPostMeta } from './restPostStatus';

describe('REST post fragments', () => {
	it('reads the saved-state marker a write returned', () => {
		expect(readRestSavedState({ ok: true, savedState: 'a1b2' })).toBe(
			'a1b2'
		);
		expect(readRestSavedState({ ok: true, savedState: null })).toBeNull();
	});

	it('reports no marker for a response without one', () => {
		expect(readRestSavedState({ ok: true })).toBeUndefined();
		expect(readRestSavedState(null)).toBeUndefined();
		expect(readRestSavedState({ savedState: 12 })).toBeUndefined();
	});

	it('keeps the marker out of grouped settings', () => {
		expect(
			stripRestPostMeta({
				layout: { gutter: 10 },
				postStatus: 'publish',
				postStatusLabel: 'Published',
				savedState: 'a1b2',
			})
		).toEqual({ layout: { gutter: 10 } });
	});
});
