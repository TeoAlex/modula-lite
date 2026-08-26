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
