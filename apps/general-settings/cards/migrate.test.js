/*
 * The DOM decodes label entities, as in wp-admin. A plain block comment:
 * Jest reads the pragma from it, and it is not a JSDoc block.
 *
 * @jest-environment jsdom
 */
import { migrateForm, runImport } from './migrate';

const NONCE = 'n0nce';

/**
 * The Migrate subtab config as the importer sends it
 * (`Modula_Importer::add_importer_tab()`).
 *
 * @param {Object} sources Galleries by source slug, or `{ error }` for a
 *                         source the importer could not list.
 * @return {Object} Card config.
 */
function importerConfig(sources) {
	const labels = { wp_core: 'WP Core Galleries', foogallery: 'FooGallery' };
	const condition = (slug) => [
		{ field: 'gallery_source', comparison: '===', value: slug },
	];
	const galleryFields = Object.entries(sources).flatMap(([slug, source]) => {
		const fields = [];
		if (source.error) {
			fields.push({
				type: 'paragraph',
				label: 'Galleries to import',
				value: source.error,
				conditions: condition(slug),
			});
		}
		fields.push({
			type: 'checkbox_group',
			name: 'galleries_to_import',
			label: 'Galleries to import',
			options: source.galleries || [],
			conditions: condition(slug),
			nonce: NONCE,
			// The WP Core importer has no imported-galleries action.
			records_imported: 'wp_core' !== slug,
		});

		return fields;
	});

	return {
		fields: [
			{
				type: 'select',
				name: 'gallery_source',
				label: 'Gallery source',
				default: '',
				options: [
					{ label: 'Select gallery source', value: '' },
					...Object.keys(sources).map((slug) => ({
						label: labels[slug],
						value: slug,
					})),
				],
			},
			{
				type: 'toggle',
				name: 'gallery_delete_source',
				label: 'Delete source galleries after import',
				default: false,
				conditions: [
					{ field: 'gallery_source', comparison: '!==', value: '' },
				],
				description: 'Delete old gallery entries.',
			},
			...galleryFields,
		],
	};
}

describe('migrateForm', () => {
	it('lists the sources and, for each, its galleries', () => {
		const form = migrateForm(
			importerConfig({
				wp_core: {
					galleries: [
						{
							label: 'Summer &amp; sea',
							value: '{"id":12,"shortcode":"[gallery ids=\\"1,2\\"]"}',
							imported: false,
						},
					],
				},
				foogallery: {
					galleries: [
						{ label: 'Wedding', value: 7, imported: true },
						{ label: 'Party', value: 8, imported: false },
					],
				},
			})
		);

		expect(form.sources).toEqual([
			{
				value: 'wp_core',
				label: 'WP Core Galleries',
				galleries: [
					{
						value: '{"id":12,"shortcode":"[gallery ids=\\"1,2\\"]"}',
						label: 'Summer & sea',
						imported: false,
					},
				],
				error: null,
				nonce: NONCE,
				recordsImported: false,
			},
			{
				value: 'foogallery',
				label: 'FooGallery',
				galleries: [
					{ value: '7', label: 'Wedding', imported: true },
					{ value: '8', label: 'Party', imported: false },
				],
				error: null,
				nonce: NONCE,
				recordsImported: true,
			},
		]);
		expect(form.deleteSource).toBe(false);
	});

	it("names its rows with the importer's field labels", () => {
		const form = migrateForm(
			importerConfig({ foogallery: { galleries: [] } })
		);

		expect(form.labels).toEqual({
			source: 'Gallery source',
			galleries: 'Galleries to import',
			deleteSource: 'Delete source galleries after import',
		});
	});

	it("keeps the importer's reason when it could not list a source", () => {
		const form = migrateForm(
			importerConfig({ foogallery: { error: 'No galleries found' } })
		);

		expect(form.sources[0]).toMatchObject({
			galleries: [],
			error: 'No galleries found',
		});
	});

	it('returns null for a config without a source select', () => {
		expect(migrateForm({ fields: [{ type: 'text', name: 'x' }] })).toBe(
			null
		);
	});

	it('returns null when a source has no gallery list or no nonce', () => {
		const withoutList = importerConfig({ foogallery: { galleries: [] } });
		withoutList.fields = withoutList.fields.filter(
			(field) => 'checkbox_group' !== field.type
		);
		const withoutNonce = importerConfig({ foogallery: { galleries: [] } });
		withoutNonce.fields.find(
			(field) => 'checkbox_group' === field.type
		).nonce = '';

		expect(migrateForm(withoutList)).toBe(null);
		expect(migrateForm(withoutNonce)).toBe(null);
	});
});

