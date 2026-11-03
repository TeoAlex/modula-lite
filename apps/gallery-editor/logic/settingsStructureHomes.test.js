/**
 * Seam: the generated settings editor structure (canvas regrouping, editor
 * redesign ticket 07). Every stored setting that had a home before the
 * regrouping has exactly one home after it, and extension settings land in
 * the category and section the canvas gives them.
 *
 * @jest-environment node
 */

import typesSchema from '../generated/modula-settings-schema-v2.json';
import { SETTINGS_EDITOR_CATEGORIES } from '../constants/editorStructure';
import { getEnrichedFieldByGroupedPath } from '../data/formSchema';
import { getGroupedPathsForHubDrillSection } from '../utils/getGroupedPathsForHubDrillSection';
import { evaluateWhen } from './fieldVisibility';
import { collectSettingHomes } from './settingsStructureHomes';
import {
	SETTING_KEYS_WITH_HOME_BEFORE_REGROUPING,
	SETTING_KEYS_WITHOUT_HOME,
} from './settingsHomesBeforeRegrouping';

const storedPaths = new Set(
	Object.entries(typesSchema.settings).flatMap(([group, fields]) =>
		Object.keys(fields).map((key) => `${group}.${key}`)
	)
);

const homes = collectSettingHomes(SETTINGS_EDITOR_CATEGORIES, {
	getDrillPaths: (drill) => getGroupedPathsForHubDrillSection(drill, {}),
	isStoredPath: (path) => storedPaths.has(path),
});

/**
 * @param {string} path
 * @return {string} The single home of `path`, or '' when it has none or several.
 */
function onlyHome(path) {
	const found = homes.get(path);
	return found && found.size === 1 ? [...found][0] : '';
}

/**
 * Settings placed twice, once on each side of a gallery-type split; no other
 * setting may have a second home. Video galleries have no hover preview, so
 * their "Start playing by itself" row sits in the hub, while other types nest
 * it under Preview on hover (editor redesign ticket 70). A test below checks
 * that no gallery type shows both placements.
 *
 * @type {Record<string, { type: string, typeHome: string, otherHome: string }>}
 */
const TYPE_SPLIT_HOMES = {
	'video.autoplayThumbnail': {
		type: 'video',
		typeHome: 'video › hub',
		otherHome: 'video › hub › preview',
	},
};

const GALLERY_TYPES = typesSchema.settings.general.type.enum;

/**
 * @param {string} path
 * @return {boolean} Whether `path` has one home, or exactly the two homes of its type split.
 */
function hasExpectedHomes(path) {
	const split = TYPE_SPLIT_HOMES[path];
	if (!split) {
		return onlyHome(path) !== '';
	}
	const found = homes.get(path) ?? new Set();
	return (
		found.size === 2 &&
		found.has(split.typeHome) &&
		found.has(split.otherHome)
	);
}

/**
 * Each placement of a field with the `visibleWhen` of its category, sections
 * and entry, which all have to hold for the row to show.
 *
 * @param {string} path Grouped path.
 * @return {{ home: string, conditions: Object[] }[]} Placements.
 */
function placementsOf(path) {
	const found = [];
	const visit = (entries, chain, conditions) => {
		for (const entry of entries ?? []) {
			const own = entry?.visibleWhen
				? [...conditions, entry.visibleWhen]
				: conditions;
			if (entry?.type === 'field' && entry.groupedPath === path) {
				found.push({ home: chain.join(' › '), conditions: own });
				continue;
			}
			if (entry?.type === 'submenu' || entry?.type === 'drill') {
				visit(entry.items, [...chain, entry.id], own);
			}
		}
	};
	for (const category of SETTINGS_EDITOR_CATEGORIES) {
		visit(
			category.hubSections,
			[category.name],
			category.visibleWhen ? [category.visibleWhen] : []
		);
	}
	return found;
}

/**
 * @param {string}  path        Grouped path.
 * @param {string}  galleryType `general.type`.
 * @param {boolean} hostOn      Preview on hover (`video.previewVideo`).
 * @return {string[]} Homes whose placement the navigation shows.
 */
function shownHomes(path, galleryType, hostOn) {
	const values = {
		general: { type: galleryType },
		video: { previewVideo: hostOn },
	};
	return placementsOf(path)
		.filter(({ conditions }) =>
			conditions.every((when) => evaluateWhen(when, values))
		)
		.map(({ home }) => home);
}

/**
 * Every structure entry (submenus, drills, nested drills and fields).
 *
 * @param {Object[]} entries
 * @return {Object[]} Flattened entries.
 */
