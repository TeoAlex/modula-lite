/**
 * Seam: which pointer targets cancel custom-grid RGL drag.
 *
 * @package
 */

import { getCustomGridEditorDragCancelSelector } from './customGridEditorDrag';

describe('getCustomGridEditorDragCancelSelector', () => {
	it('cancels lock, pick, and watermark chrome', () => {
		const cancel = getCustomGridEditorDragCancelSelector();
		expect(cancel).toContain(
			'.modula-gallery-preview-item-admin__lock-badge'
		);
		expect(cancel).toContain('.modula-gallery-preview-item-admin__pick');
		expect(cancel).toContain(
			'.modula-gallery-preview-item-admin__wm-select-btn'
		);
	});

	it('does not cancel the full-tile select hit', () => {
		expect(getCustomGridEditorDragCancelSelector()).not.toMatch(
			/select-hit/
		);
		expect(getCustomGridEditorDragCancelSelector()).not.toMatch(
			/\.modula-gallery-preview-item-admin,/
		);
		expect(getCustomGridEditorDragCancelSelector()).not.toContain(
			'.modula-gallery-preview-item-admin *'
		);
	});
});
