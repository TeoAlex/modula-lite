/**
 * Setting search ("Find a setting…"): an index of every setting the settings
 * panel can render, built from the same navigation the panel walks, and the
 * matching against a query. Visibility (gallery type, Lite, extensions) is
 * applied per form state, so results follow what the panel would show.
 */
import { __ } from '@wordpress/i18n';
import {
	getEnrichedFieldByGroupedPath,
	getEnrichedFieldsForGroup,
} from '../data/formSchema';
import {
	fieldDescriptionBlob,
	normalizeBlob,
} from '../utils/buildSettingsCommandPaletteIndex';
import { getGroupedPathsForHubDrillSection } from '../utils/getGroupedPathsForHubDrillSection';
import {
	matchesQueryTokens,
	tokenizeQuery,
} from '../utils/settingsCommandPaletteFilter';
import { resolveHubV2FieldLabel } from '../constants/sidebarV2Meta';
import { isCategoryVisible } from './categoryVisibility';
import { isFieldVisible } from './fieldVisibility';
import { shouldRenderHubSection } from './hubSectionVisibility';
import {
	resolveOmitControlInLite,
	shouldHideFieldForPanelUpsell,
} from './proGateLock';
import {
	buildSectionKey,
	isFieldEntryShown,
	isSectionLocked,
	resolveSectionTitle,
} from './settingsPanelSections';

/**
 * Anchor of the Zoom on hover toggle, which edits no schema field of its own.
 */
export const ZOOM_ON_HOVER_ANCHOR = 'zoomOnHoverToggle';

/**
 * @typedef {Object} SettingSearchSection
 * @property {Object} drill Navigation `drill`.
 * @property {string} key   Open state key (`logic/settingsPanelSections`).
 */

/**
 * The panel row carries its anchors in `data-setting-paths`. A `sectionUpsell`
 * entry is a section's upsell field, which shows only while the section is
 * locked.
 *
 * @typedef {Object} SettingSearchEntry
 * @property {string}                 anchor     Grouped path, or {@link ZOOM_ON_HOVER_ANCHOR}.
 * @property {string}                 resultKey  Entries with one key are one result.
 * @property {string}                 label      What the result shows.
 * @property {string}                 labelBlob  Lowercase label.
 * @property {string}                 searchBlob Lowercase label and description.
 * @property {Object}                 category   Entry from `SETTINGS_EDITOR_CATEGORIES`.
 * @property {string[]}               trail      Category, labelled submenu and section titles.
 * @property {Object[]}               submenus   Submenus above the setting.
 * @property {SettingSearchSection[]} sections   Sections above the setting, outermost first.
 * @property {Object}                 navEntry   Navigation `field`, `zoomOnHoverToggle` or `sectionUpsell` entry.
 * @property {Object|null}            field      Enriched schema field (null for Zoom on hover).
 */

/**
 * @typedef {Object} SettingSearchResult
 * @property {string}   id           The entry's `resultKey`; unique among results.
 * @property {string}   anchor       See {@link SettingSearchEntry}.
 * @property {string}   label        What the result shows.
 * @property {string}   where        "Lightbox › More settings › EXIF".
 * @property {string}   categoryName Category to switch to.
 * @property {string[]} sectionKeys  Sections to open, outermost first.
 * @property {boolean}  locked       The setting shows its PRO pill or upsell.
 */

/**
 * @param {Object} entry Submenu.
 * @return {string} Its heading in the panel ("More settings", "Share"), or ''.
 */
function submenuTitle(entry) {
	return typeof entry.label === 'string' ? entry.label.trim() : '';
}

/**
 * @param {Object} field Enriched schema field.
 * @return {string} The row title the field carries, or ''.
 */
function compositeRowTitle(field) {
	const title = field.editorUi?.compositeStackTitle;
	return typeof title === 'string' ? title.trim() : '';
}

/**
 * Per-device fields share one row under the row's title ("Space between
 * images"), which one field of the row carries; their own labels only name
 * the device.
 *
 * @param {Object} field   Enriched schema field.
 * @param {string} groupId Its form group.
 * @return {{ label: string, rowKey: string }} The result's label, and the shared row it belongs to ('' for none).
 */
