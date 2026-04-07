/**
 * Static index for settings command palette: categories, groups, fields from editor structure + form schema.
 *
 * @param {Record<string, string>} [groupLabelOverrides] `formUi.groupLabels` from runtime config (optional).
 */
import { SETTINGS_EDITOR_CATEGORIES, GROUP_LABELS } from '../constants/editorStructure';
import { getEnrichedFieldsForGroup } from '../data/formSchema';
import { humanizeKey } from '../logic/humanizeKey';

/**
 * @param {string[]} parts
 * @return {string}
 */
function normalizeBlob(parts) {
	return parts
		.filter((p) => p != null && String(p).trim() !== '')
		.map((p) => String(p).trim())
		.join('\n')
		.toLowerCase();
}

/**
 * @param {object} field
 * @return {string}
 */
function fieldDescriptionBlob(field) {
	const bits = [];
	if (typeof field.editorDescription === 'string') {
		bits.push(field.editorDescription);
	}
	const schema = field.schema;
	if (schema && typeof schema === 'object' && typeof schema.description === 'string') {
		bits.push(schema.description);
	}
	return bits.join(' ');
}

/**
 * @param {Record<string, string>} groupLabelOverrides
 */
export function buildSettingsCommandPaletteIndex(groupLabelOverrides = {}) {
	/** @type {Array<Record<string, unknown>>} */
	const out = [];

	for (const cat of SETTINGS_EDITOR_CATEGORIES) {
		out.push({
			kind: 'category',
			id: `cat:${cat.name}`,
			title: cat.title,
			categoryName: cat.name,
			searchBlob: normalizeBlob([
				cat.title,
				cat.name,
				typeof cat.description === 'string' ? cat.description : '',
			]),
		});

		for (const groupKey of cat.groups) {
			const groupTitle =
				groupLabelOverrides[groupKey] ||
				GROUP_LABELS[groupKey] ||
				groupKey;

			out.push({
				kind: 'group',
				id: `group:${cat.name}:${groupKey}`,
				title: groupTitle,
				categoryName: cat.name,
				groupKey,
				searchBlob: normalizeBlob([
					groupTitle,
					groupKey,
					cat.title,
					String(groupTitle).replace(/\s+/g, ''),
				]),
			});

			const fields = getEnrichedFieldsForGroup(groupKey);
			if (!fields || fields.length === 0) {
				continue;
			}

			for (const f of fields) {
				const path = typeof f.groupedPath === 'string' ? f.groupedPath : '';
				if (!path) {
					continue;
				}
				const title =
					typeof f.editorLabel === 'string' && f.editorLabel.trim() !== ''
						? f.editorLabel.trim()
						: humanizeKey(f.groupedKey);
				out.push({
					kind: 'field',
					id: `field:${path}`,
					title,
					categoryName: cat.name,
					groupKey,
					groupedPath: path,
					searchBlob: normalizeBlob([
						title,
						path,
						f.flatKey,
						fieldDescriptionBlob(f),
						groupTitle,
						cat.title,
					]),
					_field: f,
				});
			}
		}
	}

	return out;
}
