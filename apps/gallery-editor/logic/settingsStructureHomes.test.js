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
		const misplaced = SETTING_KEYS_WITH_HOME_BEFORE_REGROUPING.filter(
			(path) => onlyHome(path) === ''
		).map((path) => [path, [...(homes.get(path) ?? [])]]);

		expect(misplaced).toEqual([]);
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
		['watermark.watermarkMargin', 'protection › more › watermark-more'],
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
		['hover.builder', 'motion › more › hover'],
		['loadingEffects.loadedScale', 'motion › more › loading › scale'],
		[
			'download.customZipName',
			'interaction › hub › download › gallery-button',
		],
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
