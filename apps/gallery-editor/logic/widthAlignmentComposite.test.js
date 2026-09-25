/**
 * Seam: Width & alignment composite — stacked full-width rows (not equal pair).
 *
 * @jest-environment node
 */

import { EDITOR_UI_BY_PATH } from '../data/editorFieldUi';

describe('Width & alignment composite IA', () => {
	const widthUi = EDITOR_UI_BY_PATH['general.width'];
	const alignUi = EDITOR_UI_BY_PATH['general.alignment'];
	const maxHeightUi = EDITOR_UI_BY_PATH['video.maxHeight'];

	it('keeps Width and Alignment in one Width & alignment composite', () => {
		expect(widthUi.row).toBe('gen-width-align');
		expect(alignUi.row).toBe('gen-width-align');
		expect(widthUi.slot).toBe(0);
		expect(alignUi.slot).toBe(1);
		expect(widthUi.compositeHeading).toBe(true);
		expect(widthUi.compositeStackTitle).toBe('Width & alignment');
	});

	it('stacks the fields as full-width rows (not a side-by-side equal pair)', () => {
		expect(widthUi.compositeStackColumns).toBe(true);
		expect(alignUi.compositeStackColumns).toBe(true);
		expect(widthUi.compositeEqualColumns).toBeUndefined();
		expect(alignUi.compositeEqualColumns).toBeUndefined();
	});

	it('keeps Video max-height outside the Width & alignment composite', () => {
		expect(maxHeightUi.row).toBeUndefined();
		expect(maxHeightUi.sortIndex).toBeGreaterThan(widthUi.sortIndex);
	});
});
