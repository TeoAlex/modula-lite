/**
 * Seam: Setting search (editor redesign ticket 09) on the real generated
 * navigation. Every setting the panel renders is findable, results follow the
 * gallery type, and matching follows the command palette's rule.
 *
 * @jest-environment node
 */

// The panel helpers import the preview bundle (JSX), which Node cannot load.
jest.mock('gallery-shared/preview', () => ({}));

import { SETTINGS_EDITOR_CATEGORIES } from '../constants/editorStructure';
import { getEnrichedFieldByGroupedPath } from '../data/formSchema';
import { setGalleryPreviewReduxStore } from '../utils/previewReduxStoreRef';
import { isCategoryVisible } from './categoryVisibility';
import {
	isHubHeadingField,
	shouldRenderHubSection,
} from './hubSectionVisibility';
import {
	groupSectionItems,
	isMoreSettingsSubmenu,
	isSectionLocked,
} from './settingsPanelSections';
import { getGroupedPathsForHubDrillSection } from '../utils/getGroupedPathsForHubDrillSection';
import { getNestedStackRows } from '../utils/getNestedStackRows';
import { ZOOM_ON_HOVER_ANCHOR, displayRowFields } from './settingAnchor';
import {
	buildSettingSearchIndex,
	listShownSettings,
	matchSettings,
} from './settingSearch';

const LITE = {};
const PRO = { isPro: true };

/**
 * The anchors the panel renders with every section open, walked the way
 * `SettingsPanelBody` and `SettingsPanelItems` render.
 *
 * @param {Record<string, Record<string, unknown>>} values
 * @param {Object}                                  editor
 * @return {Set<string>} `category:anchor`.
 */
function renderedAnchors(values, editor) {
	const out = new Set();

	const walk = (categoryName, items, upsellPath) => {
		for (const block of groupSectionItems(items, values)) {
			if (block.kind === 'fields') {
				const { rows } = getNestedStackRows(
					{
						groupedPaths: block.paths,
						nestedUpsellGroupedPath: upsellPath,
					},
					values
				);
				rows.flatMap(displayRowFields)
					.filter((field) => !isHubHeadingField(field))
					.forEach((field) =>
						out.add(`${categoryName}:${field.groupedPath}`)
					);
				continue;
			}
			const { entry } = block;
			if (entry.type === 'zoomOnHoverToggle') {
				out.add(`${categoryName}:${ZOOM_ON_HOVER_ANCHOR}`);
			}
			if (entry.type !== 'drill') {
				continue;
			}
			const sectionUpsell = entry.nestedUpsellGroupedPath || '';
			if (sectionUpsell !== '' && isSectionLocked(entry, editor)) {
				out.add(`${categoryName}:${sectionUpsell}`);
			}
			const sectionItems = Array.isArray(entry.items)
				? entry.items
				: getGroupedPathsForHubDrillSection(entry, values).map(
						(groupedPath) => ({ type: 'field', groupedPath })
					);
			walk(categoryName, sectionItems, sectionUpsell);
		}
	};

	for (const category of SETTINGS_EDITOR_CATEGORIES) {
		if (!isCategoryVisible(category, values)) {
			continue;
		}
		for (const submenu of category.hubSections) {
			if (submenu?.type !== 'submenu' || !Array.isArray(submenu.items)) {
				continue;
			}
			if (!shouldRenderHubSection(submenu, values)) {
				continue;
			}
			// "More settings" renders its sections only.
			const items = isMoreSettingsSubmenu(submenu)
				? submenu.items.filter((item) => item?.type === 'drill')
				: submenu.items;
			walk(category.name, items, '');
		}
	}
	return out;
}

/**
 * @param {ReturnType<typeof listShownSettings>} shown
 * @return {Set<string>} `category:anchor`.
 */
function shownAnchors(shown) {
	return new Set(shown.map((s) => `${s.categoryName}:${s.anchor}`));
}

const index = buildSettingSearchIndex(SETTINGS_EDITOR_CATEGORIES);

/**
 * @param {Object}   editor
 * @param {Function} run
 * @return {*} What `run` returns, with `editor` as the global editor config.
 */
function withEditor(editor, run) {
	global.window = { modulaSettingsEditor: editor };
	try {
		return run();
	} finally {
		delete global.window;
	}
}

/**
 * @param {string} query
 * @param {Object} [values]
 * @param {Object} [editor]
 * @return {Object[]} Results for the query.
 */
