/**
 * Settings panel sections (hub boxes and "More settings" accordions): how a
 * section is keyed, whether it is open or locked, and which fields it resets.
 */
import { __ } from '@wordpress/i18n';
import { GROUP_LABELS } from '../constants/editorStructure';
import { getEnrichedFieldByGroupedPath } from '../data/formSchema';
import { getGroupedPathsForHubDrillSection } from '../utils/getGroupedPathsForHubDrillSection';
import { evaluateWhen } from './fieldVisibility';
import { shouldRenderHubSection } from './hubSectionVisibility';
import { getByPath } from './getByPath';
import { shouldHideFieldForPanelUpsell } from './proGateLock';
import {
	isPresentationOnlyField,
	isSettingsValueAtDefault,
	resetSettingsFieldValue,
} from './settingsFieldDefault';

/**
 * Open state key: the category, then the ids of the submenu and drills above
 * the section (`lightbox/more/links/buttons`). Type-specific variants of a
 * section repeat its id, so they share one open state.
 *
 * @param {string}          parentKey Category name, or the key of the entry above.
 * @param {{ id?: string }} entry     Submenu or drill.
 * @return {string} The entry's key.
 */
export function buildSectionKey(parentKey, entry) {
	return `${parentKey}/${entry.id}`;
}

/**
 * @param {Object} submenu Hub submenu.
 * @return {boolean} True for a "More settings" submenu, which renders only
 *                   its sections (drills) as accordions.
 */
export function isMoreSettingsSubmenu(submenu) {
	return submenu.role === 'more';
}

/**
 * @param {Object}                 section     Navigation `drill`.
 * @param {Record<string, string>} groupLabels Group labels from the editor config.
 * @return {string} The section header's title.
 */
export function resolveSectionTitle(section, groupLabels) {
	if (typeof section.label === 'string' && section.label.trim() !== '') {
		return section.label;
	}
	if (typeof section.group === 'string') {
		return (
			groupLabels[section.group] ||
			GROUP_LABELS[section.group] ||
			section.group
		);
	}
	return __('Options', 'modula-best-grid-gallery');
}

/**
 * A headless section (no header to toggle it) is always open. A section the
 * user has not toggled starts as the canvas draws it: the settings nested
 * under a field open, other sections closed. A drill's `defaultOpen`
 * overrides that.
 *
 * @param {Record<string, boolean>} openSections What the user chose, by key.
 * @param {string}                  key          The section's key.
 * @param {Object}                  section      Navigation `drill`.
 * @return {boolean} Whether the section is open.
 */
export function isSectionOpen(openSections, key, section) {
	if (section.headless === true) {
		return true;
	}
	if (typeof openSections[key] === 'boolean') {
		return openSections[key];
	}
	if (typeof section.defaultOpen === 'boolean') {
		return section.defaultOpen;
	}
	return isDependentsSection(section);
}

/**
 * A section of dependents hangs under the setting it depends on
 * (`nestedUnder`): it opens by default, and its header shows ↳ (canvas
 * "↳ On phones and tablets").
 *
 * @param {Object} section Navigation `drill`.
 * @return {boolean} Whether it holds the dependents of a host setting.
 */
export function isDependentsSection(section) {
	return typeof section.nestedUnder === 'string';
}

/**
 * A section is locked while its feature is not available: its
 * `nestedUpsellGroupedPath` field shows the upsell in place of the setting
 * (Lite, or Pro without the extension). The header then shows the PRO pill.
 *
 * @param {Object} section Navigation `drill`.
 * @param {Object} editor  Editor config (`isPro`, `extensionEntitlements`).
 * @return {boolean} Whether the section is locked.
 */
export function isSectionLocked(section, editor) {
	if (typeof section.nestedUpsellGroupedPath !== 'string') {
		return false;
	}
	const hit = getEnrichedFieldByGroupedPath(section.nestedUpsellGroupedPath);
	return Boolean(
		hit && shouldHideFieldForPanelUpsell(hit.field, section, editor)
	);
}

/**
 * @typedef {{ kind: 'fields', paths: string[] } | { kind: 'entry', entry: Object }} SectionBlock
 */

/**
 * @param {Object}                                  entry  Navigation `field`.
 * @param {Record<string, Record<string, unknown>>} values
 * @return {boolean} Whether the navigation shows the field. Schema rules
 *                   (gallery type, Lite) apply later, per field.
 */
