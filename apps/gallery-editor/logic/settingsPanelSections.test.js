/**
 * Seam: the settings panel's sections (editor redesign ticket 08) on the real
 * generated navigation. A section's reset covers the fields the drill-row
 * reset covered, and its open state is kept per section.
 *
 * @jest-environment node
 */

// The reset write path imports the preview bundle (JSX), which Node cannot
// load; nothing here writes.
jest.mock('gallery-shared/preview', () => ({}));

import {
	findHeadlessDependents,
	hostRowReset,
	isSingleRowDependents,
} from 'editor-shell/logic';
import { SETTINGS_EDITOR_CATEGORIES } from '../constants/editorStructure';
import {
	buildSectionKey,
	collectSectionResetFields,
	countShownSectionContent,
	groupSectionItems,
	isSectionLocked,
	isSectionOpen,
	sectionReset,
} from './settingsPanelSections';

/**
 * @param {string} key Category, submenu id and drill ids, joined by `/`.
 * @return {Object} The drill at `key`.
 */
function findSection(key) {
	const [categoryName, ...ids] = key.split('/');
	const category = SETTINGS_EDITOR_CATEGORIES.find(
		(c) => c.name === categoryName
	);
	let entries = category.hubSections;
	let found = null;
	for (const id of ids) {
		found = entries.find((entry) => entry.id === id);
		entries = found.items || [];
	}
	return found;
}

describe('section reset', () => {
	it('resets every setting of the section, nested sections included', () => {
		const paths = collectSectionResetFields(
			findSection('lightbox/more/links'),
			{}
		).map(({ path }) => path);

		expect(paths).toEqual([
			'lightbox.animationEffect',
			'lightbox.showAll',
			'lightbox.openFullscreen',
			'lightbox.toolbar',
			'lightbox.close',
			'lightbox.thumbs',
			'lightbox.download',
			'lightbox.zoom',
			'lightbox.share',
			'lightbox.infobar',
			'lightbox.enableFullscreen',
			'lightbox.downloadAllButton',
			'comments.toggleComments',
			'lightbox.doubleClick',
			'lightbox.clickSlide',
			'zoom.zoomOnHover',
		]);
	});

	it('leaves out headings, which store nothing', () => {
		const paths = collectSectionResetFields(
			findSection('interaction/hub/download'),
			{}
		).map(({ path }) => path);

		expect(paths).toEqual([
			'download.downloadGalleryButton',
			'download.downloadAllGalleryButton',
			'download.downloadAllLabel',
			'download.downloadAllPosition',
			'download.downloadAllHposition',
			'download.downloadAllColor',
			'download.downloadAllBackgroundColor',
			'download.downloadAllGalleryButtonIcon',
			'download.downloadAllGalleryIconColor',
			'download.customZipName',
			'download.downloadImageSizes',
		]);
	});
});

describe('section open state', () => {
	const links = findSection('lightbox/more/links');
	const linksKey = buildSectionKey(
		buildSectionKey('lightbox', { id: 'more' }),
		links
	);

	it('keys a section by its category and the ids above it', () => {
		expect(linksKey).toBe('lightbox/more/links');
	});

	it('starts a "More settings" section closed', () => {
		expect(isSectionOpen({}, linksKey, links)).toBe(false);
	});

	it('starts the settings nested under a field open', () => {
		const buttons = findSection('lightbox/more/links/buttons');

		expect(isSectionOpen({}, `${linksKey}/buttons`, buttons)).toBe(true);
	});

	it('keeps what the user chose', () => {
		expect(isSectionOpen({ [linksKey]: true }, linksKey, links)).toBe(true);
		expect(
			isSectionOpen(
				{ 'interaction/hub/download/gallery-button': false },
				'interaction/hub/download/gallery-button',
				findSection('interaction/hub/download/gallery-button')
			)
		).toBe(false);
	});

	it('starts pagination closed: opening it switches the preview', () => {
		expect(
			isSectionOpen(
				{},
				'layout/hub/pagination',
				findSection('layout/hub/pagination')
			)
		).toBe(false);
	});
});

