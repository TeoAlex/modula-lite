/**
 * Seam: hybrid lightbox opts — grouped settings win over pre-built lightboxOpts.
 *
 * @jest-environment node
 */

describe('resolveModulaLightboxFancyboxOpts', () => {
	it('maps grouped settings to Fancybox-relevant opts (toolbar / nav)', async () => {
		const { resolveModulaLightboxFancyboxOpts } = await import(
			'./lightboxSettingsToFancyboxOpts'
		);

		const opts = resolveModulaLightboxFancyboxOpts({
			settings: {
				lightbox: {
					toolbar: false,
					showNavigation: false,
					clickSlide: true,
					backgroundColor: '#112233',
				},
			},
		});

		expect(opts.Carousel?.Toolbar?.enabled).toBe(false);
		expect(opts.Carousel?.Arrows).toBe(false);
		expect(opts.modulaCloseOnContentClick).toBe(true);
		expect(opts.previewBackgroundColor).toBe('#112233');
	});

	it('keeps toolbar chrome when toolbar and close are on', async () => {
		const { resolveModulaLightboxFancyboxOpts } = await import(
			'./lightboxSettingsToFancyboxOpts'
		);

		const opts = resolveModulaLightboxFancyboxOpts({
			settings: {
				lightbox: {
					toolbar: true,
					close: true,
					infobar: true,
					showNavigation: true,
				},
			},
		});

		expect(opts.Carousel?.Toolbar?.enabled).toBe(true);
		expect(opts.Carousel?.Toolbar?.display?.right).toContain('close');
		expect(opts.Carousel?.Toolbar?.display?.left).toContain('counter');
		expect(opts.Carousel?.Arrows).not.toBe(false);
	});

	it('editorPreview suppresses Hash even when deeplink is on', async () => {
		const { resolveModulaLightboxFancyboxOpts } = await import(
			'./lightboxSettingsToFancyboxOpts'
		);

		const visitor = resolveModulaLightboxFancyboxOpts({
			settings: {
				lightbox: { toolbar: true },
				deeplink: { modulaDeeplink: true, customLinkName: 'g' },
			},
			galleryId: 42,
			editorPreview: false,
		});
		expect(visitor.Hash).toEqual({ slug: 'g-42' });

		const preview = resolveModulaLightboxFancyboxOpts({
			settings: {
				lightbox: { toolbar: true },
				deeplink: { modulaDeeplink: true, customLinkName: 'g' },
			},
			galleryId: 42,
			editorPreview: true,
		});
		expect(preview.Hash).toBeUndefined();
	});

	it('when both settings and lightboxOpts are present, settings win', async () => {
		const { resolveModulaLightboxFancyboxOpts } = await import(
			'./lightboxSettingsToFancyboxOpts'
		);

		const staleLightboxOpts = {
			Carousel: {
				Toolbar: { enabled: true, display: { left: [], right: ['zoom'] } },
				Arrows: true,
			},
			modulaCloseOnContentClick: false,
			previewBackgroundColor: '#ff0000',
		};

		const opts = resolveModulaLightboxFancyboxOpts({
			settings: {
				lightbox: {
					toolbar: false,
					showNavigation: false,
					clickSlide: true,
					backgroundColor: '#00ff00',
				},
			},
			lightboxOpts: staleLightboxOpts,
		});

		expect(opts.Carousel?.Toolbar?.enabled).toBe(false);
		expect(opts.Carousel?.Arrows).toBe(false);
		expect(opts.modulaCloseOnContentClick).toBe(true);
		expect(opts.previewBackgroundColor).toBe('#00ff00');
		expect(opts).not.toBe(staleLightboxOpts);
	});

	it('falls back to lightboxOpts when settings are absent', async () => {
		const { resolveModulaLightboxFancyboxOpts } = await import(
			'./lightboxSettingsToFancyboxOpts'
		);

		const lightboxOpts = {
			Carousel: { Toolbar: { enabled: true } },
			placeFocusBack: true,
		};

		expect(
			resolveModulaLightboxFancyboxOpts({ lightboxOpts })
		).toBe(lightboxOpts);
		expect(resolveModulaLightboxFancyboxOpts({})).toEqual({});
	});

	it('maps caption position alignment helpers for caption-relevant settings', async () => {
		const { lightboxCaptionPositionCssVars } = await import(
			'./lightboxSettingsToFancyboxOpts'
		);

		const vars = lightboxCaptionPositionCssVars({
			lightbox: { captionPosition: 'center' },
		});
		expect(vars['--modula-lightbox-caption-align']).toBe('center');
		expect(vars['--modula-lightbox-caption-text-align']).toBe('center');
	});

	it('keeps galleryComments from lightboxOpts when remapping from settings', async () => {
		const { resolveModulaLightboxFancyboxOpts } = await import(
			'./lightboxSettingsToFancyboxOpts'
		);

		const comments = { enabled: true, restUrl: 'https://example.com' };
		const opts = resolveModulaLightboxFancyboxOpts({
			settings: {
				lightbox: { toolbar: true },
				comments: { commentStatus: true },
			},
			galleryId: 7,
			lightboxOpts: { galleryComments: comments },
		});

		expect(opts.galleryComments).toEqual(comments);
		expect(opts.modulaCommentsEnabled).toBe(true);
	});
});
