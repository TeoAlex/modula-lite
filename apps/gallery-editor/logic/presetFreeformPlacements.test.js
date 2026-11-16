/*
 * Seam: the settings a preset brings into the editor, against the working
 * catalog (explicit-save review A5). Images added and not yet saved get the
 * Preset layout's slots like stored ones; a preset without a layout keeps the
 * editor's own unsaved placements.
 */
import { presetSettingsForWorkingCatalog } from './presetFreeformPlacements';

const slots = [
	{ x: 0, y: 0, w: 12, h: 6, z: 0 },
	{ x: 12, y: 0, w: 12, h: 6, z: 1 },
	{ x: 0, y: 6, w: 24, h: 8, z: 2 },
];

describe('presetSettingsForWorkingCatalog', () => {
	it('maps the layout onto the working catalog, unsaved additions included', () => {
		const serverMapped = {
			general: { type: 'freeform' },
			// The server could only map the one stored image.
			freeform: {
				placements: [{ id: '12:0', x: 0, y: 0, w: 12, h: 6, z: 0 }],
			},
		};
		const working = [
			{ id: 30 },
			{ id: 12, freeformId: '12:0' },
			{ id: 31 },
		];

		expect(
			presetSettingsForWorkingCatalog(serverMapped, slots, working)
		).toEqual({
			general: { type: 'freeform' },
			freeform: {
				placements: [
					{ id: '30:0', x: 0, y: 0, w: 12, h: 6, z: 0 },
					{ id: '12:0', x: 12, y: 0, w: 12, h: 6, z: 1 },
					{ id: '31:0', x: 0, y: 6, w: 24, h: 8, z: 2 },
				],
			},
		});
	});

	it('without a Preset layout leaves the placements out, so the working ones stay', () => {
		const settings = {
			general: { type: 'grid' },
			freeform: {
				placements: [{ id: 'stored:0', x: 0, y: 0, w: 8, h: 6, z: 0 }],
			},
		};

		expect(
			presetSettingsForWorkingCatalog(settings, [], [{ id: 1 }])
		).toEqual({ general: { type: 'grid' }, freeform: {} });
	});

	it('leaves settings without a freeform group as they are', () => {
		const settings = { general: { type: 'grid' } };

		expect(presetSettingsForWorkingCatalog(settings, slots, [])).toBe(
			settings
		);
	});
});
