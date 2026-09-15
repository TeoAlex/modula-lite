/**
 * Seam: gallery tile link overlay vs lightbox click modes.
 *
 * @package
 */

describe('resolveGalleryItemLink', () => {
	it('lightbox-prefer-url with custom URL navigates as a simple link', async () => {
		const { resolveGalleryItemLink } = await import(
			'./resolveGalleryItemLink'
		);

		const result = resolveGalleryItemLink(
			{ link: 'https://example.com/out', target: '1' },
			{ lightbox: 'lightbox-prefer-url' }
		);

		expect(result).toEqual({
			showLink: true,
			href: 'https://example.com/out',
			isSimpleLink: true,
			target: '_blank',
		});
	});

	it('lightbox-prefer-url without custom URL opens Fancybox (not a simple link)', async () => {
		const { resolveGalleryItemLink } = await import(
			'./resolveGalleryItemLink'
		);

		const result = resolveGalleryItemLink(
			{ url: 'https://cdn.example.com/full.jpg' },
			{ lightbox: 'lightbox-prefer-url' }
		);

		expect(result.showLink).toBe(true);
		expect(result.isSimpleLink).toBe(false);
		expect(result.href).toBe('https://cdn.example.com/full.jpg');
		expect(result.role).toBe('button');
	});

	it('fancybox with custom URL still opens Fancybox (lightbox-first)', async () => {
		const { resolveGalleryItemLink } = await import(
			'./resolveGalleryItemLink'
		);

		const result = resolveGalleryItemLink(
			{
				link: 'https://example.com/out',
				url: 'https://cdn.example.com/full.jpg',
			},
			{ lightbox: 'fancybox' }
		);

		expect(result.showLink).toBe(true);
		expect(result.isSimpleLink).toBe(false);
		expect(result.href).toBe('https://cdn.example.com/full.jpg');
	});
});

describe('galleryUsesFancyboxLightbox', () => {
	it('is true for fancybox and lightbox-prefer-url only', async () => {
		const { galleryUsesFancyboxLightbox } = await import(
			'./resolveGalleryItemLink'
		);

		expect(galleryUsesFancyboxLightbox('fancybox')).toBe(true);
		expect(galleryUsesFancyboxLightbox('lightbox-prefer-url')).toBe(true);
		expect(galleryUsesFancyboxLightbox('external-url')).toBe(false);
		expect(galleryUsesFancyboxLightbox('direct')).toBe(false);
		expect(galleryUsesFancyboxLightbox('no-link')).toBe(false);
	});
});
