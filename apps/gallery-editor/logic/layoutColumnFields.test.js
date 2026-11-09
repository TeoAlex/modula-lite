/**
 * Seam: the column settings as the settings panel draws them for a gallery
 * type. Bento never offers fewer than two columns and explains that a tile
 * takes one or two of them; other types keep the schema's controls.
 *
 * @jest-environment jsdom
 */

import { getLayoutPolicy } from 'gallery-shared/layoutRules';
import { getNestedStackRows } from '../utils/getNestedStackRows';

const COLUMN_PATHS = [
	'layout.gridType',
	'responsive.tabletColumns',
	'responsive.mobileColumns',
];

/**
 * @param {string} type `general.type`.
 * @return {Record<string, Object>} The column fields the panel draws, by grouped path.
 */
function columnFieldsFor(type) {
	const { rows } = getNestedStackRows(
		{ groupedPaths: COLUMN_PATHS },
		{ general: { type }, responsive: { enableResponsive: true } }
	);
	return Object.fromEntries(
		rows
			.flatMap((row) => row.fields)
			.map((field) => [field.groupedPath, field])
	);
}

describe('Column settings per gallery type', () => {
	it.each([
		['bento', { desktop: 2, responsive: 2 }],
		['uniform-grid', { desktop: 2, responsive: 1 }],
		['fit-grid', { desktop: 2, responsive: 1 }],
		['grid', { desktop: 1, responsive: 1 }],
	])('%s draws at least %o columns', (type, minimums) => {
		expect(
			getLayoutPolicy({ general: { type } }).derived.minColumns
		).toEqual(minimums);
	});

	it('keeps one column on the Uniform grid phone slider', () => {
		const fields = columnFieldsFor('uniform-grid');

		expect(fields['responsive.mobileColumns'].control.min).toBe(1);
	});

	it('does not offer one column on the Bento tablet and mobile sliders', () => {
		const fields = columnFieldsFor('bento');

		expect(fields['responsive.tabletColumns'].control.min).toBe(2);
		expect(fields['responsive.mobileColumns'].control.min).toBe(2);
	});

	it('explains on every Bento column setting that a tile takes one or two columns', () => {
		const fields = columnFieldsFor('bento');

		for (const path of COLUMN_PATHS) {
			expect(fields[path].editorDescription).toMatch(
				/one or two columns/
			);
		}
	});

	it('keeps the schema controls and help on Masonry', () => {
		const fields = columnFieldsFor('grid');

		expect(fields['responsive.mobileColumns'].control.min).toBe(1);
		expect(fields['layout.gridType'].editorDescription).toBe(
			'How many columns of images appear side by side.'
		);
	});
});
