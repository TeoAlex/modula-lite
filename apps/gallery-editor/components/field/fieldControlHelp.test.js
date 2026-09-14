/**
 * Seam: field help presentation for the compact settings panel.
 * Supplementary editorDescription moves into the info tip; under-control help clears.
 *
 * @package
 */

import {
	getFieldControlHelp,
	resolveFieldHelpTipText,
} from './fieldControlHelp';

describe('getFieldControlHelp', () => {
	it('does not render supplementary editorDescription under the control', () => {
		expect(
			getFieldControlHelp({
				editorDescription: 'Shows the title on the gallery image.',
			})
		).toBeUndefined();
	});

	it('still respects suppressFieldControlHelp', () => {
		expect(
			getFieldControlHelp({
				editorUi: { suppressFieldControlHelp: true },
				editorDescription: 'Ignored anyway.',
			})
		).toBeUndefined();
	});
});

describe('resolveFieldHelpTipText', () => {
	it('uses editorTooltip when only the tooltip is set', () => {
		expect(
			resolveFieldHelpTipText({
				editorTooltip: 'Tooltip only.',
			})
		).toBe('Tooltip only.');
	});

	it('uses editorDescription when only the description is set', () => {
		expect(
			resolveFieldHelpTipText({
				editorDescription: 'Description only.',
			})
		).toBe('Description only.');
	});

	it('keeps a single copy when tooltip and description match', () => {
		expect(
			resolveFieldHelpTipText({
				editorTooltip: 'Same copy.',
				editorDescription: 'Same copy.',
			})
		).toBe('Same copy.');
	});

	it('preserves distinct tooltip and description without dropping either', () => {
		expect(
			resolveFieldHelpTipText({
				editorTooltip: 'Short tip.',
				editorDescription: 'Longer supplementary explanation.',
			})
		).toBe('Short tip. Longer supplementary explanation.');
	});

	it('returns empty when neither help string is present', () => {
		expect(resolveFieldHelpTipText({})).toBe('');
		expect(resolveFieldHelpTipText(null)).toBe('');
	});
});
