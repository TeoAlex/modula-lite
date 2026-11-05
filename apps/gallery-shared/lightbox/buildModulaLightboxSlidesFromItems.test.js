/**
 * Seam: lightbox slide list from gallery rows (hide-from-lightbox).
 *
 * @jest-environment jsdom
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

	it('keeps fancybox rows with Custom URL in the lightbox and exposes follow URL', async () => {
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
					target: '1',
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
			'https://example.com/b.jpg',
			'https://example.com/c.jpg',
		]);
		expect(slides[1].opts.modulaItemUrl).toBe('https://example.com/out');
		expect(slides[1].opts.modulaItemUrlTarget).toBe('_blank');
	});

	it('omits hybrid lightbox-prefer-url rows with Custom URL and keeps neighbors', async () => {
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
			],
			{ lightbox: { showTitle: true, showCaption: true } },
			{ lightbox: 'lightbox-prefer-url' }
		);

		expect(slides.map((slide) => slide.src)).toEqual([
			'https://example.com/a.jpg',
		]);
	});

	it('treats an unsafe Custom URL as no URL: the row stays a slide without a follow URL', async () => {
		const { buildModulaLightboxSlidesFromItems } = await import(
			'./buildModulaLightboxSlidesFromItems'
		);

		const slides = buildModulaLightboxSlidesFromItems(
			[
				row({
					id: 1,
					src: 'https://example.com/a.jpg',
					url: 'https://example.com/a.jpg',
					link: 'javascript:alert(document.domain)',
				}),
			],
			{ lightbox: { showTitle: true, showCaption: true } },
			{ lightbox: 'lightbox-prefer-url' }
		);

		expect(slides.map((slide) => slide.src)).toEqual([
			'https://example.com/a.jpg',
		]);
		expect(slides[0].opts.modulaItemUrl).toBeUndefined();
	});

	it('applies gallery loopVideos to youtube and hosted lightbox slides', async () => {
		const { buildModulaLightboxSlidesFromItems } = await import(
			'./buildModulaLightboxSlidesFromItems'
		);

		const slides = buildModulaLightboxSlidesFromItems(
			[
				row({
					id: 1,
					video_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
					src: 'https://example.com/poster.jpg',
				}),
				row({
					id: 2,
					video_url: 'https://cdn.example.com/clip.mp4',
					src: 'https://example.com/poster2.jpg',
				}),
			],
			{},
			{
				lightbox: 'fancybox',
				video: { loopVideos: true, autoplayVideos: false },
			}
		);

		expect(slides).toHaveLength(2);
		expect(slides[0].src).toContain('loop=1');
		expect(slides[0].src).toContain('playlist=dQw4w9WgXcQ');
		expect(slides[0].modulaVideoLoop).toBe(1);
		expect(slides[0].opts.modulaVideoLoop).toBe(1);
		expect(slides[0].youtube).toEqual(
			expect.objectContaining({ loop: '1', playlist: 'dQw4w9WgXcQ' })
		);
		expect(slides[1].src).toBe('https://cdn.example.com/clip.mp4');
		expect(slides[1].modulaVideoLoop).toBe(1);
		expect(slides[1].opts.modulaVideoLoop).toBe(1);
	});

	it('honors per-item loop_video On when gallery loopVideos is off', async () => {
		const { buildModulaLightboxSlidesFromItems } = await import(
			'./buildModulaLightboxSlidesFromItems'
		);

		const slides = buildModulaLightboxSlidesFromItems(
			[
				row({
					id: 1,
					video_url: 'https://player.vimeo.com/video/123456789',
					src: 'https://example.com/poster.jpg',
					loop_video: '1',
				}),
			],
			{},
			{
				lightbox: 'fancybox',
				video: { loopVideos: false },
			}
		);

		expect(slides).toHaveLength(1);
		expect(slides[0].src).toContain('loop=1');
		expect(slides[0].modulaVideoLoop).toBe(1);
		expect(slides[0].vimeo).toEqual(expect.objectContaining({ loop: '1' }));
	});

	it('honors per-item loop_video Off when gallery loopVideos is on', async () => {
		const { buildModulaLightboxSlidesFromItems } = await import(
			'./buildModulaLightboxSlidesFromItems'
		);

		const slides = buildModulaLightboxSlidesFromItems(
			[
				row({
					id: 1,
					video_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
					src: 'https://example.com/poster.jpg',
					loop_video: '0',
				}),
			],
			{},
			{
				lightbox: 'fancybox',
				video: { loopVideos: true },
			}
		);

		expect(slides).toHaveLength(1);
		expect(slides[0].src).not.toContain('loop=1');
		expect(slides[0].modulaVideoLoop).toBe(0);
		expect(slides[0].youtube?.loop).toBeUndefined();
	});

	it('gives a slide the image alt as plain text, and no alt without one', async () => {
		const { buildModulaLightboxSlidesFromItems } = await import(
			'./buildModulaLightboxSlidesFromItems'
		);

		const slides = buildModulaLightboxSlidesFromItems(
			[
				row({ id: 1, alt: 'A <b>red</b> door' }),
				row({
					id: 2,
					title: 'Project',
					description: '<h3>Project</h3><p>Text</p>',
				}),
			],
			{ lightbox: { showTitle: true, showCaption: true } },
			{ lightbox: 'fancybox' }
		);

		expect(slides.map((slide) => slide.opts.alt)).toEqual([
			'A red door',
			'',
		]);
	});
});
