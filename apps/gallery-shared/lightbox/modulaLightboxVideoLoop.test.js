/**
 * Seam: DOM-built lightbox slides honor gallery + per-item video loop flags.
 *
 * @jest-environment jsdom
 */

describe('buildModulaLightboxSlideFromItemElement video loop', () => {
	/**
	 * @param {{
	 *   videoUrl?: string,
	 *   loop?: string,
	 *   autolight?: string,
	 * }} [attrs]
	 * @return {HTMLElement}
	 */
	function videoItemEl(attrs = {}) {
		const item = document.createElement('div');
		item.className = 'modula-item';
		const link = document.createElement('a');
		link.className = 'modula-item-link';
		link.href = '#';
		if (attrs.videoUrl) {
			link.setAttribute('data-video-url', attrs.videoUrl);
		}
		if (attrs.loop !== undefined) {
			link.setAttribute('data-loop', attrs.loop);
		}
		if (attrs.autolight !== undefined) {
			link.setAttribute('data-autolight', attrs.autolight);
		}
		const img = document.createElement('img');
		img.className = 'pic';
		img.src = 'https://example.com/poster.jpg';
		img.setAttribute('data-full', 'https://example.com/poster.jpg');
		link.appendChild(img);
		item.appendChild(link);
		return item;
	}

	it('applies gallery loopVideos when DOM has no per-item override', async () => {
		const { buildModulaLightboxSlideFromItemElement } = await import(
			'./modulaGalleryLightbox'
		);

		const slide = buildModulaLightboxSlideFromItemElement(
			videoItemEl({
				videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
			}),
			{ video: { loopVideos: true } }
		);

		expect(slide).not.toBeNull();
		expect(slide.src).toContain('loop=1');
		expect(slide.modulaVideoLoop).toBe(1);
		expect(slide.opts.modulaVideoLoop).toBe(1);
	});

	it('applies DOM data-loop On when gallery loopVideos is off', async () => {
		const { buildModulaLightboxSlideFromItemElement } = await import(
			'./modulaGalleryLightbox'
		);

		const slide = buildModulaLightboxSlideFromItemElement(
			videoItemEl({
				videoUrl: 'https://cdn.example.com/clip.mp4',
				loop: '1',
			}),
			{ video: { loopVideos: false } }
		);

		expect(slide).not.toBeNull();
		expect(slide.modulaVideoLoop).toBe(1);
		expect(slide.opts.modulaVideoLoop).toBe(1);
	});

	it('applies DOM data-loop Off when gallery loopVideos is on', async () => {
		const { buildModulaLightboxSlideFromItemElement } = await import(
			'./modulaGalleryLightbox'
		);

		const slide = buildModulaLightboxSlideFromItemElement(
			videoItemEl({
				videoUrl: 'https://cdn.example.com/clip.mp4',
				loop: '0',
			}),
			{ video: { loopVideos: true } }
		);

		expect(slide).not.toBeNull();
		expect(slide.modulaVideoLoop).toBe(0);
		expect(slide.opts.modulaVideoLoop).toBe(0);
	});
});

describe('readModulaVideoSlideLoop', () => {
	it('reads loop from slide opts or top-level flag', async () => {
		const { readModulaVideoSlideLoop } = await import(
			'../video/videoGalleryModel'
		);

		expect(readModulaVideoSlideLoop({ opts: { modulaVideoLoop: 1 } })).toBe(
			true
		);
		expect(readModulaVideoSlideLoop({ modulaVideoLoop: 1 })).toBe(true);
		expect(readModulaVideoSlideLoop({ opts: { modulaVideoLoop: 0 } })).toBe(
			false
		);
		expect(readModulaVideoSlideLoop({})).toBe(false);
	});
});