/**
 * A stand-in for admin-ajax. `call` answers each importer action from
 * `answers`; `record` takes the imported-galleries update, whose answer is
 * not read. Both keep the data they got.
 *
 * @param {Object<string, Function>} answers Answer builder by action.
 * @return {{ call: Function, record: Function, calls: Object[], records: Object[] }}
 *         The stand-ins and what they got.
 */
function fakeAjax(answers) {
	const calls = [];
	const records = [];
	const call = async (data) => {
		calls.push(data);
		const answer = answers[data.action];
		if (!answer) {
			throw new Error(`Unexpected action ${data.action}`);
		}

		return answer(data);
	};
	const record = async (data) => {
		records.push(data);
	};

	return { call, record, calls, records };
}

// FooGallery's migrator: image chunks of five, then its own import actions.
const FOO = {
	source: 'foogallery',
	nonce: NONCE,
	recordsImported: true,
	deleteSource: false,
	galleries: [{ value: '7', label: 'Wedding', imported: false }],
};

describe('runImport', () => {
	it('collects every image chunk, then imports the gallery with them', async () => {
		const ajax = fakeAjax({
			modula_ajax_import_images: ({ chunk }) =>
				0 === chunk
					? { attachments: [{ ID: 1 }, { ID: 2 }] }
					: {
							attachments: [{ ID: 3 }],
							end_of_array: 'end_of_array',
						},
			modula_importer_foogallery_gallery_import: () => ({
				success: true,
				message: '<i class="imported-check"></i>',
				modula_gallery_id: 40,
			}),
		});

		const results = await runImport(FOO, ajax);

		expect(ajax.calls).toEqual([
			{
				action: 'modula_ajax_import_images',
				id: '7',
				nonce: NONCE,
				chunk: 0,
				source: 'foogallery',
			},
			{
				action: 'modula_ajax_import_images',
				id: '7',
				nonce: NONCE,
				chunk: 5,
				source: 'foogallery',
			},
			{
				action: 'modula_importer_foogallery_gallery_import',
				id: '7',
				nonce: NONCE,
				clean: 'keep',
				gallery_title: 'Wedding',
				attachments: [{ ID: 1 }, { ID: 2 }, { ID: 3 }],
				source: 'foogallery',
			},
		]);
		expect(results).toEqual({ 7: { success: true, message: '' } });
	});

	it('asks the source to delete its galleries, then records the imported ones', async () => {
		const ajax = fakeAjax({
			modula_ajax_import_images: () => ({ end_of_array: 'end_of_array' }),
			modula_importer_foogallery_gallery_import: ({ id }) => ({
				success: true,
				message: '',
				modula_gallery_id: '7' === id ? 40 : 41,
			}),
		});

		await runImport(
			{
				...FOO,
				deleteSource: true,
				galleries: [
					{ value: '7', label: 'Wedding' },
					{ value: '8', label: 'Party' },
				],
			},
			ajax
		);

		const imports = ajax.calls.filter((data) =>
			data.action.endsWith('_gallery_import')
		);
		expect(imports.map((data) => data.clean)).toEqual(['delete', 'delete']);
		// The migrators read `galleries` as source gallery id => Modula id.
		expect(ajax.records).toEqual([
			{
				action: 'modula_importer_foogallery_gallery_imported_update',
				nonce: NONCE,
				clean: 'delete',
				source: 'foogallery',
				'galleries[7]': 40,
				'galleries[8]': 41,
			},
		]);
	});

	it("keeps a gallery's failure message and imports the next one", async () => {
		const ajax = fakeAjax({
			modula_ajax_import_images: () => ({ end_of_array: 'end_of_array' }),
			modula_importer_foogallery_gallery_import: ({ id }) =>
				'7' === id
					? {
							success: false,
							message: 'Gallery already migrated &amp; kept!',
							modula_gallery_id: false,
						}
					: { success: true, message: '', modula_gallery_id: 41 },
		});

		const results = await runImport(
			{
				...FOO,
				galleries: [
					{ value: '7', label: 'Wedding' },
					{ value: '8', label: 'Party' },
				],
			},
			ajax
		);

		expect(results).toEqual({
			7: { success: false, message: 'Gallery already migrated & kept!' },
			8: { success: true, message: '' },
		});
		expect(ajax.records).toHaveLength(1);
		expect(ajax.records[0]).not.toHaveProperty(['galleries[7]']);
		expect(ajax.records[0]['galleries[8]']).toBe(41);
	});

	it('fails a gallery whose request fails, and records nothing when none imported', async () => {
		const ajax = fakeAjax({
			// check_ajax_referer() answers -1 for an expired nonce.
			modula_ajax_import_images: ({ id }) => {
				if ('7' === id) {
					return -1;
				}
				throw new Error('Network down');
			},
		});

		const results = await runImport(
			{
				...FOO,
				galleries: [
					{ value: '7', label: 'Wedding' },
					{ value: '8', label: 'Party' },
				],
			},
			ajax
		);

		const failed = {
			success: false,
			message:
				'The import request failed. Reload the page and try again.',
		};
		expect(results).toEqual({ 7: failed, 8: failed });
		expect(ajax.calls).toHaveLength(2);
		expect(ajax.records).toEqual([]);
	});

	it('fails a gallery whose image chunks never end', async () => {
		const ajax = fakeAjax({
			modula_ajax_import_images: () => ({ attachments: [] }),
		});

		const results = await runImport(FOO, ajax);

		expect(results[7].success).toBe(false);
		// 5 images a chunk, up to 10,000 images.
		expect(ajax.calls).toHaveLength(2000);
	});

	it('records nothing for WP Core galleries, whose importer keeps no record', async () => {
		const value = '{"id":12,"shortcode":"[gallery ids=\\"1,2\\"]"}';
		const ajax = fakeAjax({
			modula_ajax_import_images: () => ({ end_of_array: 'end_of_array' }),
			modula_importer_wp_core_gallery_import: () => ({
				success: true,
				message: '',
			}),
		});

		const results = await runImport(
			{
				source: 'wp_core',
				nonce: NONCE,
				recordsImported: false,
				deleteSource: false,
				galleries: [{ value, label: 'Summer' }],
			},
			ajax
		);

		expect(results).toEqual({ [value]: { success: true, message: '' } });
		expect(ajax.calls.map((data) => data.action)).toEqual([
			'modula_ajax_import_images',
			'modula_importer_wp_core_gallery_import',
		]);
		expect(ajax.records).toEqual([]);
	});

	it('reports each gallery as it finishes', async () => {
		const ajax = fakeAjax({
			modula_ajax_import_images: () => ({ end_of_array: 'end_of_array' }),
			modula_importer_foogallery_gallery_import: ({ id }) => ({
				success: '8' === id,
				message: '7' === id ? 'No images found' : '',
				modula_gallery_id: 41,
			}),
		});
		const reported = [];

		await runImport(
			{
				...FOO,
				galleries: [
					{ value: '7', label: 'Wedding' },
					{ value: '8', label: 'Party' },
				],
			},
			{ ...ajax, onResult: (...args) => reported.push(args) }
		);

		expect(reported).toEqual([
			['7', { success: false, message: 'No images found' }],
			['8', { success: true, message: '' }],
		]);
	});
});
