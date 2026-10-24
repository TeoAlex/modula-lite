/**
 * Seam: the one row layout rule of the settings panel (editor redesign
 * ticket 20), shared by the gallery editor and the Albums editor. The canvas
 * draws a setting as a row (label left, control right), a column (label
 * above) or a slider (label, device switch and value box on one line, the
 * slider under them). Each editor checks that its own control kinds all
 * name a layout (gallery `fieldKindMapping.test.js`, Albums
 * `fieldKindRowLayout.test.js`).
 */
import { fieldRowLayout } from './fieldRowLayout';

/**
 * @param {string} kind
 * @return {Object} A field of that control kind.
 */
const fieldOfKind = (kind) => ({ control: { kind } });

describe('field row layout', () => {
	test.each([
		'toggle',
		'toggleWithNested',
		'select',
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
