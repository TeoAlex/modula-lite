import {
	getClassicPresetOptions,
	getCreatePresetOptions,
} from './listingCreatePresets';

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
				classicEditor: true,
			},
			{
				id: 30,
				title: 'Wedding masonry',
				summary: '',
				isDefault: true,
				classicEditor: true,
			},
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
			{
				id: 30,
				title: 'Wedding masonry',
				summary: '',
				isDefault: false,
				classicEditor: true,
			},
		]);
	});
});

describe('getClassicPresetOptions', () => {
	const classicOptions = (galleryPresets, defaultGalleryPresetId = 0) =>
		getClassicPresetOptions(
			getCreatePresetOptions({ galleryPresets, defaultGalleryPresetId })
		);

	it('leaves out presets whose layout the classic editor cannot show', () => {
		const options = classicOptions([
			{ id: 12, title: 'Portfolio grid', classicEditor: true },
			{ id: 31, title: 'Collage', classicEditor: false },
		]);

		expect(options.presets.map((preset) => preset.id)).toEqual([12]);
	});

	it('keeps presets without the flag (older Pro)', () => {
		const options = classicOptions([{ id: 12, title: 'Portfolio grid' }]);

		expect(options.presets.map((preset) => preset.id)).toEqual([12]);
	});

	it('has no default when the Default preset is left out', () => {
		const options = classicOptions(
			[
				{ id: 12, title: 'Portfolio grid' },
				{ id: 31, title: 'Collage', classicEditor: false },
			],
			31
		);

		expect(options.defaultPreset).toBeNull();
	});

	it('returns null when no preset is left for the classic editor', () => {
		expect(
			classicOptions([{ id: 31, title: 'Collage', classicEditor: false }])
		).toBeNull();
		expect(getClassicPresetOptions(null)).toBeNull();
	});

	it('does not change the new editor list', () => {
		const options = getCreatePresetOptions({
			galleryPresets: [
				{ id: 31, title: 'Collage', classicEditor: false },
			],
		});

		getClassicPresetOptions(options);

		expect(options.presets.map((preset) => preset.id)).toEqual([31]);
	});
});
