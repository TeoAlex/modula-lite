import { getCreatePresetOptions } from './listingCreatePresets';

describe('getCreatePresetOptions', () => {
	const presets = [
		{ id: 12, title: 'Portfolio grid', summary: '3 columns · 15px' },
		{ id: 30, title: 'Wedding masonry' },
	];

	it('returns null when the config has no presets', () => {
		expect(getCreatePresetOptions({})).toBeNull();
		expect(getCreatePresetOptions({ galleryPresets: [] })).toBeNull();
		expect(getCreatePresetOptions({ galleryPresets: 'nope' })).toBeNull();
	});

	it('returns null when every preset is malformed', () => {
		expect(
			getCreatePresetOptions({
				galleryPresets: [{ id: 0, title: 'x' }, { id: 5 }, null],
			})
		).toBeNull();
	});

	it('lists presets in order and marks the Default preset', () => {
		const options = getCreatePresetOptions({
			galleryPresets: presets,
			defaultGalleryPresetId: 30,
		});

		expect(options.presets).toEqual([
			{
				id: 12,
				title: 'Portfolio grid',
				summary: '3 columns · 15px',
				isDefault: false,
			},
			{ id: 30, title: 'Wedding masonry', summary: '', isDefault: true },
		]);
		expect(options.defaultPreset).toEqual(options.presets[1]);
	});

	it('accepts the default ID as a numeric string (wp_localize_script)', () => {
		const options = getCreatePresetOptions({
			galleryPresets: presets,
			defaultGalleryPresetId: '12',
		});

		expect(options.defaultPreset.id).toBe(12);
	});

	it('accepts numeric string preset IDs', () => {
		const options = getCreatePresetOptions({
			galleryPresets: [{ id: '12', title: 'Portfolio grid' }],
		});

		expect(options.presets[0].id).toBe(12);
	});

	it('has no default when the ID is 0, missing or not in the list', () => {
		[0, '0', '', undefined, 99, 'abc'].forEach((defaultGalleryPresetId) => {
			const options = getCreatePresetOptions({
				galleryPresets: presets,
				defaultGalleryPresetId,
			});

			expect(options.defaultPreset).toBeNull();
			expect(options.presets.some((preset) => preset.isDefault)).toBe(
				false
			);
		});
	});

	it('drops malformed rows and keeps valid ones', () => {
		const options = getCreatePresetOptions({
			galleryPresets: [
				{ id: -1, title: 'Bad' },
				{ id: 12, title: '' },
				{ id: 30, title: 'Wedding masonry', summary: 5 },
			],
		});

		expect(options.presets).toEqual([
			{ id: 30, title: 'Wedding masonry', summary: '', isDefault: false },
		]);
	});
});
