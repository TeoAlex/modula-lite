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

		const direct = getItemTileViewModel(
			rawItem({ link: 'https://example.com/out' }),
			baseConfig({ type: 'showcase', lightbox: 'external-url' }),
			{ renderLinks: true, fillSlot: false, forceLinkNewTab: true }
		);
		expect(direct.isSimpleLink).toBe(true);
		expect(direct.linkAttrs.target).toBe('_blank');
		expect(direct.linkAttrs.rel).toBe('noopener noreferrer');
	});
});