function find(query, values = {}, editor = LITE) {
	return withEditor(editor, () =>
		matchSettings(listShownSettings(index, values, editor), query)
	);
}

describe('index', () => {
	const states = [
		['the default gallery', {}],
		['a slider', { general: { type: 'slider' } }],
		['a video gallery', { general: { type: 'video' } }],
		['a custom grid', { general: { type: 'custom-grid' } }],
		[
			'a gallery with its toggles on',
			{
				lightbox: { lightbox: 'fancybox' },
				pagination: { enablePagination: '1' },
				watermark: { enableWatermark: '1' },
			},
		],
	];

	describe.each([
		['Lite', LITE],
		['Pro', PRO],
	])('%s', (_plan, editor) => {
		it.each(states)(
			'finds every setting the panel renders for %s',
			(_name, values) => {
				withEditor(editor, () => {
					expect(
						shownAnchors(listShownSettings(index, values, editor))
					).toEqual(renderedAnchors(values, editor));
				});
			}
		);
	});

	it('follows the gallery type', () => {
		const arrows = (values) =>
			find('prev next arrows', values).map((r) => r.id);

		expect(arrows({})).toEqual(['lightbox:lightbox.showNavigation']);
		// Sliders have no lightbox; their own arrows live under Layout.
		expect(arrows({ general: { type: 'slider' } })).toEqual([
			'layout:slider.arrows',
		]);
	});

	// An action whose button repeats its label shows the button alone
	// (tickets 45, 46); search reads the field label.
	// Values make each row visible; Remove watermark shows with Watermark off.
	it.each([
		[
			'remove watermark',
			'watermark.watermarkRemoveWatermark',
			{},
			'Protect',
		],
		[
			'watermark images',
			'watermark.watermarkApplyToExistingImages',
			{ watermark: { enableWatermark: '1' } },
			'Protect › Watermark',
		],
		[
			'manage photos',
			'instagram.managePhotos',
			{ general: { type: 'instagram' } },
			'Instagram',
		],
	])('finds "%s", drawn as its button only', (query, path, values, where) => {
		expect(getEnrichedFieldByGroupedPath(path).field).toEqual(
			expect.objectContaining({ editorHideRowLabel: true })
		);
		// Label matches come first; descriptions may match other settings.
		expect(find(query, values, PRO)[0]).toEqual(
			expect.objectContaining({ anchor: path, where })
		);
	});

	it('finds no Zoom on hover or Loading effects: owners only select Motion presets (Motion ticket 05)', () => {
		expect(find('zoom on hover')).toEqual([]);
		expect(
			find('loading').filter(({ anchor }) =>
				anchor.startsWith('loadingEffects.')
			)
		).toEqual([]);
	});

	it('finds no reduced-motion setting: visitors who ask for less motion always get none (Motion ticket 05)', () => {
		expect(
			find('ask for less').filter(
				({ anchor }) => anchor === 'interaction.respectReducedMotion'
			)
		).toEqual([]);
	});

	it.each([
		['entrance', 'motion.entrance'],
		['speed', 'motion.speed'],
		['hover', 'motion.hover'],
		['animate on phones', 'motion.phones'],
	])('finds "%s" in the Motion tab', (query, path) => {
		expect(find(query)).toContainEqual(
			expect.objectContaining({ anchor: path, where: 'Motion' })
		);
	});

	it('leaves out the Hover menu where the gallery type hides it', () => {
		const anchors = (type) =>
			find('hover', { general: { type } }).map((r) => r.anchor);

		expect(anchors('grid')).toContain('motion.hover');
		expect(anchors('story')).not.toContain('motion.hover');
	});

	it('finds the Entrance of a Video gallery, which has no hover rows', () => {
		const video = { general: { type: 'video' } };

		expect(find('entrance', video)).toContainEqual(
			expect.objectContaining({ anchor: 'motion.entrance' })
		);
		expect(find('darken on hover', video)).toEqual([]);
	});

	it('finds the layout motion only for its gallery type', () => {
		expect(
			find('widen on hover', { general: { type: 'justified-grid' } })
		).toEqual([
			expect.objectContaining({
				anchor: 'motion.widen',
				where: 'Motion › More settings › This layout',
			}),
		]);
		expect(find('widen on hover', { general: { type: 'grid' } })).toEqual(
			[]
		);
	});

	it('finds Cursor under Change the cursor only while it is on (editor-qa 2026-10-29, ticket 14)', () => {
		const cursorRows = (hover) =>
			find('cursor', { general: { type: 'grid' }, hover }).filter(
				({ anchor }) =>
					anchor === 'hover.cursor' || anchor === 'hover.uploadCursor'
			);

		expect(cursorRows({ changeCursor: true, cursor: 'custom' })).toEqual([
			expect.objectContaining({
				anchor: 'hover.cursor',
				where: 'Motion › More settings › Cursor options',
			}),
			expect.objectContaining({
				anchor: 'hover.uploadCursor',
				where: 'Motion › More settings › Cursor options',
			}),
		]);
		expect(cursorRows({ changeCursor: false, cursor: 'custom' })).toEqual(
			[]
		);
	});

	it('does not find Widen on hover while captions sit below the image', () => {
		expect(
			find('widen on hover', {
				general: { type: 'justified-grid' },
				captions: { contentPlacement: 'below-image' },
			})
		).toEqual([]);
	});

	it('finds no Active photo position for a one-photo Showcase: a lone photo is always centred (editor-qa 2026-10-29, ticket 28)', () => {
		setGalleryPreviewReduxStore({
			getState: () => ({ items: { items: [{ id: 1, type: 'image' }] } }),
			subscribe: () => () => {},
		});
		try {
			const anchors = find('photo position', {
				general: { type: 'showcase' },
				showcase: { centerBias: 'left' },
			}).map((r) => r.anchor);
			expect(anchors).not.toContain('showcase.centerBias');
			expect(
				getEnrichedFieldByGroupedPath('showcase.centerBias')
			).toBeNull();
		} finally {
			setGalleryPreviewReduxStore(null);
		}
	});
});

