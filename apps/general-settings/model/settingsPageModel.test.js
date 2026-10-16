import {
	addPendingEdit,
	buildSavePayload,
	cardDefaultValues,
	conditionsMet,
	editedOption,
	fieldsByName,
	hasPendingEdits,
	resolveSectionId,
	saveErrorMessage,
	storedBoolean,
	withoutSaved,
	withPendingValues,
} from './settingsPageModel';

const SECTION_IDS = [
	'galleries',
	'performance',
	'protection',
	'ai',
	'roles',
	'connections',
	'email',
	'diagnostics',
];

describe('resolveSectionId', () => {
	it('opens a known section address', () => {
		expect(resolveSectionId({ section: 'roles' }, SECTION_IDS)).toBe(
			'roles'
		);
	});

	it('maps every legacy tab to its section', () => {
		const legacy = {
			display: 'galleries',
			optimization: 'performance',
			protection: 'protection',
			social_media: 'connections',
			ai: 'ai',
			diagnostics: 'diagnostics',
			image_proofing: 'email',
		};

		Object.entries(legacy).forEach(([tab, section]) => {
			expect(resolveSectionId({ tab }, SECTION_IDS)).toBe(section);
		});
	});

	it('maps the legacy migrate tab when the Migrate section exists', () => {
		expect(
			resolveSectionId({ tab: 'migrate' }, [...SECTION_IDS, 'migrate'])
		).toBe('migrate');
	});

	it('prefers the section address over a legacy tab', () => {
		expect(
			resolveSectionId({ section: 'ai', tab: 'display' }, SECTION_IDS)
		).toBe('ai');
	});

	it('opens the first section for unknown or missing values', () => {
		expect(resolveSectionId({ section: 'nope' }, SECTION_IDS)).toBe(
			'galleries'
		);
		expect(resolveSectionId({ tab: 'nope' }, SECTION_IDS)).toBe(
			'galleries'
		);
		expect(resolveSectionId({}, SECTION_IDS)).toBe('galleries');
	});

	it('opens the first section when an alias targets a missing section', () => {
		expect(resolveSectionId({ tab: 'migrate' }, SECTION_IDS)).toBe(
			'galleries'
		);
	});

	it('returns null when there are no sections', () => {
		expect(resolveSectionId({ section: 'roles' }, [])).toBeNull();
	});
});

describe('Save payload', () => {
	it('starts clean', () => {
		expect(hasPendingEdits({})).toBe(false);
		expect(buildSavePayload({})).toEqual({});
	});

	it('sends a changed option whole', () => {
		const pending = addPendingEdit({}, 'modula_image_licensing_option', {
			image_licensing: 'by',
			image_licensing_author: 'Ana',
			image_licensing_company: '',
			display_with_description: true,
		});

		expect(hasPendingEdits(pending)).toBe(true);
		expect(buildSavePayload(pending)).toEqual({
			modula_image_licensing_option: {
				image_licensing: 'by',
				image_licensing_author: 'Ana',
				image_licensing_company: '',
				display_with_description: true,
			},
		});
	});

	it('keeps the latest whole value after repeated edits', () => {
		let pending = addPendingEdit({}, 'modula_speedup', {
			enable_optimization: 'enabled',
			thumbnail_optimization: 'lossy',
		});
		pending = addPendingEdit(pending, 'modula_speedup', {
			enable_optimization: 'disabled',
			thumbnail_optimization: 'lossy',
		});

		expect(buildSavePayload(pending)).toEqual({
			modula_speedup: {
				enable_optimization: 'disabled',
				thumbnail_optimization: 'lossy',
			},
		});
	});

	it('merges two cards writing parts of one option', () => {
		let pending = addPendingEdit({}, 'modula_roles', {
			editor: { enabled: true, edit_galleries: true },
		});
		pending = addPendingEdit(pending, 'modula_roles', {
			editor: { publish_galleries: false },
			author: { enabled: false },
		});

		expect(buildSavePayload(pending)).toEqual({
			modula_roles: {
				editor: {
					enabled: true,
					edit_galleries: true,
					publish_galleries: false,
				},
				author: { enabled: false },
			},
		});
	});

	it('replaces scalar and list options instead of merging them', () => {
		let pending = addPendingEdit({}, 'mas_gallery_link', 'old');
		pending = addPendingEdit(pending, 'mas_gallery_link', 'new');
		pending = addPendingEdit(pending, 'exceptions', [1, 2]);
		pending = addPendingEdit(pending, 'exceptions', [3]);

		expect(buildSavePayload(pending)).toEqual({
			mas_gallery_link: 'new',
			exceptions: [3],
		});
	});

	it('includes every changed option, from any section', () => {
		let pending = addPendingEdit({}, 'mas_gallery_link', 'all');
		pending = addPendingEdit(pending, 'modula_debug_log', {
			enabled: true,
		});

		expect(Object.keys(buildSavePayload(pending)).sort()).toEqual([
			'mas_gallery_link',
			'modula_debug_log',
		]);
	});

	it('does not change the pending edits it was given', () => {
		const pending = addPendingEdit({}, 'modula_roles', {
			editor: { enabled: true },
		});
		const payload = buildSavePayload(pending);
		payload.modula_roles.editor.enabled = false;

		expect(pending.modula_roles.editor.enabled).toBe(true);
	});
});

