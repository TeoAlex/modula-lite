import { roleMatrixEdit, roleMatrixTabs } from './roleMatrix';

const GALLERY_CAPS = [
	'edit_galleries',
	'edit_other_galleries',
	'publish_galleries',
	'delete_galleries',
	'delete_others_galleries',
	'read_private_galleries',
];

const ALBUM_CAPS = [
	'edit_albums',
	'edit_others_albums',
	'publish_albums',
	'delete_albums',
	'delete_others_albums',
	'read_private_albums',
];

/**
 * A role field as the settings class sends it (`get_gallery_roles()`,
 * `get_album_roles()`): the Access toggle with one toggle per capability.
 *
 * @param {string}   key   Option key of the role (`editor`, `editor_album`).
 * @param {string}   label
 * @param {string}   group `gallery` or `album`.
 * @param {string[]} caps
 * @return {Object} Role field.
 */
function roleField(key, label, group, caps) {
	return {
		type: 'role',
		name: `${key}.enabled`,
		label,
		default: false,
		group,
		fields: caps.map((cap) => ({
			type: 'toggle',
			name: `${key}.${cap}`,
			label: cap,
			default: false,
		})),
	};
}

// Editors and authors always upload, so the server sends them no Upload Files.
const LITE_CONFIG = {
	option: 'modula_roles',
	fields: [
		roleField('editor', 'Editor', 'gallery', GALLERY_CAPS),
		roleField('contributor', 'Contributor', 'gallery', [
			...GALLERY_CAPS,
			'upload_files',
		]),
	],
};

const WITH_ALBUMS = {
	option: 'modula_roles',
	fields: [
		...LITE_CONFIG.fields,
		roleField('editor_album', 'Editor', 'album', ALBUM_CAPS),
	],
};

const GALLERY_COLUMNS = [
	{ id: 'enabled', label: 'Access' },
	{ id: 'edit_galleries', label: 'Edit own' },
	{ id: 'edit_other_galleries', label: 'Edit others' },
	{ id: 'publish_galleries', label: 'Publish' },
	{ id: 'delete_galleries', label: 'Delete own' },
	{ id: 'delete_others_galleries', label: 'Delete others' },
	{ id: 'read_private_galleries', label: 'Private' },
	{ id: 'upload_files', label: 'Upload' },
];

