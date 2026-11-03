/**
 * Seam: Gallery width and Alignment are plain rows, no "Width & alignment"
 * composite (canvas fidelity, editor redesign ticket 20). Alignment is not
 * on the canvas and lives under Layout › More settings.
 *
 * @jest-environment node
 */

import { EDITOR_UI_BY_PATH } from '../data/editorFieldUi';

describe('Gallery width and Alignment rows', () => {
	const widthUi = EDITOR_UI_BY_PATH['general.width'];
	const alignUi = EDITOR_UI_BY_PATH['general.alignment'];
	const maxHeightUi = EDITOR_UI_BY_PATH['video.maxHeight'];

	it('draws Gallery width and Alignment as their own rows', () => {
		expect(widthUi.row).toBeUndefined();
		expect(alignUi.row).toBeUndefined();
		expect(widthUi.compositeStackTitle).toBeUndefined();
	});

	it('keeps Video max-height after Gallery width', () => {
		expect(maxHeightUi.row).toBeUndefined();
		expect(maxHeightUi.sortIndex).toBeGreaterThan(widthUi.sortIndex);
	});
});
