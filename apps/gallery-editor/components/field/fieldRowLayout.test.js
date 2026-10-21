/**
 * Seam: the one row layout rule of the settings panel (editor redesign
 * ticket 20). The canvas draws a setting as a row (label left, control
 * right), a column (label above) or a slider (label, device switch and
 * value box on one line, the slider under them).
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import { FIELD_ROW_LAYOUTS, fieldRowLayout } from './fieldRowLayout';

/**
 * @return {string[]} Kinds of the control table, read from its source.
 */
function controlKinds() {
	const source = readFileSync(
		join(__dirname, 'fieldControlKinds.js'),
		'utf8'
	);
	const body = source.match(
		/const FIELD_CONTROL_RENDERERS = \{\n([\s\S]*?)\n\};/
	);

	return [...body[1].matchAll(/^\t(\w+):/gm)].map((match) => match[1]);
}

/**
 * @param {string} kind
 * @return {Object} A field of that control kind.
 */
const fieldOfKind = (kind) => ({ control: { kind } });

describe('field row layout', () => {
	test('names a layout for every control kind', () => {
		const missing = controlKinds().filter(
			(kind) =>
				!Object.prototype.hasOwnProperty.call(FIELD_ROW_LAYOUTS, kind)
		);

		expect(missing).toEqual([]);
	});

	test.each([
		'toggle',
		'toggleWithNested',
		'select',
		'hoverEffectBuilder',
		'templateLayoutSelect',
		'defaultActiveFilterSelect',
		'color',
		'text',
		'cssLength',
		'number',
		'positionGrid',
		'mediaAttachment',
	])('draws %s as a row', (kind) => {
		expect(fieldRowLayout(fieldOfKind(kind))).toBe('row');
	});

	// The code editor too: its scope chip sits on the label line.
	test.each([
		'range',
		'tuple3',
		'proofingSelectionRange',
		'customCssTextarea',
	])('draws %s as a slider', (kind) => {
		expect(fieldRowLayout(fieldOfKind(kind))).toBe('slider');
	});

	test.each([
		'segmentedEnum',
		'watermarkApplyScope',
		'textarea',
		'filterNameList',
		'dimensions',
	])('draws %s as a column', (kind) => {
		expect(fieldRowLayout(fieldOfKind(kind))).toBe('column');
	});

	test('draws an unknown or missing kind as a column', () => {
		expect(fieldRowLayout(fieldOfKind('somethingNew'))).toBe('column');
		expect(fieldRowLayout(fieldOfKind('constructor'))).toBe('column');
		expect(fieldRowLayout({})).toBe('column');
		expect(fieldRowLayout(null)).toBe('column');
	});
});