function flattenEntries(entries) {
	if (!Array.isArray(entries)) {
		return [];
	}
	return entries.flatMap((entry) => [entry, ...flattenEntries(entry?.items)]);
}

/**
 * @param {Object[]} entries Sibling entries.
 * @param {number}   i       Index of the entry to check.
 * @return {boolean} True when a `nestedUnder` drill does not follow its host field.
 */
function hostMismatch(entries, i) {
	const entry = entries[i];
	if (entry?.type !== 'drill' || !entry.nestedUnder) {
		return false;
	}
	const host = entries
		.slice(0, i)
		.reverse()
		.find((e) => e?.type === 'field');
	return host?.groupedPath !== entry.nestedUnder;
}

/** Every entry of every category, as `{ category, entry }`. */
const allEntries = SETTINGS_EDITOR_CATEGORIES.flatMap((category) =>
	flattenEntries(category.hubSections).map((entry) => ({
		category: category.name,
		entry,
	}))
);

/** Submenus and drills (sections), as `{ category, entry }`. */
const sectionEntries = allEntries.filter(
	({ entry }) => entry?.type === 'submenu' || entry?.type === 'drill'
);

describe('Settings structure homes after the canvas regrouping', () => {
	it('lists the canvas categories in rail order', () => {
		expect(SETTINGS_EDITOR_CATEGORIES.map((c) => c.name)).toEqual([
			'layout',
			'lightbox',
			'filters',
			'motion',
			'interaction',
			'protection',
			'instagram',
			'proofing',
			'video',
			'css',
		]);
	});

	it('gives every key that had a home before exactly one home', () => {
		// A key later unplaced on purpose sits on the documented no-home list.
		const misplaced = SETTING_KEYS_WITH_HOME_BEFORE_REGROUPING.filter(
			(path) =>
				!SETTING_KEYS_WITHOUT_HOME.includes(path) &&
				!hasExpectedHomes(path)
		).map((path) => [path, [...(homes.get(path) ?? [])]]);

		expect(misplaced).toEqual([]);
	});

	it.each(Object.entries(TYPE_SPLIT_HOMES))(
		'shows %s in one home per gallery type',
		(path, { type, typeHome, otherHome }) => {
			for (const galleryType of GALLERY_TYPES) {
				for (const hostOn of [true, false]) {
					const shown = shownHomes(path, galleryType, hostOn);
					if (galleryType === type) {
						expect(shown).toEqual([typeHome]);
					} else {
						expect(
							shown.filter((home) => home !== otherHome)
						).toEqual([]);
					}
				}
			}
		}
	);

	it('nests Start playing by itself under Preview on hover outside Video galleries', () => {
		const path = 'video.autoplayThumbnail';
		expect(shownHomes(path, 'creative-gallery', true)).toEqual([
			'video › hub › preview',
		]);
		expect(shownHomes(path, 'creative-gallery', false)).toEqual([]);
	});

	it('gives every other stored key a home too, so new and extension keys cannot be lost', () => {
		const homeless = [...storedPaths]
			.filter(
				(path) =>
					!homes.has(path) &&
					!SETTING_KEYS_WITHOUT_HOME.includes(path)
			)
			.sort();

		expect(homeless).toEqual([]);
	});

	it('places no loading effect: owners select Motion presets, Custom is not made in the editor (Motion ticket 05)', () => {
		const placed = [...homes.keys()].filter((path) =>
			path.startsWith('loadingEffects.')
		);

		expect(placed).toEqual([]);
	});

	it('only references paths the form schema knows', () => {
		const unknown = allEntries.flatMap(({ category, entry }) =>
			[
				entry.groupedPath,
				entry.nestedUnder,
				...(entry.groupedPaths ?? []),
				...(entry.prependGroupedPaths ?? []),
			]
				.filter((p) => typeof p === 'string')
				.filter((p) => !getEnrichedFieldByGroupedPath(p))
				.map((p) => `${category}: ${p}`)
		);
		expect(unknown).toEqual([]);
	});

	it('gives every section and drill an id', () => {
		const unnamed = sectionEntries
			.filter(
				({ entry }) => typeof entry.id !== 'string' || entry.id === ''
			)
			.map(({ category, entry }) => `${category}: ${entry.label ?? '?'}`);
		expect(unnamed).toEqual([]);
	});

	it('keeps section ids unique in their category', () => {
		// Type variants of one section repeat its id with the same label.
		const labelById = new Map();
		const clashes = [];
		for (const { category, entry } of sectionEntries) {
			const key = `${category}: ${entry.id}`;
			if (labelById.has(key) && labelById.get(key) !== entry.label) {
				clashes.push(key);
			}
			labelById.set(key, entry.label);
		}
		expect(clashes).toEqual([]);
	});

	it('nests dependent drills under a host field listed just before them', () => {
		const misnested = (entries, where) =>
			(entries ?? []).flatMap((entry, i) => [
				...(hostMismatch(entries, i) ? [`${where}: ${entry.id}`] : []),
				...misnested(entry?.items, where),
			]);
		const problems = SETTINGS_EDITOR_CATEGORIES.flatMap((category) =>
			misnested(category.hubSections, category.name)
		);
		expect(problems).toEqual([]);
	});

	it.each([
		['style.customCss', 'css › hub'],
		['style.borderRadius', 'layout › hub › style'],
		// Settings the canvas does not draw live in More settings (ticket 20).
		['video.maxHeight', 'layout › more › general'],
		['general.alignment', 'layout › more › general'],
		['slider.syncingNavImageCrop', 'layout › more › general'],
		['pagination.themeInheritControls', 'layout › more › general'],
		['zoom.zoomOnHover', 'lightbox › more › links'],
		['social.emailSubject', 'interaction › more › email'],
		[
			'passwordProtect.passwordProtectUsername',
			'protection › more › password-more',
		],
		[
			'watermark.watermarkMarginShare',
			'protection › more › watermark-more',
		],
		['video.showPlaylistScrollbar', 'video › more › playlist'],
		['video.playlistPosition', 'video › hub'],
		['video.showVideoIcon', 'video › hub'],
		['video.videoIconColor', 'video › hub › play-icon'],
		['video.previewVideo', 'video › hub'],
		['video.previewVideoDuration', 'video › hub › preview'],
		['pagination.paginationColor', 'layout › hub › pagination'],
		['zoom.zoomType', 'lightbox › hub › lightbox-options › zoom'],
		[
			'slideshow.slideshowSpeed',
			'lightbox › hub › lightbox-options › slideshow',
		],
		['comments.toggleComments', 'lightbox › more › links › buttons'],
		['exif.exifCamera', 'lightbox › more › exif › exif-details'],
		[
			'deeplink.customLinkName',
			'lightbox › more › deeplink › deeplink-link',
		],
		['filters.filterPositioning', 'filters › hub › filter-bar'],
		// The Motion tab's slim picker (Motion ticket 03): the Hover menu
		// writes the builder, and the old controls sit in More settings.
		['motion.entrance', 'motion › hub'],
		['motion.speed', 'motion › hub'],
		['motion.hover', 'motion › hub'],
		['hover.builder', 'motion › hub'],
		['motion.phones', 'motion › hub'],
		['motion.widen', 'motion › more › layout'],
		['motion.movePrints', 'motion › more › layout'],
		['hover.dimOverlay', 'motion › hub'],
		['hover.hoverColor', 'motion › more › overlay'],
		// Cursor follows Change the cursor (editor-qa 2026-10-29, ticket 14).
		['hover.changeCursor', 'motion › more › cursor-zoom'],
		['hover.cursor', 'motion › more › cursor-zoom'],
		['hover.uploadCursor', 'motion › more › cursor-zoom'],
		[
			'download.customZipName',
			'interaction › hub › download › gallery-button',
		],
		// Enable sharing hosts the networks and style (editor-qa ticket 13).
		['social.enableSocial', 'interaction › share'],
		['social.socialIconSize', 'interaction › share › social'],
		// Watermark is a toggle row with its box under it, as in the canvas (ticket 26).
		['watermark.enableWatermark', 'protection › hub'],
		['watermark.watermarkText', 'protection › hub › watermark'],
		// Remove watermark works with the toggle off, so it sits under the box (ticket 41).
		['watermark.watermarkRemoveWatermark', 'protection › hub'],
		[
			'protection.rightClickMessage',
			'protection › hub › guardian › guardian-message',
		],
		['licensing.author', 'protection › hub › licensing'],
		['proofing.imageProofing', 'proofing › hub'],
		['proofing.minSelection', 'proofing › hub › proofing-options'],
		['instagram.syncWithInstagram', 'instagram › hub'],
		['performance.lazyLoad', 'layout › more › performance'],
	])('places %s at %s', (path, home) => {
		expect(onlyHome(path)).toBe(home);
	});
});
