/**
 * Seam: when the canvas shows the pagination preview. It did while the
 * pagination drill was open; it now does while the Layout tab's pagination
 * section is open (ticket 08).
 *
 * @jest-environment node
 */

jest.mock('gallery-shared/preview', () => ({}));
// Pagination is a Pro feature: in Lite its section has no rows to show.
jest.mock('../config/modulaSettingsEditorConfig', () => ({
	getModulaSettingsEditorConfig: () => ({ isPro: true }),
}));

import { isPaginationSettingsPreviewActive } from './isPaginationSettingsPreviewActive';

const OPEN = { 'layout/hub/pagination': true };
const ENABLED = { pagination: { enablePagination: true } };

describe('pagination preview', () => {
	it('shows while the pagination section is open on the Layout tab', () => {
		expect(isPaginationSettingsPreviewActive('layout', OPEN, ENABLED)).toBe(
			true
		);
	});

	it('does not show until the section is opened', () => {
		expect(isPaginationSettingsPreviewActive('layout', {}, ENABLED)).toBe(
			false
		);
	});

	it('does not show on another tab, though the section stays open', () => {
		expect(
			isPaginationSettingsPreviewActive('lightbox', OPEN, ENABLED)
		).toBe(false);
	});

	it('does not show while pagination is off, which hides the section', () => {
		expect(
			isPaginationSettingsPreviewActive('layout', OPEN, {
				pagination: { enablePagination: false },
			})
		).toBe(false);
	});
});