function describeField(field, groupId) {
	const row = field.editorUi?.row;
	const rowTitle =
		typeof row === 'string' && row !== ''
			? (getEnrichedFieldsForGroup(groupId) || [])
					.filter((mate) => mate.editorUi?.row === row)
					.map(compositeRowTitle)
					.find((title) => title !== '')
			: '';
	if (rowTitle) {
		return { label: rowTitle, rowKey: row };
	}
	return { label: resolveHubV2FieldLabel(field), rowKey: '' };
}

/**
 * @param {string}      label
 * @param {string}      resultKey Results with one key are one result (a per-device row).
 * @param {Object|null} field
 * @param {Object}      navEntry
 * @param {Object}      place
 * @return {SettingSearchEntry} The index entry.
 */
function createEntry(label, resultKey, field, navEntry, place) {
	return {
		anchor: field ? field.groupedPath : ZOOM_ON_HOVER_ANCHOR,
		resultKey,
		label,
		labelBlob: normalizeBlob([label]),
		searchBlob: normalizeBlob([
			label,
			field ? fieldDescriptionBlob(field) : '',
		]),
		category: place.category,
		trail: place.trail,
		submenus: place.submenus,
		sections: place.sections,
		navEntry,
		field,
	};
}

/**
 * Index every setting of the navigation, in the order the panel renders
 * them. Build it once per structure; {@link listShownSettings} applies the
 * form state.
 *
 * @param {Object[]}               categories    `SETTINGS_EDITOR_CATEGORIES`.
 * @param {Record<string, string>} [groupLabels] `formUi.groupLabels` from the editor config.
 * @return {SettingSearchEntry[]} The index.
 */
export function buildSettingSearchIndex(categories, groupLabels = {}) {
	/** @type {SettingSearchEntry[]} */
	const out = [];

	const addField = (groupedPath, navEntry, place) => {
		const hit = getEnrichedFieldByGroupedPath(groupedPath);
		const field = hit?.field;
		if (!field || field.control?.kind === 'heading') {
			return;
		}
		const { label, rowKey } = describeField(field, hit.groupId);
		const resultKey = `${place.category.name}:${
			rowKey !== '' ? `row:${rowKey}` : groupedPath
		}`;
		out.push(createEntry(label, resultKey, field, navEntry, place));
	};

	const visit = (items, place, parentKey) => {
		if (!Array.isArray(items)) {
			return;
		}
		for (const entry of items) {
			switch (entry?.type) {
				case 'field':
					addField(entry.groupedPath, entry, place);
					break;
				case 'zoomOnHoverToggle':
					out.push(
						createEntry(
							__('Zoom on hover', 'modula-best-grid-gallery'),
							`${place.category.name}:${ZOOM_ON_HOVER_ANCHOR}`,
							null,
							entry,
							place
						)
					);
					break;
				case 'drill':
					visitDrill(entry, place, buildSectionKey(parentKey, entry));
					break;
				default:
					break;
			}
		}
	};

	const visitDrill = (drill, place, key) => {
		const inner = {
			...place,
			trail: [...place.trail, resolveSectionTitle(drill, groupLabels)],
			sections: [...place.sections, { drill, key }],
		};
		// A locked section shows its upsell field above the rows, even when
		// the field is not one of them (Watermark's technical flag).
		if (typeof drill.nestedUpsellGroupedPath === 'string') {
			addField(
				drill.nestedUpsellGroupedPath,
				{ type: 'sectionUpsell' },
				inner
			);
		}
		if (Array.isArray(drill.items)) {
			visit(drill.items, inner, key);
			return;
		}
		// Path lists do not depend on the form state.
		for (const path of getGroupedPathsForHubDrillSection(drill, {})) {
			addField(path, { type: 'field', groupedPath: path }, inner);
		}
	};

	for (const category of categories) {
		for (const submenu of category.hubSections || []) {
			if (submenu?.type !== 'submenu') {
				continue;
			}
			const trail = [category.title, submenuTitle(submenu)].filter(
				(step) => step !== ''
			);
			visit(
				submenu.items,
				{ category, trail, submenus: [submenu], sections: [] },
				buildSectionKey(category.name, submenu)
			);
		}
	}
	return out;
}

