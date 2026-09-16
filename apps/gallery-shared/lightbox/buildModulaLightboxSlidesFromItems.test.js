/**
 * Seam: lightbox slide list from gallery rows (hide-from-lightbox).
 *
 * @jest-environment node
 */

describe('buildModulaLightboxSlidesFromItems', () => {
	function row(overrides = {}) {
		return {
			id: 11,
			title: 'Keep',
			description: 'Caption',
			src: 'https://example.com/keep.jpg',
			url: 'https://example.com/keep-full.jpg',
			...overrides,
		};
	}

	it('omits rows with togglelightbox on and keeps neighbors', async () => {
		const { buildModulaLightboxSlidesFromItems } = await import(
			'./buildModulaLightboxSlidesFromItems'
		);

		const slides = buildModulaLightboxSlidesFromItems(
			[
				row({
					id: 1,
					src: 'https://example.com/a.jpg',
					url: 'https://example.com/a.jpg',
				}),
				row({
					id: 2,
					src: 'https://example.com/b.jpg',
					url: 'https://example.com/b.jpg',
					togglelightbox: 1,
				}),
				row({
					id: 3,
					src: 'https://example.com/c.jpg',
					url: 'https://example.com/c.jpg',
					toggleLightbox: '1',
				}),
				row({
					id: 4,
					src: 'https://example.com/d.jpg',
					url: 'https://example.com/d.jpg',
				}),
			],
			{ lightbox: { showTitle: true, showCaption: true } },
			{ lightbox: 'fancybox' }
		);

		expect(slides.map((slide) => slide.src)).toEqual([
			'https://example.com/a.jpg',
			'https://example.com/d.jpg',
		]);
	});

	it('does not omit a row that only has hide_title', async () => {
		const { buildModulaLightboxSlidesFromItems } = await import(
			'./buildModulaLightboxSlidesFromItems'
		);

		const slides = buildModulaLightboxSlidesFromItems(
			[row({ hide_title: 1, hideTitle: true })],
			{},
			{ lightbox: 'fancybox' }
		);

		expect(slides).toHaveLength(1);
		expect(slides[0].src).toBe('https://example.com/keep-full.jpg');
	});

	it('omits fancybox rows with a per-item Redirect URL and keeps neighbors', async () => {
		const { buildModulaLightboxSlidesFromItems } = await import(
			'./buildModulaLightboxSlidesFromItems'
		);

		const slides = buildModulaLightboxSlidesFromItems(
			[
				row({
					id: 1,
					src: 'https://example.com/a.jpg',
					url: 'https://example.com/a.jpg',
				}),
				row({
					id: 2,
					src: 'https://example.com/b.jpg',
					url: 'https://example.com/b.jpg',
					link: 'https://example.com/out',
				}),
				row({
					id: 3,
					src: 'https://example.com/c.jpg',
					url: 'https://example.com/c.jpg',
					link: '   ',
				}),
			],
			{ lightbox: { showTitle: true, showCaption: true } },
			{ lightbox: 'fancybox' }
		);

		expect(slides.map((slide) => slide.src)).toEqual([
			'https://example.com/a.jpg',
			'https://example.com/c.jpg',
		]);
	});
});
