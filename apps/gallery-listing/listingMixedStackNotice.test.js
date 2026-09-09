/**
 * @jest-environment node
 */

import { shouldShowMixedStackNotice } from './listingMixedStackNotice';

describe('shouldShowMixedStackNotice', () => {
	it('hides the notice when only classic galleries exist', () => {
		expect(
			shouldShowMixedStackNotice({
				hasClassicGalleries: true,
				hasBetaGalleries: false,
			})
		).toBe(false);
	});

	it('hides the notice when only Beta galleries exist', () => {
		expect(
			shouldShowMixedStackNotice({
				hasClassicGalleries: false,
				hasBetaGalleries: true,
			})
		).toBe(false);
	});

	it('shows the notice when the non-trash library has both stacks', () => {
		expect(
			shouldShowMixedStackNotice({
				hasClassicGalleries: true,
				hasBetaGalleries: true,
			})
		).toBe(true);
	});

	it('hides the notice when the library is empty', () => {
		expect(
			shouldShowMixedStackNotice({
				hasClassicGalleries: false,
				hasBetaGalleries: false,
			})
		).toBe(false);
		expect(shouldShowMixedStackNotice(null)).toBe(false);
	});
});