describe('editedOption', () => {
	const stored = {
		image_licensing: 'none',
		image_licensing_author: 'Ana',
		image_licensing_company: 'Studio',
		display_with_description: false,
	};

	it('turns a one-field edit into the whole option', () => {
		expect(
			editedOption(stored, {}, 'opt', 'image_licensing', 'by')
		).toEqual({ ...stored, image_licensing: 'by' });
	});

	it('sets a nested field by its dotted name', () => {
		const standalone = {
			gallery: { enable_rewrite: 'disabled', slug: 'modula-gallery' },
			album: { enable_rewrite: 'disabled', slug: 'modula-album' },
		};

		expect(
			editedOption(
				standalone,
				{},
				'modula_standalone',
				'gallery.slug',
				'work'
			)
		).toEqual({
			...standalone,
			gallery: { enable_rewrite: 'disabled', slug: 'work' },
		});
	});

	it('keeps earlier pending edits of the same option', () => {
		const pending = addPendingEdit({}, 'opt', {
			...stored,
			image_licensing: 'by',
		});

		expect(
			editedOption(stored, pending, 'opt', 'image_licensing_author', 'Bo')
		).toEqual({
			...stored,
			image_licensing: 'by',
			image_licensing_author: 'Bo',
		});
	});
});

describe('cardDefaultValues', () => {
	it('nests fields under the card option, combo and dotted names included', () => {
		const config = {
			option: 'modula_standalone',
			fields: [
				{
					type: 'combo',
					fields: [
						{
							type: 'options_toggle',
							name: 'gallery.enable_rewrite',
							default: 'enabled',
						},
						{
							type: 'text',
							name: 'gallery.slug',
							default: 'work',
						},
					],
				},
				{ type: 'paragraph', name: 'note', description: 'Info' },
			],
		};

		expect(cardDefaultValues(config)).toEqual({
			modula_standalone: {
				gallery: { enable_rewrite: 'enabled', slug: 'work' },
			},
		});
	});

	it('keeps a paragraph inside a combo as a value, as the legacy form did', () => {
		expect(
			cardDefaultValues({
				option: 'modula_standalone',
				fields: [
					{
						type: 'combo',
						fields: [
							{ name: 'gallery.slug', default: 'work' },
							{
								type: 'paragraph',
								name: 'gallery.enable_rewrite_description',
							},
						],
					},
				],
			})
		).toEqual({
			// The save route's schema drops the description key.
			modula_standalone: {
				gallery: { slug: 'work', enable_rewrite_description: '' },
			},
		});
	});

	it('keys fields by name for cards without an option', () => {
		expect(
			cardDefaultValues({
				fields: [
					{ type: 'text', name: 'mas_gallery_link', default: 'gid' },
				],
			})
		).toEqual({ mas_gallery_link: 'gid' });
	});

	it('includes role and credentials sub-fields', () => {
		expect(
			cardDefaultValues({
				option: 'modula_roles',
				fields: [
					{
						type: 'role',
						name: 'editor.enabled',
						default: true,
						fields: [
							{ name: 'editor.edit_galleries', default: false },
						],
					},
				],
			})
		).toEqual({
			modula_roles: {
				editor: { enabled: true, edit_galleries: false },
			},
		});
	});

	it('uses an empty string for a missing default', () => {
		expect(
			cardDefaultValues({ fields: [{ type: 'text', name: 'x' }] })
		).toEqual({ x: '' });
	});
});

