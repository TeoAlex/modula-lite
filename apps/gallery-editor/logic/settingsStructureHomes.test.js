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
import { SETTING_KEYS_WITH_HOME_BEFORE_REGROUPING } from './settingsHomesBeforeRegrouping';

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

describe('Settings structure homes after the canvas regrouping', () => {
	it('lists the canvas categories in rail order, without Video', () => {
		expect(SETTINGS_EDITOR_CATEGORIES.map((c) => c.name)).toEqual([
			'layout',
			'lightbox',
			'filters',
			'motion',
			'interaction',
			'protection',
			'advanced',
			'css',
		]);
	});

	it('gives every key that had a home before exactly one home', () => {
		const misplaced = SETTING_KEYS_WITH_HOME_BEFORE_REGROUPING.filter(
			(path) => onlyHome(path) === ''
		).map((path) => [path, [...(homes.get(path) ?? [])]]);

		expect(misplaced).toEqual([]);
	});

	it('only references paths the form schema knows', () => {
		const unknown = [];
		for (const category of SETTINGS_EDITOR_CATEGORIES) {
			for (const entry of flattenEntries(category.hubSections)) {
				const paths = [
					entry.groupedPath,
					entry.nestedUnder,
					...(entry.groupedPaths ?? []),
					...(entry.prependGroupedPaths ?? []),
				].filter((p) => typeof p === 'string');
				for (const path of paths) {
					if (!getEnrichedFieldByGroupedPath(path)) {
						unknown.push(`${category.name}: ${path}`);
					}
				}
			}
		}
		expect(unknown).toEqual([]);
	});

	it('gives every section and drill an id that is unique in its category', () => {
		const problems = [];
		for (const category of SETTINGS_EDITOR_CATEGORIES) {
			const seen = new Map();
			for (const entry of flattenEntries(category.hubSections)) {
				if (entry?.type !== 'submenu' && entry?.type !== 'drill') {
					continue;
				}
				if (typeof entry.id !== 'string' || entry.id === '') {
					problems.push(`${category.name}: ${entry.label ?? '?'}`);
					continue;
				}
				// Type variants of one section repeat its id with the same label.
				const label = seen.get(entry.id);
				if (label !== undefined && label !== entry.label) {
					problems.push(`${category.name}: duplicate ${entry.id}`);
				}
				seen.set(entry.id, entry.label);
			}
		}
		expect(problems).toEqual([]);
	});

	it('nests dependent drills under a host field listed just before them', () => {
		const problems = [];
		const check = (entries, where) => {
			(entries ?? []).forEach((entry, i) => {
				if (entry?.type === 'drill' && entry.nestedUnder) {
					const host = entries
						.slice(0, i)
						.reverse()
						.find((e) => e?.type === 'field');
					if (host?.groupedPath !== entry.nestedUnder) {
						problems.push(`${where}: ${entry.id}`);
					}
				}
				check(entry?.items, where);
			});
		};
		for (const category of SETTINGS_EDITOR_CATEGORIES) {
			check(category.hubSections, category.name);
		}
		expect(problems).toEqual([]);
	});

	it.each([
		['style.customCss', 'css › hub'],
		['style.borderRadius', 'layout › hub › style'],
		['video.maxHeight', 'layout › hub'],
		['video.playlistPosition', 'layout › more › video'],
		['video.showVideoIcon', 'layout › more › video'],
		['video.videoIconColor', 'layout › more › video › play-icon'],
		['video.previewVideo', 'layout › more › video'],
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
		['watermark.watermarkText', 'protection › hub › watermark'],
		[
			'protection.rightClickMessage',
			'protection › hub › guardian › guardian-message',
		],
		['licensing.author', 'protection › hub › licensing'],
		['proofing.minSelection', 'advanced › more › proofing'],
		['instagram.syncWithInstagram', 'advanced › more › instagram'],
		['performance.lazyLoad', 'advanced › more › performance'],
	])('places %s at %s', (path, home) => {
		expect(onlyHome(path)).toBe(home);
	});
});
