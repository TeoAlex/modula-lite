const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const { wordpress } = require('./wordpress-driver.cjs');

// Pro ticket album-role-capabilities/01: albums switch to album capabilities
// while Roles and Albums are active. On a site that already has albums (the
// fixture creates two), an editor keeps album access through the one-time
// migration, and a Modula Settings save changes album capabilities without
// touching gallery ones. A fresh install without albums grants album
// capabilities to administrators only; Pro's
// includes/extensions/roles/scripts/test-album-role-capabilities.php covers
// that, since a site without albums can't be staged here.
const dir = process.env.MODULA_E2E_RUN_DIR;
const mode = process.env.MODULA_E2E_MODE;
const SETTINGS = '/wp-admin/edit.php?post_type=modula-gallery&page=modula';
const ROLES_ROUTE = '/modula-best-grid-gallery/v1/general-settings';
const ALL_ALBUM_CAPS = [
	'edit_albums',
	'edit_others_albums',
	'edit_published_albums',
	'edit_private_albums',
	'publish_albums',
	'read_private_albums',
	'delete_albums',
	'delete_others_albums',
	'delete_published_albums',
	'delete_private_albums',
].sort();

test.describe.configure({ mode: 'serial' });
test.skip(mode !== 'pro', 'Album role capabilities are a Pro feature.');

let fixture;
test.beforeAll(() => {
	if (mode !== 'pro') {
		return;
	}
	const environment = JSON.parse(
		fs.readFileSync(path.join(dir, 'environment.json'))
	);
	// Pro skipped: the migration must wait for the first real request.
	fixture = wordpress('album-role-capabilities', { MODULA_E2E_MODE: mode }, [
		`--skip-plugins=${path.dirname(environment.plugins.pro)}`,
	]);
});

function state() {
	return wordpress('album-role-capabilities-state', {
		MODULA_E2E_MODE: mode,
	});
}

/**
 * Editor REST status for reading a post in the edit context.
 *
 * @param {import('@playwright/test').APIRequestContext} request
 * @param {string}                                       type
 * @param {number}                                       id
 * @return {Promise<number>}
 */
async function editStatus(request, type, id) {
	const response = await request.get(
		`/wp-json/wp/v2/${type}/${id}?context=edit`,
		{ headers: fixture.editor_headers }
	);
	return response.status();
}

/**
 * @param {import('@playwright/test').APIRequestContext} request
 * @param {'admin'|'editor'}                             owner Album owner.
 * @return {Promise<number>}
 */
function albumStatus(request, owner) {
	return editStatus(request, 'modula-album', fixture.albums[owner]);
}

/**
 * Opens Modula Settings as the run administrator.
 *
 * @param {import('@playwright/test').Page} page
 */
async function openSettings(page) {
	await page.goto(SETTINGS);
	await expect(
		page.getByRole('heading', { level: 1, name: 'Settings' })
	).toBeVisible();
}

test('an editor keeps album access when the update migrates a site with albums', async ({
	page,
	evidence,
}, testInfo) => {
	// The site as before the update: post capabilities only.
	expect(fixture.before.migrated).toBe(false);
	expect(fixture.before.editor_album_caps).toEqual([]);
	expect(fixture.before.editor_post_caps).toBe(true);

	const editor = await evidence.anonymous();
	try {
		// The first request with Pro runs the migration before any check.
		expect(await albumStatus(editor.request, 'admin')).toBe(200);
		const renamed = await editor.request.post(
			`/wp-json/wp/v2/modula-album/${fixture.albums.admin}`,
			{
				headers: fixture.editor_headers,
				data: { title: 'Modula E2E Album roles admin, renamed' },
			}
		);
		expect(renamed.status()).toBe(200);
		expect(await albumStatus(editor.request, 'editor')).toBe(200);
	} finally {
		await evidence.closeVisitor(editor);
	}
	// After the editor's checks, so the editor's request is the first one.
	await openSettings(page);

	const after = state();
	await testInfo.attach('after-migration.json', {
		body: JSON.stringify({ ...after, stored_roles: undefined }),
		contentType: 'application/json',
	});
	expect(after.migrated).toBe('1');
	expect([...after.editor_album_caps].sort()).toEqual(ALL_ALBUM_CAPS);
	expect(after.author_album_caps.sort()).toEqual(
		[
			'edit_albums',
			'edit_published_albums',
			'publish_albums',
			'delete_albums',
			'delete_published_albums',
		].sort()
	);
	expect(after.stored_roles.editor_album).toEqual({
		enabled: true,
		edit_albums: true,
		edit_others_albums: true,
		publish_albums: true,
		delete_albums: true,
		delete_others_albums: true,
		read_private_albums: true,
	});
});

test("saving album permissions changes the editor's album capabilities only", async ({
	page,
	evidence,
}, testInfo) => {
	const before = state();
	const editor = await evidence.anonymous();
	try {
		const galleryBefore = await editStatus(
			editor.request,
			'modula-gallery',
			fixture.gallery
		);

		// The Settings form sends every role; turn off one album toggle.
		const changed = structuredClone(before.stored_roles);
		changed.editor_album.edit_others_albums = false;
		await openSettings(page);
		const saved = await page.evaluate(
			({ route, roles }) =>
				window.wp.apiFetch({
					path: route,
					method: 'POST',
					data: { modula_roles: roles },
				}),
			{ route: ROLES_ROUTE, roles: changed }
		);
		expect(saved.modula_roles.editor_album.edit_others_albums).toBe(false);

		const after = state();
		await testInfo.attach('after-save.json', {
			body: JSON.stringify({ ...after, stored_roles: undefined }),
			contentType: 'application/json',
		});
		expect(after.editor_album_caps).not.toContain('edit_others_albums');
		expect(after.editor_album_caps).toContain('edit_albums');
		expect(after.editor_can).toEqual(before.editor_can);

		expect(await albumStatus(editor.request, 'admin')).toBe(403);
		expect(await albumStatus(editor.request, 'editor')).toBe(200);
		expect(
			await editStatus(editor.request, 'modula-gallery', fixture.gallery)
		).toBe(galleryBefore);
	} finally {
		await evidence.closeVisitor(editor);
	}
});