describe('Creative tile engine (creative-grid-jetpack ticket 03)', () => {
	it('finds Tile engine for a Creative gallery and not for a grid', () => {
		const creative = find('tile engine', {
			general: { type: 'creative-gallery' },
		}).map((r) => r.anchor);
		expect(creative).toContain('general.creativeEngine');
		expect(
			find('tile engine', { general: { type: 'grid' } }).map(
				(r) => r.anchor
			)
		).not.toContain('general.creativeEngine');
	});

	it('finds Minimum height on Classic tiles but not on Mosaic', () => {
		expect(
			find('minimum height', {
				general: { type: 'creative-gallery' },
			}).map((r) => r.anchor)
		).toContain('general.height');
		expect(
			find('minimum height', {
				general: { type: 'creative-gallery', creativeEngine: 'mosaic' },
			}).map((r) => r.anchor)
		).not.toContain('general.height');
	});
});

describe('locked settings', () => {
	it('finds a setting of a locked section, with its PRO pill', () => {
		expect(find('show shooting data')[0]).toEqual(
			expect.objectContaining({
				anchor: 'exif.enableExif',
				where: 'Lightbox › More settings › EXIF',
				sectionKeys: ['lightbox/more/exif'],
				locked: true,
			})
		);
	});

	it('is not locked once the plan includes it', () => {
		const editor = {
			isPro: true,
			extensionEntitlements: {
				'modula-exif': { available: true, enabled: true },
			},
		};
		const [exif] = find('show shooting data', {}, editor);

		expect(exif.locked).toBe(false);
	});
});

describe('matching', () => {
	it('matches every word, in any order and case', () => {
		const ids = find('ARROWS next').map((r) => r.id);

		expect(ids).toContain('lightbox:lightbox.showNavigation');
	});

	it('lists label matches before description matches', () => {
		const results = find('images');
		const labelHits = results.filter((r) =>
			r.label.toLowerCase().includes('images')
		);

		expect(results.slice(0, labelHits.length)).toEqual(labelHits);
		expect(results.length).toBeGreaterThan(labelHits.length);
	});

	it('shows a per-device row once, under the row title', () => {
		const gutter = find('spacing');

		expect(gutter).toEqual([
			expect.objectContaining({
				label: 'Spacing',
				anchor: 'layout.gutter',
				where: 'Layout',
			}),
		]);
	});

	it('gives the sections to open, outermost first', () => {
		const values = { lightbox: { lightbox: 'fancybox', toolbar: '1' } };
		const close = withEditor(PRO, () =>
			listShownSettings(index, values, PRO).find(
				(r) => r.anchor === 'lightbox.close'
			)
		);

		expect(close.sectionKeys).toEqual([
			'lightbox/more/links',
			'lightbox/more/links/buttons',
		]);
	});

	it('finds nothing for a blank or unknown query', () => {
		expect(find('   ')).toEqual([]);
		expect(find('no such setting xyz')).toEqual([]);
	});
});
