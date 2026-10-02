const { test, expect } = require('./evidence.cjs');
const { native, mcp, toolData } = require('./abilities-client.cjs');
const fs = require('fs');
const path = require('path');
const dir = process.env.MODULA_E2E_RUN_DIR;
const mode = process.env.MODULA_E2E_MODE;
const result = JSON.parse(
	fs.readFileSync(path.join(dir, mode, 'abilities-media.json'))
);
const prefix = `${process.env.MODULA_E2E_RUN}-${mode}-media-mcp`;
async function call(page, name, input, session) {
	return toolData(
		await mcp(
			page,
			'tools/call',
			{
				name: 'mcp-adapter-execute-ability',
				arguments: {
					ability_name: `modula/${name}`,
					parameters: input,
				},
			},
			session
		)
	).data;
}
async function rest(page, route, method = 'GET', data) {
	return page.evaluate(
		({ route: routePath, method: httpMethod, data: payload }) =>
			window.wp.apiFetch({
				path: routePath,
				method: httpMethod,
				...(payload ? { data: payload } : {}),
			}),
		{ route, method, data }
	);
}
test('MCP organizer mutations preserve identities, permissions, replay and media bytes', async ({
	page,
	evidence,
}) => {
	expect(
		JSON.parse(
			fs.readFileSync(
				path.join(dir, mode, 'abilities-media-native-only.json')
			)
		).adapter_loaded
	).toBe(false);
	await page.goto(result.galleries[0].editor_url);
	await expect(page.locator('main .modula-masonry-react')).toBeVisible();
	const session = (
		await mcp(page, 'initialize', {
			protocolVersion: '2025-06-18',
			capabilities: {},
			clientInfo: { name: 'Media E2E', version: '1' },
		})
	).session;
	const revision = async () =>
		(await call(page, 'list-media-folders', { page: 1 }, session)).revision;
	const input = {
		request_id: `${prefix}-create`,
		revision: await revision(),
		name: `${prefix}-folder`,
	};
	const parallel = await Promise.all([
		call(page, 'create-media-folder', input, session),
		call(page, 'create-media-folder', input, session),
	]);
	expect(parallel.map((r) => r.status)).toContain('succeeded');
	const created = await call(page, 'create-media-folder', input, session);
	expect(created.status).toBe('succeeded');
	expect(
		(
			await call(
				page,
				'list-media-folders',
				{ search: input.name },
				session
			)
		).total
	).toBe(1);
	const id = created.folder.id;
	const changed = await call(
		page,
		'create-media-folder',
		{ ...input, name: `${prefix}-different` },
		session
	);
	expect(changed.code).toBe('request_payload_mismatch');
	const assign = {
		request_id: `${prefix}-assign`,
		id: result.attachment_id,
		object_type: 'attachment',
		folder_id: id,
		revision: await revision(),
	};
	const assigned = await call(page, 'assign-media-folder', assign, session);
	expect(assigned.status).toBe('succeeded');
	expect(await call(page, 'assign-media-folder', assign, session)).toEqual(
		assigned
	);
	const members = await call(
		page,
		'list-attachments',
		{ folder_id: id, per_page: 1 },
		session
	);
	expect(members.total).toBe(1);
	expect(members.attachments[0].id).toBe(result.attachment_id);
	const updated = await call(
		page,
		'update-media-folder',
		{
			request_id: `${prefix}-rename`,
			id,
			revision: await revision(),
			changes: { name: `${prefix}-renamed` },
		},
		session
	);
	expect(updated.status).toBe('succeeded');
	await page.goto('/wp-admin/upload.php?page=wpchill-folders');
	const label = page
		.locator('.wpchill-folders-tree__label')
		.filter({ hasText: `${prefix}-renamed` });
	await expect(label).toBeVisible();
	await label.click();
	await expect(
		page.getByText('Later library title', { exact: true })
	).toBeVisible();
	await evidence.capture(page, 'organizer-assigned-member');
	await page.reload();
	await expect(
		page
			.locator('.wpchill-folders-tree__label')
			.filter({ hasText: `${prefix}-renamed` })
	).toBeVisible();
	await page.goto(result.galleries[0].editor_url);
	await expect(page.locator('main .modula-masonry-react')).toBeVisible();
	const before = await revision();
	await rest(page, `/wpchill-folders/v1/folders/${id}`, 'PATCH', {
		name: `${prefix}-human`,
	});
	const stale = await call(
		page,
		'update-media-folder',
		{
			request_id: `${prefix}-stale`,
			id,
			revision: before,
			changes: { name: `${prefix}-lost` },
		},
		session
	);
	expect(stale.status).toBe('conflict');
	const raceInput = {
		request_id: `${prefix}-folder-race`,
		id,
		revision: await revision(),
		changes: { name: `${prefix}-ability` },
	};
	const folderRace = await Promise.all([
		call(page, 'update-media-folder', raceInput, session),
		page.evaluate(
			async ({ id: folderId, name }) => {
				await new Promise((resolve) => setTimeout(resolve, 250));
				return window.wp.apiFetch({
					path: `/wpchill-folders/v1/folders/${folderId}`,
					method: 'PATCH',
					data: { name },
				});
			},
			{ id, name: `${prefix}-human-after-lock` }
		),
	]);
	expect(folderRace[0].status).toBe('succeeded');
	expect(
		(
			await call(
				page,
				'list-media-folders',
				{ search: `${prefix}-human-after-lock` },
				session
			)
		).folders[0].id
	).toBe(id);
	expect(await call(page, 'update-media-folder', raceInput, session)).toEqual(
		folderRace[0]
	);
	const remove = {
		request_id: `${prefix}-delete`,
		id,
		revision: await revision(),
	};
	const deleted = await call(page, 'delete-media-folder', remove, session);
	expect(deleted.status).toBe('succeeded');
	expect(
		await call(
			page,
			'recover-request',
			{ request_id: remove.request_id },
			session
		)
	).toEqual(deleted);
	expect(await call(page, 'delete-media-folder', remove, session)).toEqual(
		deleted
	);
	expect(
		(
			await call(
				page,
				'read-attachment',
				{ id: result.attachment_id },
				session
			)
		).attachment.folder_id
	).toBe(0);
	await page.goto('/wp-admin/upload.php?page=wpchill-folders');
	await expect(
		page
			.locator('.wpchill-folders-tree__label')
			.filter({ hasText: `${prefix}-human` })
	).toHaveCount(0);
});

