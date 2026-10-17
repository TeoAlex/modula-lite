/*
 * The DOM decodes entities in server copy, as in wp-admin. A plain block
 * comment: Jest reads the pragma from it, and it is not a JSDoc block.
 *
 * @jest-environment jsdom
 */
import { fieldLabel } from './settingsPageModel';

describe('fieldLabel', () => {
	const config = {
		fields: [
			{ type: 'toggle', name: 'shown', label: 'Show the license' },
			{
				type: 'combo',
				fields: [
					{
						type: 'text',
						name: 'nested',
						label: 'Author &amp; company',
					},
				],
			},
		],
	};

	it('names a top-level field', () => {
		expect(fieldLabel(config, 'shown')).toBe('Show the license');
	});

	it('names a field inside a combo, decoded as plain text', () => {
		expect(fieldLabel(config, 'nested')).toBe('Author & company');
	});

	it('is empty for a field the config does not have', () => {
		expect(fieldLabel(config, 'missing')).toBe('');
	});
});
