/**
 * Seam: Bento's editor support. Its grid grows with appended items, so
 * infinite scroll and load more are available; its tracks come from the
 * Responsive column settings. Mirrored by Shortcode::is_infinite_scroll_allowed_for_type()
 * (tests/test-gallery-type-editor-support.php).
 */

import {
	isFixedHeightGalleryLayout,
	isInfiniteScrollSupportedForGalleryType,
	isResponsiveSettingsSupportedForGalleryType,
} from './galleryLayoutEditorSupport';

describe('Bento editor support', () => {
	it('allows infinite scroll', () => {
		expect(isInfiniteScrollSupportedForGalleryType('bento', {})).toBe(true);
	});

	it('is not a fixed-height layout', () => {
		expect(isFixedHeightGalleryLayout('bento')).toBe(false);
	});

	it('offers the Responsive column settings', () => {
		expect(isResponsiveSettingsSupportedForGalleryType('bento')).toBe(true);
	});
});