test('MCP shared attachment text survives both gallery editors and anonymous rendering', async ({
	page,
	evidence,
}) => {
	await page.goto(result.galleries[0].editor_url);
	await expect(page.locator('main .modula-masonry-react')).toBeVisible();
	const session = (
		await mcp(page, 'initialize', {
			protocolVersion: '2025-06-18',
			capabilities: {},
			clientInfo: { name: 'Attachment E2E', version: '1' },
		})
	).session;
	const before = [];
	for (const gallery of result.galleries) {
		before.push(
			await rest(page, `/modula/v2/gallery/${gallery.id}/images`)
		);
	}
	const id = result.attachment_id;
	const read = await call(page, 'read-attachment', { id }, session);
	const text = {
		title: `MCP shared title ${mode}`,
		description: `<p>MCP shared description ${mode}</p>`,
		caption: `MCP shared caption ${mode}`,
		alt: `MCP shared alt ${mode}`,
	};
	const input = {
		request_id: `${prefix}-text`,
		id,
		revision: read.attachment.revision,
		text,
	};
	const saved = await call(page, 'update-attachment-text', input, session);
	expect(saved.status).toBe('succeeded');
	expect(saved.attachment.text).toEqual(text);
	expect(
		await call(
			page,
			'recover-request',
			{ request_id: input.request_id },
			session
		)
	).toEqual(saved);
	const usage = await call(
		page,
		'read-attachment-usage',
		{ id, per_page: 1 },
		session
	);
	expect(usage.total).toBe(3);
	expect(usage.usages).toHaveLength(1);
	expect(usage.scope).toContain('not covered');
	for (const [index, gallery] of result.galleries.entries()) {
		await page.goto(gallery.editor_url);
		await expect(page.locator('main .modula-masonry-react')).toBeVisible();
		const items = (
			await rest(
				page,
				`/modula/v2/gallery/${gallery.id}/bootstrap?context=settings_editor`
			)
		).items;
		expect(items.map((row) => row.id)).toEqual(
			before[index].map((row) => row.id)
		);
		expect(items[0]).toMatchObject({
			title: text.title,
			alt: text.alt,
			description: text.description,
		});
		await page
			.getByRole('button', { name: 'Gallery layout', exact: true })
			.click();
		const savedResponse = page.waitForResponse(
			(response) =>
				response
					.url()
					.includes(`/modula/v2/gallery/${gallery.id}/settings`) &&
				response.request().method() !== 'GET' &&
				response.status() === 200
		);
		await page
			.getByRole('spinbutton', { name: 'Value', exact: true })
			.fill('27');
		await page
			.getByRole('spinbutton', { name: 'Value', exact: true })
			.press('Tab');
		await savedResponse;
		await expect(
			page.locator('.modula-gallery-takeover__topbar-save-status')
		).toHaveText('Saved');
		await page.reload();
		await expect(page.locator('main .modula-masonry-react')).toBeVisible();
		expect(
			(
				await rest(
					page,
					`/modula/v2/gallery/${gallery.id}/bootstrap?context=settings_editor`
				)
			).items[0].alt
		).toBe(text.alt);
	}
	const visitor = await evidence.anonymous();
	try {
		const publicPage = await visitor.newPage();
		await publicPage.goto(result.page);
		for (const gallery of result.galleries) {
			const root = publicPage.locator(`#modula-${gallery.id}`);
			await root.scrollIntoViewIfNeeded();
			await expect(
				root.getByRole('img', { name: text.alt, exact: true })
			).toBeVisible();
			await expect(root.locator('.modula-item')).toHaveCount(1);
		}
		const denied = await publicPage.request.post(
			'/wp-json/mcp/mcp-adapter-default-server',
			{
				headers: { 'X-Modula-E2E-Run': process.env.MODULA_E2E_RUN },
				data: {
					jsonrpc: '2.0',
					id: 1,
					method: 'tools/call',
					params: {
						name: 'mcp-adapter-execute-ability',
						arguments: {
							ability_name: 'modula/read-attachment',
							parameters: { id },
						},
					},
				},
			}
		);
		expect([401, 403]).toContain(denied.status());
		await evidence.capture(publicPage, 'shared-text-two-galleries');
	} finally {
		await visitor.close();
	}
	// Two simultaneous revisions: exactly one wins; the other reports a conflict.
	const current = await native(page, 'modula/read-attachment', { id });
	const updates = await Promise.all(
		['one', 'two'].map((suffix) =>
			call(
				page,
				'update-attachment-text',
				{
					request_id: `${prefix}-race-${suffix}`,
					id,
					revision: current.attachment.revision,
					text: { title: `Winner ${suffix}` },
				},
				session
			)
		)
	);
	expect(updates.map((row) => row.status).sort()).toEqual([
		'conflict',
		'succeeded',
	]);
	const raceInput = {
		request_id: `${prefix}-text-race`,
		id,
		revision: (await call(page, 'read-attachment', { id }, session))
			.attachment.revision,
		text: { title: 'Ability before human' },
	};
	const textRace = await Promise.all([
		call(page, 'update-attachment-text', raceInput, session),
		page.evaluate(async (attachmentId) => {
			await new Promise((resolve) => setTimeout(resolve, 250));
			return window.wp.apiFetch({
				path: `/wp/v2/media/${attachmentId}`,
				method: 'POST',
				data: { title: 'Human after locked write' },
			});
		}, id),
	]);
	expect(textRace[0].status).toBe('succeeded');
	expect(
		(await call(page, 'read-attachment', { id }, session)).attachment.text
			.title
	).toBe('Human after locked write');
	expect(
		await call(page, 'update-attachment-text', raceInput, session)
	).toEqual(textRace[0]);
	await rest(page, `/wp/v2/media/${id}`, 'POST', {
		title: `Later human ${mode}`,
	});
	expect(await call(page, 'update-attachment-text', input, session)).toEqual(
		saved
	);
	expect(
		(await call(page, 'read-attachment', { id }, session)).attachment.text
			.title
	).toBe(`Later human ${mode}`);
});
