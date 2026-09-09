/**
 * Seam: caption chrome slots for GalleryItemMarkup (overlay vs below-image).
 *
 * @jest-environment node
 */

describe('gallery item caption chrome', () => {
	it('does not use the settings-editor preview toolbar as a title/caption gate', async () => {
		const { resolveGalleryItemCaptionChrome } = await import(
			'./compactCaptionTile'
		);

		const chrome = resolveGalleryItemCaptionChrome({
			showTitle: true,
			showDescription: true,
			previewAdminToolbar: true,
		});

		expect(chrome.hasOverlayTitle).toBe(true);
		expect(chrome.hasOverlayDescription).toBe(true);
		expect(chrome.hasBelowTitle).toBe(true);
		expect(chrome.hasBelowDescription).toBe(true);
	});

	it('hides overlay copy on the settings-editor canvas, keeps below-image slots', async () => {
		const { resolveGalleryItemCaptionChrome } = await import(
			'./compactCaptionTile'
		);

		const chrome = resolveGalleryItemCaptionChrome({
			showTitle: true,
			showDescription: true,
			stripHoverBuilderClasses: true,
			previewAdminToolbar: true,
		});

		expect(chrome.hasOverlayTitle).toBe(false);
		expect(chrome.hasOverlayDescription).toBe(false);
		expect(chrome.hasBelowTitle).toBe(true);
		expect(chrome.hasBelowDescription).toBe(true);
	});

	it('paints overlay copy on the visitor gallery', async () => {
		const { resolveGalleryItemCaptionChrome } = await import(
			'./compactCaptionTile'
		);

		const chrome = resolveGalleryItemCaptionChrome({
			showTitle: true,
			showDescription: true,
		});

		expect(chrome.hasOverlayTitle).toBe(true);
		expect(chrome.hasOverlayDescription).toBe(true);
	});

	it('hides overlay copy when story/slider owns caption chrome', async () => {
		const { resolveGalleryItemCaptionChrome } = await import(
			'./compactCaptionTile'
		);

		const chrome = resolveGalleryItemCaptionChrome({
			showTitle: true,
			showDescription: true,
			suppressOverlayText: true,
		});

		expect(chrome.hasOverlayTitle).toBe(false);
		expect(chrome.hasOverlayDescription).toBe(false);
		expect(chrome.hasBelowTitle).toBe(true);
		expect(chrome.hasBelowDescription).toBe(true);
	});

	it('hides overlay and below copy when the compact popover owns the text', async () => {
		const { resolveGalleryItemCaptionChrome } = await import(
			'./compactCaptionTile'
		);

		const chrome = resolveGalleryItemCaptionChrome({
			showTitle: true,
			showDescription: true,
			useCaptionPopover: true,
		});

		expect(chrome.hasOverlayTitle).toBe(false);
		expect(chrome.hasOverlayDescription).toBe(false);
		expect(chrome.hasBelowTitle).toBe(false);
		expect(chrome.hasBelowDescription).toBe(false);
	});

	it('hides the empty piece when title or caption is off', async () => {
		const { resolveGalleryItemCaptionChrome } = await import(
			'./compactCaptionTile'
		);

		const titleOnly = resolveGalleryItemCaptionChrome({
			showTitle: true,
			showDescription: false,
		});
		expect(titleOnly.hasOverlayTitle).toBe(true);
		expect(titleOnly.hasOverlayDescription).toBe(false);
		expect(titleOnly.hasBelowTitle).toBe(true);
		expect(titleOnly.hasBelowDescription).toBe(false);

		const captionOnly = resolveGalleryItemCaptionChrome({
			showTitle: false,
			showDescription: true,
		});
		expect(captionOnly.hasOverlayTitle).toBe(false);
		expect(captionOnly.hasOverlayDescription).toBe(true);
	});
});
