/*
 * Seam: grouped settings as a field list (explicit-save review C4), the one
 * flattening the settings part, the recovery copy, derived and stored
 * settings and Apply preset share.
 */
import {
	groupedSettingsFields,
	hasSettingsField,
	isSettingsGroup,
} from './groupedSettingsFields';

describe('groupedSettingsFields', () => {
	it('lists each field of each group with its form name, in order', () => {
		expect(
			groupedSettingsFields({
				layout: { gutter: 10, columns: [1, 2] },
				general: { type: 'grid' },
			})
		).toEqual([
			{
				group: 'layout',
				key: 'gutter',
				value: 10,
				name: 'layout.gutter',
			},
			{
				group: 'layout',
				key: 'columns',
				value: [1, 2],
				name: 'layout.columns',
			},
			{
				group: 'general',
				key: 'type',
				value: 'grid',
				name: 'general.type',
			},
		]);
	});

	it('skips a group that is not a plain object, and lists nothing for no settings', () => {
		expect(
			groupedSettingsFields({ layout: 'broken', list: [1], general: {} })
		).toEqual([]);
		expect(groupedSettingsFields(null)).toEqual([]);
		expect(groupedSettingsFields([{ a: 1 }])).toEqual([]);
	});
});

describe('hasSettingsField', () => {
	const settings = { layout: { gutter: 10 } };

	it('is true only for an own field of a group', () => {
		expect(hasSettingsField(settings, 'layout', 'gutter')).toBe(true);
		expect(hasSettingsField(settings, 'layout', 'toString')).toBe(false);
		expect(hasSettingsField(settings, 'general', 'type')).toBe(false);
		expect(hasSettingsField(undefined, 'layout', 'gutter')).toBe(false);
	});
});

describe('isSettingsGroup', () => {
	it('accepts plain objects only', () => {
		expect(isSettingsGroup({})).toBe(true);
		expect(isSettingsGroup([])).toBe(false);
		expect(isSettingsGroup(null)).toBe(false);
		expect(isSettingsGroup('x')).toBe(false);
	});
});
