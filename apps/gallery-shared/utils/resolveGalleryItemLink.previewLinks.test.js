/**
 * Seam: settings-editor preview never renders navigable tile links.
 *
 * @package
 */

describe('getTileLinkRenderOptions', () => {
	it('disables tile links in settings-editor preview for every lightbox mode', async () => {
		const { getTileLinkRenderOptions } = await import(
			'./resolveGalleryItemLink'
		);

		const preview = getTileLinkRenderOptions(true);
		expect(preview.renderLinks).toBe(false);
		expect(preview.forceLinkNewTab).toBe(false);
	});

	it('enables tile links for the visitor gallery', async () => {
		const { getTileLinkRenderOptions } = await import(
			'./resolveGalleryItemLink'
		);

		const visitor = getTileLinkRenderOptions(false);
		expect(visitor.renderLinks).toBe(true);
		expect(visitor.forceLinkNewTab).toBe(false);
	});
});
