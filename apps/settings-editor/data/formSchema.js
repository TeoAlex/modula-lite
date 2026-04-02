/**
 * Generated form schema (`npm run generate:settings-schemas` / `build:settings-editor`).
 */
import raw from '../generated/modula-settings-form-schema.js';
import { SETTINGS_EDITOR_CATEGORIES } from '../constants/editorStructure';
import {
	bucketFieldsIntoDisplayRows,
	enrichField,
	sortEnrichedFields,
} from '../logic/enrichFormFields';

/** @type {Map<string, object>} */
let groupsById;

/**
 * @return {Map<string, object>} Group id → form schema group object (lazy singleton).
 */
export function getFormSchemaGroupsById() {
	if (!groupsById) {
		groupsById = new Map();
		for (const g of raw.groups || []) {
			if (g && g.id) {
				groupsById.set(g.id, g);
			}
		}
	}
	return groupsById;
}

/**
 * Live preview “Edit metadata” modal: tabs + fields from PHP `items` + `imageMetadataModal` (generated bundle).
 *
 * @return {{ tabs: { name: string, title: string, fields: object[] }[] }} Modal tab definitions and form-schema-shaped fields.
 */
export function getImageMetadataModalSchema() {
	const m = raw.imageMetadataModal;
	if (!m || !Array.isArray(m.tabs)) {
		return { tabs: [] };
	}
	return m;
}

/**
 * @param {string} groupId
 * @return {object[]|null} Fields array for the group, or null if unknown / no fields.
 */
export function getFieldsForGroup(groupId) {
	const g = getFormSchemaGroupsById().get(groupId);
	return g && Array.isArray(g.fields) ? g.fields : null;
}

/**
 * Schema fields with editor UI metadata, sort order, and performance/speedup control patches.
 *
 * @param {string} groupId
 * @return {object[]|null} Enriched fields sorted for the editor, or null.
 */
export function getEnrichedFieldsForGroup(groupId) {
	const rawFields = getFieldsForGroup(groupId);
	if (!rawFields) {
		return null;
	}
	const enriched = rawFields.map((f, i) => enrichField(f, i));
	return sortEnrichedFields(enriched);
}

/**
 * @param {object[]} sortedEnrichedFields Output of {@link getEnrichedFieldsForGroup} after filters.
 * @return {{ type: 'single' | 'composite', fields: object[] }[]} Single-field rows or composite buckets.
 */
export function getDisplayRowsForFields(sortedEnrichedFields) {
	return bucketFieldsIntoDisplayRows(sortedEnrichedFields);
}

/**
 * @param {{ type: 'single' | 'composite', fields: object[] }[]} buckets Row buckets from {@link bucketFieldsIntoDisplayRows}.
 * @return {object[]} Row buckets with lone composites normalized to single-field rows.
 */
function normalizeSingleComposites(buckets) {
	return buckets.map((b) =>
		b.type === 'composite' && b.fields.length === 1
			? { type: 'single', fields: b.fields }
			: b
	);
}

/**
 * Wraps collapsible parent + consecutive child rows (editorUi from generated form schema).
 *
 * @param {{ type: 'single' | 'composite', fields: object[] }[]} rowBuckets
 * @return {object[]} Same buckets, with qualifying parent+child runs merged into hierarchy entries.
 */
function insertCollapsibleGroups(rowBuckets) {
	const out = [];
	let i = 0;
	while (i < rowBuckets.length) {
		const bucket = rowBuckets[i];
		const parentField = bucket?.fields?.[0];
		const childKeys = parentField?.editorUi?.collapsibleChildKeys;
		if (
			bucket.type === 'single' &&
			bucket.fields.length === 1 &&
			Array.isArray(childKeys) &&
			childKeys.length > 0
		) {
			const parentPath = parentField.groupedPath;
			const collected = [];
			for (let k = i + 1; k < rowBuckets.length; k++) {
				const b = rowBuckets[k];
				if (b.type !== 'single' || b.fields.length !== 1) {
					break;
				}
				const f = b.fields[0];
				if (f.editorUi?.collapsibleChildOf !== parentPath) {
					break;
				}
				collected.push(b);
			}
			if (collected.length > 0) {
				const ordered = childKeys
					.map((gk) =>
						collected.find((r) => r.fields[0].groupedKey === gk)
					)
					.filter(Boolean);
				if (ordered.length > 0) {
					out.push({
						type: 'hierarchy',
						parentField,
						childRowBuckets: ordered,
					});
					i += 1 + collected.length;
					continue;
				}
			}
		}
		out.push(bucket);
		i += 1;
	}
	return out;
}

/**
 * Display buckets including optional collapsible hierarchies (e.g. lightbox toolbar buttons).
 *
 * @param {object[]} sortedEnrichedFields Visible sorted fields for one group.
 * @return {object[]} Display row buckets, optionally including collapsible hierarchy groups.
 */
export function getDisplayBucketsForFields(sortedEnrichedFields) {
	return insertCollapsibleGroups(
		normalizeSingleComposites(
			bucketFieldsIntoDisplayRows(sortedEnrichedFields)
		)
	);
}

export function getFormSchemaVersion() {
	return raw.version || '0';
}

/**
 * Whether any field in the editor schema is flagged `advancedOnly` (any tab).
 *
 * @return {boolean} True when at least one schema field has `advancedOnly`.
 */
export function editorSchemaHasAdvancedFields() {
	const seen = new Set();
	for (const cat of SETTINGS_EDITOR_CATEGORIES) {
		for (const groupId of cat.groups) {
			if (seen.has(groupId)) {
				continue;
			}
			seen.add(groupId);
			const fields = getEnrichedFieldsForGroup(groupId);
			if (fields?.some((f) => f.editorUi?.advancedOnly)) {
				return true;
			}
		}
	}
	return false;
}