/**
 * @param {SettingSearchEntry} entry
 * @param {Object}             editor Editor config (`isPro`, `extensionEntitlements`).
 * @return {boolean} True when the panel shows the section's upsell in place of the field.
 */
function isShownAsSectionUpsell(entry, editor) {
	const innermost = entry.sections[entry.sections.length - 1];
	return Boolean(
		entry.field &&
			innermost &&
			shouldHideFieldForPanelUpsell(entry.field, innermost.drill, editor)
	);
}

/**
 * The panel's own rules, from the category down to the row.
 *
 * @param {SettingSearchEntry}                      entry
 * @param {Record<string, Record<string, unknown>>} values Grouped form values.
 * @param {Object}                                  editor
 * @return {boolean} Whether the panel renders the setting for this form state.
 */
function isSettingShown(entry, values, editor) {
	if (!isCategoryVisible(entry.category, values)) {
		return false;
	}
	const containersShown = [
		...entry.submenus,
		...entry.sections.map(({ drill }) => drill),
	].every((container) => shouldRenderHubSection(container, values));
	if (!containersShown) {
		return false;
	}
	if (!entry.field) {
		return shouldRenderHubSection(entry.navEntry, values);
	}
	if (isShownAsSectionUpsell(entry, editor)) {
		return true;
	}
	return (
		entry.navEntry.type === 'field' &&
		isFieldEntryShown(entry.navEntry, values) &&
		isFieldVisible(entry.field, values)
	);
}

/**
 * @param {SettingSearchEntry} entry
 * @param {Object}             editor
 * @return {boolean} True when the setting shows a PRO pill or upsell.
 */
function isSettingLocked(entry, editor) {
	if (isShownAsSectionUpsell(entry, editor)) {
		return true;
	}
	if (entry.field && resolveOmitControlInLite(entry.field.schema, editor)) {
		return true;
	}
	return entry.sections.some(({ drill }) => isSectionLocked(drill, editor));
}

/**
 * @typedef {SettingSearchResult & { labelBlob: string, searchBlob: string }} ShownSetting
 */

/**
 * The settings the panel would render for this form state, as results.
 *
 * @param {SettingSearchEntry[]}                    index
 * @param {Record<string, Record<string, unknown>>} values Grouped form values.
 * @param {Object}                                  editor Editor config.
 * @return {ShownSetting[]} In panel order.
 */
export function listShownSettings(index, values, editor) {
	/** @type {ShownSetting[]} */
	const out = [];
	for (const entry of index) {
		if (!isSettingShown(entry, values, editor)) {
			continue;
		}
		out.push({
			id: entry.resultKey,
			anchor: entry.anchor,
			label: entry.label,
			where: entry.trail.join(' › '),
			categoryName: entry.category.name,
			sectionKeys: entry.sections.map(({ key }) => key),
			locked: isSettingLocked(entry, editor),
			labelBlob: entry.labelBlob,
			searchBlob: entry.searchBlob,
		});
	}
	return out;
}

/**
 * Settings whose label or description holds every word of the query, label
 * matches first, each group in panel order. Matching follows the command
 * palette's rule. A setting that several entries index (the fields of one
 * per-device row, or type-specific variants of one section) is one result.
 *
 * @param {ShownSetting[]} shown From {@link listShownSettings}.
 * @param {string}         query
 * @return {SettingSearchResult[]} Matches; empty for a blank query.
 */
export function matchSettings(shown, query) {
	const tokens = tokenizeQuery(query);
	if (tokens.length === 0) {
		return [];
	}
	const seen = new Set();
	const byLabel = [];
	const byDescription = [];
	for (const { labelBlob, searchBlob, ...result } of shown) {
		if (seen.has(result.id)) {
			continue;
		}
		if (matchesQueryTokens(labelBlob, tokens)) {
			byLabel.push(result);
		} else if (matchesQueryTokens(searchBlob, tokens)) {
			byDescription.push(result);
		} else {
			continue;
		}
		seen.add(result.id);
	}
	return [...byLabel, ...byDescription];
}