describe('roleMatrixTabs', () => {
	it('builds the Galleries tab: Access, the six permissions and Upload, one row per role', () => {
		const values = {
			editor: {
				enabled: true,
				edit_galleries: true,
				edit_other_galleries: true,
				publish_galleries: false,
				delete_galleries: false,
				delete_others_galleries: false,
				read_private_galleries: false,
			},
			contributor: {
				enabled: true,
				edit_galleries: true,
				edit_other_galleries: false,
				publish_galleries: false,
				delete_galleries: false,
				delete_others_galleries: false,
				read_private_galleries: false,
				upload_files: true,
			},
		};

		const [tab] = roleMatrixTabs(LITE_CONFIG, values);

		expect(tab.value).toBe('gallery');
		expect(tab.label).toBe('Galleries');
		expect(tab.columns).toEqual(GALLERY_COLUMNS);
		expect(
			tab.rows.map(({ id, label, cells }) => ({ id, label, cells }))
		).toEqual([
			{
				id: 'editor',
				label: 'Editor',
				cells: {
					enabled: true,
					edit_galleries: true,
					edit_other_galleries: true,
					publish_galleries: false,
					delete_galleries: false,
					delete_others_galleries: false,
					read_private_galleries: false,
					upload_files: null,
				},
			},
			{
				id: 'contributor',
				label: 'Contributor',
				cells: {
					enabled: true,
					edit_galleries: true,
					edit_other_galleries: false,
					publish_galleries: false,
					delete_galleries: false,
					delete_others_galleries: false,
					read_private_galleries: false,
					upload_files: true,
				},
			},
		]);
	});

	it('disables the permissions of a role whose Access is off, keeping their values', () => {
		const values = {
			editor: { enabled: false, edit_galleries: true },
			contributor: { enabled: '1' },
		};

		const [tab] = roleMatrixTabs(LITE_CONFIG, values);

		expect(tab.rows[0].cells).toEqual({
			enabled: false,
			edit_galleries: { checked: true, disabled: true },
			edit_other_galleries: { checked: false, disabled: true },
			publish_galleries: { checked: false, disabled: true },
			delete_galleries: { checked: false, disabled: true },
			delete_others_galleries: { checked: false, disabled: true },
			read_private_galleries: { checked: false, disabled: true },
			upload_files: null,
		});
		// A stored PHP truthy Access counts as on.
		expect(tab.rows[1].cells.enabled).toBe(true);
		expect(tab.rows[1].cells.upload_files).toBe(false);
	});

	it('has no Albums tab without album role fields (Pro Albums missing)', () => {
		expect(roleMatrixTabs(LITE_CONFIG, {}).map((tab) => tab.value)).toEqual(
			['gallery']
		);
	});

	it('adds an Albums tab, without Upload, on the album keys', () => {
		const values = {
			editor_album: { enabled: true, publish_albums: true },
		};

		const tabs = roleMatrixTabs(WITH_ALBUMS, values);

		expect(tabs.map((tab) => [tab.value, tab.label])).toEqual([
			['gallery', 'Galleries'],
			['album', 'Albums'],
		]);
		expect(tabs[1].columns).toEqual([
			{ id: 'enabled', label: 'Access' },
			{ id: 'edit_albums', label: 'Edit own' },
			{ id: 'edit_others_albums', label: 'Edit others' },
			{ id: 'publish_albums', label: 'Publish' },
			{ id: 'delete_albums', label: 'Delete own' },
			{ id: 'delete_others_albums', label: 'Delete others' },
			{ id: 'read_private_albums', label: 'Private' },
		]);
		expect(
			tabs[1].rows.map(({ id, label, cells }) => ({ id, label, cells }))
		).toEqual([
			{
				id: 'editor_album',
				label: 'Editor',
				cells: {
					enabled: true,
					edit_albums: false,
					edit_others_albums: false,
					publish_albums: true,
					delete_albums: false,
					delete_others_albums: false,
					read_private_albums: false,
				},
			},
		]);
	});

	it('returns null when a role field has a permission or group the matrix has no column for', () => {
		const extraCap = {
			option: 'modula_roles',
			fields: [
				roleField('editor', 'Editor', 'gallery', [
					...GALLERY_CAPS,
					'manage_gallery_tags',
				]),
			],
		};
		const unknownGroup = {
			option: 'modula_roles',
			fields: [
				...LITE_CONFIG.fields,
				roleField('editor_proof', 'Editor', 'proofing', []),
			],
		};

		expect(roleMatrixTabs(extraCap, {})).toBeNull();
		expect(roleMatrixTabs(unknownGroup, {})).toBeNull();
	});

	it('returns null for role fields not named `{role}.enabled` with `{role}.{permission}` children', () => {
		const access = roleField('editor', 'Editor', 'gallery', GALLERY_CAPS);
		const otherRoleChild = {
			...access,
			fields: [{ type: 'toggle', name: 'author.edit_galleries' }],
		};

		for (const field of [
			{ ...access, name: 'editor.access' },
			{ ...access, name: 'editor' },
			otherRoleChild,
		]) {
			expect(
				roleMatrixTabs({ option: 'modula_roles', fields: [field] }, {})
			).toBeNull();
		}
	});
});

// The old role card's Access switch set every permission of the role to its
// own value (RoleField's onMainToggleChange); saving must store the same.
describe('roleMatrixEdit', () => {
	it('stores a permission cell under `{role}.{permission}`', () => {
		expect(
			roleMatrixEdit(
				WITH_ALBUMS,
				{},
				'editor_album',
				'publish_albums',
				true
			)
		).toEqual({ name: 'editor_album.publish_albums', value: true });
	});

	it('turns Access off with every permission of the role, Upload included', () => {
		const values = {
			contributor: {
				enabled: true,
				edit_galleries: true,
				publish_galleries: true,
				upload_files: true,
			},
		};

		expect(
			roleMatrixEdit(LITE_CONFIG, values, 'contributor', 'enabled', false)
		).toEqual({
			name: 'contributor',
			value: {
				enabled: false,
				edit_galleries: false,
				edit_other_galleries: false,
				publish_galleries: false,
				delete_galleries: false,
				delete_others_galleries: false,
				read_private_galleries: false,
				upload_files: false,
			},
		});
	});

	it('turns Access on with every permission, on the album keys for an album row', () => {
		expect(
			roleMatrixEdit(WITH_ALBUMS, {}, 'editor_album', 'enabled', true)
		).toEqual({
			name: 'editor_album',
			value: {
				enabled: true,
				edit_albums: true,
				edit_others_albums: true,
				publish_albums: true,
				delete_albums: true,
				delete_others_albums: true,
				read_private_albums: true,
			},
		});
	});
});
