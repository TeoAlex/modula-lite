/**
 * Seam: the top bar's save state copy (canvas "All changes saved" / "Saved N min ago").
 */

import { getSaveStatusLabel } from './saveStatusLabel';

const MINUTE = 60 * 1000;

describe('getSaveStatusLabel', () => {
	it('says all changes are saved before the first save of the session', () => {
		expect(getSaveStatusLabel({ status: 'saved', savedAt: null }, 0)).toBe(
			'All changes saved'
		);
	});

	it('counts whole minutes since the last save', () => {
		const savedAt = 10 * MINUTE;
		const at = (elapsed) =>
			getSaveStatusLabel({ status: 'saved', savedAt }, savedAt + elapsed);

		expect(at(59 * 1000)).toBe('Saved just now');
		expect(at(MINUTE)).toBe('Saved 1 min ago');
		expect(at(5 * MINUTE + 30 * 1000)).toBe('Saved 5 min ago');
	});

	it('shows writes in progress and errors over the save time', () => {
		const savedAt = 0;
		expect(getSaveStatusLabel({ status: 'saving', savedAt }, 0)).toBe(
			'Saving…'
		);
		expect(getSaveStatusLabel({ status: 'unsaved', savedAt }, 0)).toBe(
			'Unsaved changes'
		);
		expect(
			getSaveStatusLabel(
				{ status: 'error', errorMessage: 'Offline', savedAt },
				0
			)
		).toBe('Offline');
	});
});