export function isFieldEntryShown(entry, values) {
	return !entry.visibleWhen || evaluateWhen(entry.visibleWhen, values);
}

/**
 * The entries of a hub submenu or a section as render blocks: consecutive
 * fields form one run, so per-device fields can share a row; any other entry
 * (nested section, Zoom on hover, note) is its own block while it is shown.
 *
 * @param {Object[]}                                items  Submenu or drill `items`.
 * @param {Record<string, Record<string, unknown>>} values Grouped form values.
 * @return {SectionBlock[]} Blocks in navigation order.
 */
export function groupSectionItems(items, values) {
	const blocks = [];
	for (const entry of items) {
		if (entry?.type !== 'field') {
			if (shouldRenderHubSection(entry, values)) {
				blocks.push({ kind: 'entry', entry });
			}
			continue;
		}
		if (!isFieldEntryShown(entry, values)) {
			continue;
		}
		const last = blocks[blocks.length - 1];
		if (last?.kind === 'fields') {
			last.paths.push(entry.groupedPath);
			continue;
		}
		blocks.push({ kind: 'fields', paths: [entry.groupedPath] });
	}
	return blocks;
}

/**
 * @typedef {Object} SectionResetField
 * @property {string} path    Grouped path (`group.key`).
 * @property {string} groupId Form group.
 * @property {Object} field   Enriched schema field.
 */

/**
 * Fields the section header's reset restores: every stored field of the
 * section and of its nested sections, whether shown or not, so a reset leaves
 * no hidden customisation behind. Headings and callouts store nothing.
 *
 * @param {Object}                                  section Navigation `drill`.
 * @param {Record<string, Record<string, unknown>>} values  Grouped form values.
 * @return {SectionResetField[]} In navigation order.
 */
export function collectSectionResetFields(section, values) {
	const out = [];
	for (const path of getGroupedPathsForHubDrillSection(section, values)) {
		const hit = getEnrichedFieldByGroupedPath(path);
		if (!hit?.field || isPresentationOnlyField(hit.field)) {
			continue;
		}
		out.push({ path, groupId: hit.groupId, field: hit.field });
	}
	return out;
}

/**
 * @typedef {Object} ResetState
 * @property {boolean}    isDirty Whether any field differs from its default (shows the reset dot).
 * @property {() => void} reset   Restores the defaults.
 */

/**
 * @param {SectionResetField[]}                     fields From `collectSectionResetFields`.
 * @param {Record<string, Record<string, unknown>>} values Grouped form values.
 * @param {Object}                                  [form] Form the reset writes to.
 * @return {ResetState} The section's reset.
 */
export function sectionReset(fields, values, form) {
	return {
		isDirty: fields.some(
			({ path, field }) =>
				!isSettingsValueAtDefault(getByPath(values, path), field.schema)
		),
		reset: () => {
			fields.forEach(({ path, groupId, field }) => {
				resetSettingsFieldValue(
					form,
					`${groupId}.${field.groupedKey}`,
					field.schema,
					path
				);
			});
		},
	};
}

/**
 * Headless sections by the host field they hang under. A headless section
 * with no host (Interact › Share) carries no row reset, so it is left out.
 *
 * @param {Object[]} items Submenu or drill `items`.
 * @return {Map<string, Object>} Host grouped path → headless drill.
 */
export function findHeadlessDependents(items) {
	const byHost = new Map();
	for (const entry of items) {
		if (
			entry?.type === 'drill' &&
			entry.headless === true &&
			isDependentsSection(entry)
		) {
			byHost.set(entry.nestedUnder, entry);
		}
	}
	return byHost;
}

/**
 * A host field's row reset: its own reset, extended to its headless box
 * (the box has no header to carry one).
 *
 * @param {ResetState}           own        The field's own reset.
 * @param {ResetState|undefined} dependents Reset of the headless box under it, if any.
 * @return {ResetState} What the row's reset dot shows and does.
 */
export function hostRowReset(own, dependents) {
	if (!dependents) {
		return own;
	}
	return {
		isDirty: own.isDirty || dependents.isDirty,
		reset: () => {
			own.reset();
			dependents.reset();
		},
	};
}