describe('section entries', () => {
	const layoutHub = findSection('layout/hub');

	/**
	 * @param {Object} values Grouped form values.
	 * @return {string[]} Paths of the field runs, in order.
	 */
	function fieldPathsShown(values) {
		return groupSectionItems(layoutHub.items, values).flatMap((block) =>
			block.kind === 'fields' ? block.paths : []
		);
	}

	it('follows the navigation’s own conditions on a field', () => {
		expect(fieldPathsShown({ general: { type: 'grid' } })).toContain(
			'responsive.enableResponsive'
		);
		expect(
			fieldPathsShown({ general: { type: 'freeform' } })
		).not.toContain('responsive.enableResponsive');
	});

	/**
	 * @param {Object} values Grouped form values.
	 * @return {Array<string|string[]>} Field runs as path lists, sections as ids.
	 */
	function layoutHubBlocks(values) {
		return groupSectionItems(layoutHub.items, values).map((block) =>
			block.kind === 'fields' ? block.paths : block.entry.id
		);
	}

	it('ends a field run at a nested section, which follows its host field', () => {
		const blocks = layoutHubBlocks({
			general: { type: 'slider' },
			slider: { arrows: true },
		});
		const arrowsAt = blocks.indexOf('arrows');

		expect(arrowsAt).toBeGreaterThan(0);
		expect(blocks[arrowsAt - 1].at(-1)).toBe('slider.arrows');
		expect(blocks[arrowsAt + 1][0]).toBe('slider.dots');
	});

	it('leaves out a nested section while its host field is off', () => {
		expect(
			layoutHubBlocks({
				general: { type: 'slider' },
				slider: { arrows: false },
			})
		).not.toContain('arrows');
	});
});

describe('section lock (PRO pill)', () => {
	const exif = findSection('lightbox/more/exif');

	it('locks a section whose feature Lite does not have', () => {
		expect(isSectionLocked(exif, { isPro: false })).toBe(true);
	});

	it('locks it in Pro while the extension is not usable', () => {
		expect(
			isSectionLocked(exif, {
				isPro: true,
				extensionEntitlements: {
					'modula-exif': { available: true, enabled: false },
				},
			})
		).toBe(true);
	});

	it('unlocks it once the extension is enabled', () => {
		expect(
			isSectionLocked(exif, {
				isPro: true,
				extensionEntitlements: {
					'modula-exif': { available: true, enabled: true },
				},
			})
		).toBe(false);
	});

	it('never locks a section without an upsell', () => {
		expect(
			isSectionLocked(findSection('lightbox/more/links'), {
				isPro: false,
			})
		).toBe(false);
	});
});

describe('headless dependents boxes', () => {
	/**
	 * @param {Object[]} entries
	 * @param {string}   parentKey
	 * @return {string[]} Keys of the headless drills under `entries`.
	 */
	function headlessKeys(entries, parentKey) {
		return entries.flatMap((entry) => {
			if (!entry?.id) {
				return [];
			}
			const key = buildSectionKey(parentKey, entry);
			const own = entry.headless === true ? [key] : [];
			return own.concat(headlessKeys(entry.items || [], key));
		});
	}

	it('are the boxes whose title only repeats their toggle (canvas)', () => {
		const keys = SETTINGS_EDITOR_CATEGORIES.flatMap((category) =>
			headlessKeys(category.hubSections, category.name)
		);

		expect(keys.sort()).toEqual(
			[
				'layout/hub/slider-autoplay',
				'layout/hub/thumbnails',
				'layout/hub/showcase-autoplay',
				'layout/hub/captions/title-style',
				'layout/hub/captions/caption-style',
				'lightbox/hub/lightbox-options/zoom',
				'lightbox/hub/lightbox-options/slideshow',
				'lightbox/hub/lightbox-options/thumbnail-strip',
				'lightbox/more/links/buttons',
				'lightbox/more/exif/exif-details',
				'filters/hub/filter-bar',
				'filters/hub/filter-bar/collapse',
				'interaction/hub/download',
				'interaction/hub/comments',
				'interaction/share/social',
				'protection/hub/password',
				'protection/hub/watermark',
				'proofing/hub/proofing-options',
				'video/hub/play-icon',
				'video/hub/preview',
			].sort()
		);
	});

	it('stay open, whatever was stored', () => {
		const download = findSection('interaction/hub/download');

		expect(
			isSectionOpen(
				{ 'interaction/hub/download': false },
				'interaction/hub/download',
				download
			)
		).toBe(true);
	});

	it('are found by their host field', () => {
		const byHost = findHeadlessDependents(
			findSection('interaction/hub').items
		);

		expect([...byHost.keys()]).toEqual([
			'download.enableDownload',
			'comments.commentStatus',
		]);
		expect(byHost.get('download.enableDownload').id).toBe('download');
	});

	it('hang the Sharing box under Enable sharing (editor-qa ticket 13)', () => {
		const byHost = findHeadlessDependents(
			findSection('interaction/share').items
		);

		expect([...byHost.keys()]).toEqual(['social.enableSocial']);
		expect(byHost.get('social.enableSocial').id).toBe('social');
	});
});

