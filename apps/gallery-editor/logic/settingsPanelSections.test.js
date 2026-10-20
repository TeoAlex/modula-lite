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

import { SETTINGS_EDITOR_CATEGORIES } from '../constants/editorStructure';
import {
	buildSectionKey,
	collectSectionResetFields,
	groupSectionItems,
	isSectionLocked,
	isSectionOpen,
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
				{ 'lightbox/more/links/buttons': false },
				'lightbox/more/links/buttons',
				findSection('lightbox/more/links/buttons')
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