describe('fieldsByName', () => {
	it('indexes top-level and combo fields, paragraphs included', () => {
		const byName = fieldsByName({
			fields: [
				{
					type: 'combo',
					fields: [{ name: 'image_licensing_author', type: 'text' }],
				},
				{ name: 'image_licensing', type: 'ia_radio' },
				{ name: 'notice', type: 'paragraph' },
				{ type: 'combo', fields: [] },
			],
		});

		expect(Object.keys(byName).sort()).toEqual([
			'image_licensing',
			'image_licensing_author',
			'notice',
		]);
	});
});

describe('withoutSaved', () => {
	it('clears the options that were saved', () => {
		const pending = addPendingEdit({}, 'mas_gallery_link', 'all');

		expect(withoutSaved(pending, buildSavePayload(pending))).toEqual({});
	});

	it('keeps edits made while the save was running', () => {
		let pending = addPendingEdit({}, 'mas_gallery_link', 'all');
		const saved = buildSavePayload(pending);
		pending = addPendingEdit(pending, 'mas_gallery_link', 'newer');
		pending = addPendingEdit(pending, 'modula_debug_log', {
			enabled: true,
		});

		expect(withoutSaved(pending, saved)).toEqual({
			mas_gallery_link: 'newer',
			modula_debug_log: { enabled: true },
		});
	});
});

describe('saveErrorMessage', () => {
	const fallback = 'Settings could not be saved.';

	it('shows the message of a WordPress error', () => {
		expect(
			saveErrorMessage(
				{ code: 'rejected', message: 'Pick a license.' },
				fallback
			)
		).toBe('Pick a license.');
	});

	it('shows a plain string response', () => {
		expect(saveErrorMessage('No settings to save.', fallback)).toBe(
			'No settings to save.'
		);
	});

	it('falls back when there is no usable message', () => {
		expect(saveErrorMessage({ code: 'x', message: '' }, fallback)).toBe(
			fallback
		);
		expect(saveErrorMessage(undefined, fallback)).toBe(fallback);
		expect(saveErrorMessage({ message: 42 }, fallback)).toBe(fallback);
	});
});

describe('withPendingValues', () => {
	it('shows pending edits over the stored values of a card', () => {
		const defaults = {
			modula_image_licensing_option: {
				image_licensing: 'none',
				image_licensing_author: '',
			},
		};
		const pending = addPendingEdit({}, 'modula_image_licensing_option', {
			image_licensing: 'by',
			image_licensing_author: 'Ana',
		});

		expect(withPendingValues(defaults, pending)).toEqual({
			modula_image_licensing_option: {
				image_licensing: 'by',
				image_licensing_author: 'Ana',
			},
		});
	});

	it('only touches the options the card has', () => {
		const defaults = { mas_gallery_link: 'stored' };
		const pending = addPendingEdit({}, 'modula_speedup', {
			enable_optimization: 'enabled',
		});

		expect(withPendingValues(defaults, pending)).toEqual(defaults);
	});

	it('keeps stored fields the pending value lacks', () => {
		const defaults = {
			modula_video_vimeo_creds: { client_id: 'a', client_secret: 'b' },
		};
		const pending = addPendingEdit({}, 'modula_video_vimeo_creds', {
			client_id: 'c',
		});

		expect(withPendingValues(defaults, pending)).toEqual({
			modula_video_vimeo_creds: { client_id: 'c', client_secret: 'b' },
		});
	});
});

describe('conditionsMet', () => {
	// Pro's Image Guardian fields show only while site-wide protection is on.
	const WHILE_ON = [
		{ field: 'sitewide_enabled', comparison: '===', value: true },
	];

	it('shows a field while its condition holds', () => {
		expect(conditionsMet(WHILE_ON, { sitewide_enabled: true })).toBe(true);
		expect(conditionsMet(WHILE_ON, { sitewide_enabled: false })).toBe(
			false
		);
	});

	it('hides a field whose comparison it does not know', () => {
		expect(
			conditionsMet(
				[{ field: 'sitewide_enabled', comparison: 'in', value: [] }],
				{ sitewide_enabled: true }
			)
		).toBe(false);
	});
});

describe('storedBoolean', () => {
	// The value rest_sanitize_boolean() saves for what an option row holds.
	it.each([
		[true, true],
		['1', true],
		[1, true],
		['true', true],
		[false, false],
		['', false],
		['0', false],
		[0, false],
		['false', false],
		['FALSE', false],
		[null, false],
		[undefined, false],
	])('reads %p as %p', (stored, expected) => {
		expect(storedBoolean(stored)).toBe(expected);
	});
});