describe('host row reset', () => {
	const fields = collectSectionResetFields(
		findSection('interaction/hub/comments'),
		{}
	);

	it('shows while only a dependent setting differs from its default', () => {
		const dependents = sectionReset(fields, {
			comments: { startCollapsed: true },
		});

		expect(dependents.isDirty).toBe(true);
		expect(
			hostRowReset({ isDirty: false, reset() {} }, dependents)
		).toEqual(expect.objectContaining({ isDirty: true }));
	});

	it('stays hidden while the host and its dependents are at default', () => {
		const dependents = sectionReset(fields, {});

		expect(
			hostRowReset({ isDirty: false, reset() {} }, dependents).isDirty
		).toBe(false);
	});

	it('resets the host, then its dependents', () => {
		const calls = [];
		const reset = hostRowReset(
			{ isDirty: true, reset: () => calls.push('host') },
			{ isDirty: true, reset: () => calls.push('dependents') }
		);

		reset.reset();

		expect(calls).toEqual(['host', 'dependents']);
	});

	it('is the field’s own reset when it hosts no headless box', () => {
		const own = { isDirty: true, reset() {} };

		expect(hostRowReset(own, undefined)).toBe(own);
	});
});

describe('dependents drawn as one ↳ row (ticket 77)', () => {
	// Pro with Image Guardian enabled: Lite hides some of these rows, and
	// the rows read the editor config from `window`.
	const previousWindow = global.window;
	beforeAll(() => {
		global.window = {
			modulaSettingsEditor: {
				isPro: true,
				extensionEntitlements: {
					'modula-image-guardian': { available: true, enabled: true },
				},
			},
		};
	});
	afterAll(() => {
		global.window = previousWindow;
	});

	/**
	 * @param {string} key    Category, submenu id and drill ids, joined by `/`.
	 * @param {Object} values Grouped form values.
	 * @return {boolean} Whether the section draws as one ↳ row.
	 */
	const drawsAsOneRow = (key, values) => {
		const section = findSection(key);
		return isSingleRowDependents(section, () =>
			countShownSectionContent(section, values)
		);
	};
	const slider = { type: 'slider' };

	it.each([
		['layout/hub/arrows', { general: slider, slider: { arrows: true } }],
		['layout/hub/peek', { general: slider, slider: { centerMode: true } }],
		[
			'layout/hub/prints',
			{ general: { type: 'polaroid' }, polaroid: { uniformSize: true } },
		],
		[
			'layout/hub/overlay',
			{
				general: { type: 'parallax-masonry' },
				layout: { parallaxOverlayEnabled: true },
			},
		],
		[
			'layout/hub/captions/bubble',
			{ captions: { compactCaptionPopover: true } },
		],
		[
			'lightbox/hub/lightbox-options/thumbnail-strip',
			{ lightbox: { showThumbnails: true } },
		],
		[
			'filters/hub/filter-bar/collapse',
			{ filters: { enableCollapsibleFilters: true } },
		],
		[
			'protection/hub/guardian/guardian-message',
			{ protection: { protection: true } },
		],
	])('draws %s as one row', (key, values) => {
		expect(drawsAsOneRow(key, values)).toBe(true);
	});

	// Not in the ticket's list, but the same canvas rule: one field each.
	it.each([
		[
			'layout/hub/showcase-autoplay',
			{ general: { type: 'showcase' }, showcase: { autoplay: true } },
		],
		[
			'layout/hub/captions/gallery-title',
			{ captions: { hideGalleryTitle: false } },
		],
	])('draws the other one-field kid %s as one row', (key, values) => {
		expect(drawsAsOneRow(key, values)).toBe(true);
	});

	it('keeps the box of a two-row kid (Photo links › Link)', () => {
		expect(
			drawsAsOneRow('lightbox/more/deeplink/deeplink-link', {
				deeplink: { modulaDeeplink: true },
			})
		).toBe(false);
	});

	it('keeps the box of a headless kid with two rows (slider Autoplay)', () => {
		expect(
			drawsAsOneRow('layout/hub/slider-autoplay', {
				general: { type: 'slider' },
				slider: { autoplay: true },
			})
		).toBe(false);
	});
});
