/**
 * Seam: item-tile view model — ready-item data for thin hosts (Pro DOM contracts).
 *
 * @jest-environment jsdom
 */

describe('item-tile view model', () => {
	/**
	 * @param {Partial<Object>} [overrides]
	 * @return {Object}
	 */
	function rawItem(overrides = {}) {
		return {
			id: 42,
			title: 'Sample title',
			description: 'Sample caption',
			src: 'https://example.com/a.jpg',
			url: 'https://example.com/a-full.jpg',
			thumbnail: 'https://example.com/a-thumb.jpg',
			itemClasses: ['modula-item'],
			linkClasses: ['tile-inner', 'modula-item-link'],
			...overrides,
		};
	}

	/**
	 * @param {Partial<Object>} [overrides]
	 * @return {Object}
	 */
	function baseConfig(overrides = {}) {
		return {
			type: 'creative-gallery',
			lightbox: 'fancybox',
			enableSocial: true,
			enableTwitter: true,
			hideTitle: false,
			hideDescription: false,
			galleryId: 7,
			...overrides,
		};
	}

	it('exports getItemTileViewModel as the public alias of getGalleryItemViewModel', async () => {
		const mod = await import('./galleryItemViewModel');
		expect(typeof mod.getGalleryItemViewModel).toBe('function');
		expect(typeof mod.getItemTileViewModel).toBe('function');
		expect(mod.getItemTileViewModel).toBe(mod.getGalleryItemViewModel);
	});

	it('preserves Pro tile DOM contracts on the view model', async () => {
		const { getItemTileViewModel } = await import('./galleryItemViewModel');

		const vm = getItemTileViewModel(rawItem(), baseConfig(), {
			renderLinks: true,
		});

		expect(vm).not.toBeNull();
		expect(vm.item.id).toBe(42);
		expect(vm.itemClasses).toContain('modula-item');
		expect(vm.linkClasses).toContain('modula-item-link');
		expect(vm.linkClasses).toContain('tile-inner');
		/*
		 * Markup sets data-modula-image-id from item.id — Pro proofing finds
		 * `.modula-item[data-modula-image-id]`. The VM must expose a stable id.
		 */
		expect(vm.itemAttrs.className).toEqual(
			expect.stringContaining('modula-item')
		);
	});

	it('keeps CDN transformation commas inside the progressive placeholder URL', async () => {
		const { getItemTileViewModel } = await import('./galleryItemViewModel');
		const full =
			'https://cdn.example/spai/q_lossless,ret_img,w_640,h_480/https://example.com/a.jpg';
		const small =
			'https://cdn.example/spai/q_lossless,ret_img,w_160,h_120/https://example.com/a-small.jpg';
		const vm = getItemTileViewModel(
			rawItem({
				src: full,
				thumbnail: full,
				srcset: `${full} 640w, ${small} 160w`,
			}),
			baseConfig()
		);
		expect(vm.placeholderSrc).toBe(small);
	});

	it('fillSlot marks the tile for cover sizing; deeplinkIndex feeds social URLs', async () => {
		const { getItemTileViewModel } = await import('./galleryItemViewModel');

		const fluid = getItemTileViewModel(rawItem(), baseConfig(), {
			fillSlot: false,
		});
		const filled = getItemTileViewModel(rawItem(), baseConfig(), {
			fillSlot: true,
			slotWidth: 320,
			slotHeight: 240,
		});

		expect(fluid.fillSlot).toBe(false);
		expect(filled.fillSlot).toBe(true);
		expect(filled.slotWidth).toBe(320);
		expect(filled.slotHeight).toBe(240);

		const withDeeplink = getItemTileViewModel(
			rawItem(),
			baseConfig({ modulaDeeplink: true, customLinkName: 'g' }),
			{ deeplinkIndex: 3 }
		);
		const twitter = withDeeplink.item.socials.find(
			(s) => s.type === 'twitter'
		);
		expect(twitter?.url).toEqual(expect.stringContaining('g-7-4'));
	});

	it('stripHoverBuilderClasses removes hover-builder runtime classes', async () => {
		const { getItemTileViewModel } = await import('./galleryItemViewModel');

		const vm = getItemTileViewModel(
			rawItem({
				itemClasses: [
					'modula-item',
					'modula-hover-v2',
					'modula-hover-card--zoom',
					'modula-hover-enter--fade',
					'modula-hover-visibility--title--on-hover',
					'modula-hover-graphic--frame',
					'effect-1',
				],
			}),
			baseConfig(),
			{ stripHoverBuilderClasses: true }
		);

		expect(vm.itemClasses).toContain('modula-item');
		expect(vm.itemClasses).not.toContain('modula-hover-v2');
		expect(vm.itemClasses).not.toContain('modula-hover-card--zoom');
		expect(vm.itemClasses).not.toContain('modula-hover-enter--fade');
		expect(vm.itemClasses).not.toContain(
			'modula-hover-visibility--title--on-hover'
		);
		expect(vm.itemClasses).not.toContain('modula-hover-graphic--frame');
		expect(vm.stripHoverBuilderClasses).toBe(true);
	});

	it('hoverTile replaces the saved hover classes and vars with the live ones', async () => {
		const { getItemTileViewModel } = await import('./galleryItemViewModel');

		const vm = getItemTileViewModel(
			rawItem({
				itemClasses: [
					'modula-item',
					'modula-hover-v2',
					'modula-hover-card--zoom',
				],
			}),
			baseConfig(),
			{
				style: { width: '120px' },
				stripHoverBuilderClasses: true,
				hoverTile: {
					className:
						'modula-item modula-hover-v2 modula-hover-card--dim-addon',
					style: { '--modula-hover-dim-active-opacity': '0.5' },
				},
			}
		);

		expect(vm.itemClasses.filter((c) => c === 'modula-item')).toHaveLength(
			1
		);
		expect(vm.itemClasses).toContain('modula-hover-v2');
		expect(vm.itemClasses).toContain('modula-hover-card--dim-addon');
		expect(vm.itemClasses).not.toContain('modula-hover-card--zoom');
		expect(vm.style).toEqual({
			width: '120px',
			'--modula-hover-dim-active-opacity': '0.5',
		});
		expect(vm.hasLiveHoverTile).toBe(true);
	});

	it('an unsafe item link becomes neither the tile href nor the lightbox follow URL', async () => {
		const { getItemTileViewModel } = await import('./galleryItemViewModel');
		const link = 'javascript:alert(document.domain)';

		const externalUrl = getItemTileViewModel(
			rawItem({ link }),
			baseConfig({ lightbox: 'external-url' }),
			{ renderLinks: true }
		);
		expect(externalUrl.linkAttrs.href ?? '').not.toContain('javascript:');

		const fancybox = getItemTileViewModel(
			rawItem({ link, target: '1' }),
			baseConfig({ lightbox: 'fancybox' }),
			{ renderLinks: true }
		);
		expect(fancybox.linkAttrs['data-modula-item-url']).toBeUndefined();
		expect(
			fancybox.linkAttrs['data-modula-item-url-target']
		).toBeUndefined();
	});

	it('returns null for unusable rows', async () => {
		const { getItemTileViewModel } = await import('./galleryItemViewModel');
		expect(getItemTileViewModel(null, baseConfig())).toBeNull();
		expect(getItemTileViewModel({}, baseConfig())).toBeNull();
	});

	it('honors caption and social flags from config on the prepared item', async () => {
		const { getItemTileViewModel } = await import('./galleryItemViewModel');

		const hidden = getItemTileViewModel(
			rawItem(),
			baseConfig({
				hideTitle: true,
				hideDescription: true,
				enableSocial: false,
				enableTwitter: false,
			})
		);
		expect(hidden.item.hideTitle).toBe(true);
		expect(hidden.item.hideDescription).toBe(true);
		expect(hidden.item.hideSocials).toBe(true);
		expect(hidden.item.socials).toEqual([]);

		const shown = getItemTileViewModel(rawItem(), baseConfig());
		expect(shown.item.hideTitle).toBe(false);
		expect(shown.item.hideSocials).toBe(false);
		expect(shown.item.socials.length).toBeGreaterThan(0);
	});

	it('includes Pro per-image download in tile socials when download_button is on', async () => {
		const { getItemTileViewModel } = await import('./galleryItemViewModel');
		const downloadUrl = 'https://example.com/sized/a.jpg';

		const withDownload = getItemTileViewModel(
			rawItem({
				download: {
					download_button: 1,
					image_url: downloadUrl,
				},
			}),
			baseConfig({ enableTwitter: false })
		);
		expect(withDownload.item.socials).toEqual([
			{
				type: 'download',
				label: 'Download image',
				url: downloadUrl,
			},
		]);

		const stringFlag = getItemTileViewModel(
			rawItem({
				download: {
					download_button: '1',
					image_url: downloadUrl,
				},
			}),
			baseConfig({ enableTwitter: true })
		);
		const downloadEntry = stringFlag.item.socials.find(
			(s) => s.type === 'download'
		);
		expect(downloadEntry).toEqual({
			type: 'download',
			label: 'Download image',
			url: downloadUrl,
		});
		expect(stringFlag.item.socials.some((s) => s.type === 'twitter')).toBe(
			true
		);
	});

	it('omits tile download when download_button is off or image_url is missing', async () => {
		const { getItemTileViewModel } = await import('./galleryItemViewModel');

		const off = getItemTileViewModel(
			rawItem({
				download: {
					download_button: 0,
					image_url: 'https://example.com/a.jpg',
				},
			}),
			baseConfig({ enableTwitter: false })
		);
		expect(off.item.socials).toEqual([]);

		const noUrl = getItemTileViewModel(
			rawItem({
				download: {
					download_button: 1,
					image_url: '',
				},
			}),
			baseConfig({ enableTwitter: false })
		);
		expect(noUrl.item.socials).toEqual([]);

		const absent = getItemTileViewModel(
			rawItem(),
			baseConfig({ enableTwitter: false })
		);
		expect(absent.item.socials).toEqual([]);
	});

	it('does not treat string zero as hideTitle or hideDescription', async () => {
		const { getItemTileViewModel } = await import('./galleryItemViewModel');

		const vm = getItemTileViewModel(
			rawItem({ hideTitle: '0', hideDescription: '0', hide_title: '0' }),
			baseConfig({ hideTitle: '0', hideDescription: '0' })
		);
		expect(vm.item.hideTitle).toBe(false);
		expect(vm.item.hideDescription).toBe(false);
	});

	it('honors per-item hide_title and hideTitle truthy values', async () => {
		const { getItemTileViewModel } = await import('./galleryItemViewModel');

		const snake = getItemTileViewModel(
			rawItem({ hide_title: 1 }),
			baseConfig()
		);
		expect(snake.item.hideTitle).toBe(true);

		const camel = getItemTileViewModel(
			rawItem({ hideTitle: true }),
			baseConfig()
		);
		expect(camel.item.hideTitle).toBe(true);

		const off = getItemTileViewModel(
			rawItem({ hide_title: '0', hideTitle: false }),
			baseConfig()
		);
		expect(off.item.hideTitle).toBe(false);
	});

	it('treats togglelightbox as hide-from-lightbox (not a Fancybox slide link)', async () => {
		const { getItemTileViewModel } = await import('./galleryItemViewModel');

		const hidden = getItemTileViewModel(
			rawItem({ togglelightbox: 1 }),
			baseConfig(),
			{ renderLinks: true }
		);
		expect(hidden.isSimpleLink).toBe(true);
		expect(hidden.linkClasses).toEqual(
			expect.arrayContaining(['modula-simple-link', 'modula-no-follow'])
		);

		const camel = getItemTileViewModel(
			rawItem({ toggleLightbox: '1' }),
			baseConfig(),
			{ renderLinks: true }
		);
		expect(camel.isSimpleLink).toBe(true);
		expect(camel.linkClasses).toContain('modula-simple-link');

		const shown = getItemTileViewModel(
			rawItem({ togglelightbox: 0 }),
			baseConfig(),
			{ renderLinks: true }
		);
		expect(shown.isSimpleLink).toBe(false);
		expect(shown.linkClasses).not.toContain('modula-simple-link');
		expect(shown.linkClasses).not.toContain('modula-no-follow');
	});

	it('strip-oriented options expose media, link, and socials without fillSlot', async () => {
		const { getItemTileViewModel } = await import('./galleryItemViewModel');

		const vm = getItemTileViewModel(
			rawItem({
				src: '',
				thumbnail: '',
				url: '',
				full: 'https://example.com/a-full-only.jpg',
			}),
			baseConfig({ type: 'showcase' }),
			{ renderLinks: true, fillSlot: false }
		);

		expect(vm).not.toBeNull();
		expect(vm.fillSlot).toBe(false);
		expect(vm.imageSrc).toBe('https://example.com/a-full-only.jpg');
		expect(vm.showLink).toBe(true);
		expect(vm.isSimpleLink).toBe(false);
		expect(vm.linkHref).toBeTruthy();
		expect(vm.linkClasses).toEqual(
			expect.arrayContaining(['modula-item-link', 'tile-inner'])
		);
		expect(vm.linkAttrs['data-image-id']).toBe('42');
		expect(vm.item.hideSocials).toBe(false);
		expect(vm.item.socials.length).toBeGreaterThan(0);
		expect(vm.itemAttrs.className).toEqual(
			expect.stringContaining('modula-item')
		);

		/*
		 * Visitor: Direct / Go to URL still render a navigable simple link.
		 * Settings-editor preview hosts pass renderLinks: false for every lightbox
		 * mode so tile click opens Image edit instead of navigating away.
		 */
		const visitorExternal = getItemTileViewModel(
			rawItem({ link: 'https://example.com/out' }),
			baseConfig({ type: 'showcase', lightbox: 'external-url' }),
			{ renderLinks: true, fillSlot: false }
		);
		expect(visitorExternal.showLink).toBe(true);
		expect(visitorExternal.isSimpleLink).toBe(true);
		expect(visitorExternal.linkHref).toBe('https://example.com/out');

		const previewExternal = getItemTileViewModel(
			rawItem({ link: 'https://example.com/out' }),
			baseConfig({ type: 'showcase', lightbox: 'external-url' }),
			{ renderLinks: false, fillSlot: false }
		);
		expect(previewExternal.showLink).toBe(false);

		const previewDirect = getItemTileViewModel(
			rawItem({ url: 'https://example.com/a-full.jpg' }),
			baseConfig({ type: 'showcase', lightbox: 'direct' }),
			{ renderLinks: false, fillSlot: false }
		);
		expect(previewDirect.showLink).toBe(false);

		const previewAttachment = getItemTileViewModel(
			rawItem({ link: 'https://example.com/attachment/42' }),
			baseConfig({ type: 'showcase', lightbox: 'attachment-page' }),
			{ renderLinks: false, fillSlot: false }
		);
		expect(previewAttachment.showLink).toBe(false);

		const visitorHybrid = getItemTileViewModel(
			rawItem({ link: 'https://example.com/out' }),
			baseConfig({ lightbox: 'lightbox-prefer-url' }),
			{ renderLinks: true }
		);
		expect(visitorHybrid.showLink).toBe(true);
		expect(visitorHybrid.isSimpleLink).toBe(true);
		expect(visitorHybrid.linkHref).toBe('https://example.com/out');
		expect(visitorHybrid.linkClasses).toContain('modula-simple-link');

		const visitorHybridNoUrl = getItemTileViewModel(
			rawItem({ url: 'https://example.com/a-full.jpg' }),
			baseConfig({ lightbox: 'lightbox-prefer-url' }),
			{ renderLinks: true }
		);
		expect(visitorHybridNoUrl.isSimpleLink).toBe(false);
		expect(visitorHybridNoUrl.linkClasses).not.toContain(
			'modula-simple-link'
		);

		const visitorFancyboxWithUrl = getItemTileViewModel(
			rawItem({
				link: 'https://example.com/out',
				target: '1',
			}),
			baseConfig({ lightbox: 'fancybox' }),
			{ renderLinks: true }
		);
		expect(visitorFancyboxWithUrl.showLink).toBe(true);
		expect(visitorFancyboxWithUrl.isSimpleLink).toBe(false);
		expect(visitorFancyboxWithUrl.linkClasses).not.toContain(
			'modula-simple-link'
		);
		expect(visitorFancyboxWithUrl.linkAttrs['data-modula-item-url']).toBe(
			'https://example.com/out'
		);
		expect(
			visitorFancyboxWithUrl.linkAttrs['data-modula-item-url-target']
		).toBe('_blank');

		const visitorFancyboxFollow = getItemTileViewModel(
			rawItem({ url: 'https://example.com/a-full.jpg' }),
			baseConfig({ lightbox: 'fancybox' }),
			{ renderLinks: true }
		);
		expect(visitorFancyboxFollow.isSimpleLink).toBe(false);
		expect(visitorFancyboxFollow.linkClasses).not.toContain(
			'modula-simple-link'
		);

		const visitorVideoLoop = getItemTileViewModel(
			rawItem({
				video_url: 'https://cdn.example.com/clip.mp4',
				loop_video: '1',
			}),
			baseConfig({
				lightbox: 'fancybox',
				video: { loopVideos: false, autoplayVideos: true },
			}),
			{ renderLinks: true }
		);
		expect(visitorVideoLoop.linkAttrs['data-video-url']).toBe(
			'https://cdn.example.com/clip.mp4'
		);
		expect(visitorVideoLoop.linkAttrs['data-loop']).toBe('1');
		expect(visitorVideoLoop.linkAttrs['data-autolight']).toBe('1');
	});

	describe('measured sizes follow the rendered image box', () => {
		/**
		 * @param {Object} itemOverrides   Raw item overrides.
		 * @param {Object} configOverrides Gallery config overrides.
		 * @param {Object} options         View model options.
		 * @return {Promise<string|undefined>} The img `sizes` attribute.
		 */
		async function measuredSizes(itemOverrides, configOverrides, options) {
			const { getGalleryItemViewModel } = await import(
				'./galleryItemViewModel'
			);
			const vm = getGalleryItemViewModel(
				rawItem({
					imgAttributes: { width: 1500, height: 1000 },
					...itemOverrides,
				}),
				baseConfig({ lazyLoad: 0, ...configOverrides }),
				options
			);
			return vm.imgAttrs.sizes;
		}

		it('cover: a landscape photo in a tall tile declares its overflow width', async () => {
			expect(
				await measuredSizes(
					{},
					{},
					{ fillSlot: true, slotWidth: 300, slotHeight: 500 }
				)
			).toBe('750px');
		});

		it('legacy placement: declares the width that overflows the tile', async () => {
			expect(
				await measuredSizes({}, {}, { slotWidth: 300, slotHeight: 500 })
			).toBe('750px');
		});

		it('focal crop: declares the zoomed image width', async () => {
			expect(
				await measuredSizes(
					{
						imgAttributes: { width: 1200, height: 900 },
						focal_crop_x: 0.25,
						focal_crop_y: 0.25,
						focal_crop_w: 0.5,
						focal_crop_h: 0.5,
					},
					{},
					{ fillSlot: true, slotWidth: 300, slotHeight: 225 }
				)
			).toBe('600px');
		});

		it('contain: keeps the slot width', async () => {
			expect(
				await measuredSizes(
					{},
					{ type: 'fit-grid' },
					{ fillSlot: true, slotWidth: 300, slotHeight: 500 }
				)
			).toBe('300px');
		});

		it('focal point: covers the tile like object-fit cover', async () => {
			expect(
				await measuredSizes(
					{ focal_x: 0.3, focal_y: 0.5 },
					{},
					{ fillSlot: true, slotWidth: 300, slotHeight: 500 }
				)
			).toBe('750px');
		});

		it('focal crop without source dimensions spans the crop over the tile', async () => {
			expect(
				await measuredSizes(
					{
						imgAttributes: {},
						focal_crop_x: 0.25,
						focal_crop_y: 0.25,
						focal_crop_w: 0.5,
						focal_crop_h: 0.5,
					},
					{},
					{ fillSlot: true, slotWidth: 300, slotHeight: 225 }
				)
			).toBe('600px');
		});

		it('below-image caption in natural flow keeps the slot width', async () => {
			expect(
				await measuredSizes(
					{},
					{ type: 'grid', contentPlacement: 'below-image' },
					{ slotWidth: 300, slotHeight: 500 }
				)
			).toBe('300px');
		});

		it('a tile without a measured height keeps the slot width', async () => {
			expect(
				await measuredSizes({}, { type: 'grid' }, { slotWidth: 300 })
			).toBe('300px');
		});

		it('missing intrinsic dimensions keep the slot width', async () => {
			expect(
				await measuredSizes(
					{ imgAttributes: {} },
					{},
					{ fillSlot: true, slotWidth: 300, slotHeight: 500 }
				)
			).toBe('300px');
		});

		it('a tile wider than the photo keeps the slot width', async () => {
			expect(
				await measuredSizes(
					{},
					{},
					{ fillSlot: true, slotWidth: 600, slotHeight: 200 }
				)
			).toBe('600px');
		});

		it('lazy still wins over the estimate only when no slot is measured', async () => {
			expect(
				await measuredSizes({}, { lazyLoad: 1 }, { fillSlot: true })
			).toBe('auto');
		});
	});
});
