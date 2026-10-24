/**
 * Every settings field kind renders through one mapping: the control table
 * (`fieldControlKinds.js`) or the whole-row table (`schemaRowKinds.jsx`).
 * Jest here cannot import the JSX modules, so the tables' keys are read from
 * their sources (as `admin-ui/boundaries.test.js` does).
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import { FIELD_ROW_LAYOUTS } from 'editor-shell/logic';
import formSchema from '../../generated/modula-settings-form-schema';
import {
	describeUnknownFieldKind,
	unknownFieldKindPresentation,
} from './unknownFieldKind';

/**
 * Keys of a `const NAME = { key: value, … };` table in a source file.
 *
 * @param {string} file  Path relative to `components/`.
 * @param {string} table Constant name.
 * @return {string[]} Keys in source order.
 */
function tableKeys(file, table) {
	const source = readFileSync(join(__dirname, '..', file), 'utf8');
	const body = source.match(
		new RegExp(`const ${table} = \\{\\n([\\s\\S]*?)\\n\\};`)
	);
	if (!body) {
		throw new Error(`${table} not found in ${file}`);
	}

	return [...body[1].matchAll(/^\t(\w+):/gm)].map((match) => match[1]);
}

/**
 * @return {string[]} Kinds used by the generated settings groups.
 */
function generatedSettingsKinds() {
	const kinds = new Set();
	for (const group of formSchema.groups) {
		for (const field of group.fields || []) {
			kinds.add(field.control?.kind || 'text');
		}
	}

	return [...kinds];
}

const controlKinds = tableKeys(
	'field/fieldControlKinds.js',
	'FIELD_CONTROL_RENDERERS'
);
const rowKinds = tableKeys('schema/schemaRowKinds.jsx', 'SCHEMA_ROW_RENDERERS');

describe('field kind mapping', () => {
	test('maps every kind in the generated settings schema', () => {
		const mapped = new Set([...controlKinds, ...rowKinds]);
		const unmapped = generatedSettingsKinds().filter(
			(kind) => !mapped.has(kind)
		);

		expect(unmapped).toEqual([]);
	});

	test('maps a kind in one table only', () => {
		const both = controlKinds.filter((kind) => rowKinds.includes(kind));

		expect(both).toEqual([]);
	});

	test('maps the kinds the editor adds after codegen', () => {
		// enrichFormFields/patches/templateLayout.js sets this kind.
		expect(controlKinds).toContain('templateLayoutSelect');
	});

	// The shared row rule (editor-shell `fieldRowLayout`) lays out every
	// control kind; a kind it does not know falls back to a column.
	test('names a row layout for every control kind', () => {
		const missing = controlKinds.filter(
			(kind) =>
				!Object.prototype.hasOwnProperty.call(FIELD_ROW_LAYOUTS, kind)
		);

		expect(missing).toEqual([]);
	});
});

describe('unknown field kind', () => {
	test('shows an error in development builds', () => {
		expect(unknownFieldKindPresentation('development')).toBe('error');
		expect(unknownFieldKindPresentation('test')).toBe('error');
	});

	test('falls back to a text field in production builds', () => {
		expect(unknownFieldKindPresentation('production')).toBe('fallback');
	});

	test('names the kind and the setting', () => {
		expect(describeUnknownFieldKind('fancySlider', 'layout.gutter')).toBe(
			'Unknown field kind "fancySlider" for setting "layout.gutter".'
		);
	});
});
