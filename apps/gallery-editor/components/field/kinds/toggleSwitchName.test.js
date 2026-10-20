import { resolveToggleSwitchAriaLabel } from './toggleSwitchName';

describe('resolveToggleSwitchAriaLabel', () => {
	it('names the switch after the editor row label', () => {
		const field = {
			groupedKey: 'zoomOnHover',
			editorLabel: 'Trigger on hover',
		};

		expect(resolveToggleSwitchAriaLabel(field, '')).toBe(
			'Trigger on hover'
		);
	});

	it('falls back to the humanized key like the row label does', () => {
		expect(
			resolveToggleSwitchAriaLabel({ groupedKey: 'showCaption' }, '')
		).toBe('Show Caption');
	});

	it('leaves a visible toggleLabel as the name', () => {
		const field = { groupedKey: 'loop', editorLabel: 'Loop' };

		expect(
			resolveToggleSwitchAriaLabel(field, 'Repeat slides')
		).toBeUndefined();
	});

	it('sets no empty aria-label when the field has no label', () => {
		expect(resolveToggleSwitchAriaLabel({}, '')).toBeUndefined();
	});
});
