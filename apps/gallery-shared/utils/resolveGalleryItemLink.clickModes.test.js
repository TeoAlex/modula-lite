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

	it('fancybox with Custom URL stays lightbox-first (not a simple tile link)', async () => {
		const { resolveGalleryItemLink } = await import(
			'./resolveGalleryItemLink'
		);

		const result = resolveGalleryItemLink(
			{
				link: 'https://example.com/out',
				url: 'https://cdn.example.com/full.jpg',
				target: '1',
			},
			{ lightbox: 'fancybox' }
		);

		expect(result.showLink).toBe(true);
		expect(result.isSimpleLink).toBe(false);
		expect(result.href).toBe('https://cdn.example.com/full.jpg');
		expect(result.role).toBe('button');
	});

	it('fancybox with empty per-item URL still opens Fancybox', async () => {
		const { resolveGalleryItemLink } = await import(
			'./resolveGalleryItemLink'
		);

		const result = resolveGalleryItemLink(
			{
				link: '   ',
				url: 'https://cdn.example.com/full.jpg',
			},
			{ lightbox: 'fancybox' }
		);

		expect(result.showLink).toBe(true);
		expect(result.isSimpleLink).toBe(false);
		expect(result.href).toBe('https://cdn.example.com/full.jpg');
		expect(result.role).toBe('button');
	});
});

describe('galleryUsesFancyboxLightbox', () => {
	it('is true for fancybox, lightbox-prefer-url, and legacy direct', async () => {
		const { galleryUsesFancyboxLightbox } = await import(
			'./resolveGalleryItemLink'
		);

		expect(galleryUsesFancyboxLightbox('fancybox')).toBe(true);
		expect(galleryUsesFancyboxLightbox('lightbox-prefer-url')).toBe(true);
		expect(galleryUsesFancyboxLightbox('direct')).toBe(true);
		expect(galleryUsesFancyboxLightbox('external-url')).toBe(false);
		expect(galleryUsesFancyboxLightbox('no-link')).toBe(false);
	});
});

describe('legacy direct click mode', () => {
	it('coerceLightboxClickMode maps direct to fancybox', async () => {
		const { coerceLightboxClickMode } = await import(
			'./resolveGalleryItemLink'
		);

		expect(coerceLightboxClickMode('direct')).toBe('fancybox');
		expect(coerceLightboxClickMode('fancybox')).toBe('fancybox');
		expect(coerceLightboxClickMode('no-link')).toBe('no-link');
	});

	it('resolveGalleryItemLink treats legacy direct like fancybox (not a file href)', async () => {
		const { resolveGalleryItemLink } = await import(
			'./resolveGalleryItemLink'
		);

		const result = resolveGalleryItemLink(
			{ url: 'https://cdn.example.com/full.jpg' },
			{ lightbox: 'direct' }
		);

		expect(result.showLink).toBe(true);
		expect(result.isSimpleLink).toBe(false);
		expect(result.href).toBe('https://cdn.example.com/full.jpg');
		expect(result.role).toBe('button');
	});
});
