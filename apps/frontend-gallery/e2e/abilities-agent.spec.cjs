const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const { basicMcp, toolData } = require('./abilities-client.cjs');
const mode = process.env.MODULA_E2E_MODE;
const fixture = JSON.parse(
	fs.readFileSync(
		path.join(process.env.MODULA_E2E_RUN_DIR, mode, 'abilities-agent.json')
	)
);
// The adapter answers a failed ability permission check with an isError "Permission denied" result.
const permissionDenied = (response) =>
	response.status === 200 &&
	response.body.result?.isError === true &&
	/permission/i.test(response.body.result.content?.[0]?.text ?? '');

test('the Modula agent is one user with a read-only role, reused on repeat', () => {
	expect(fixture.login).toBe('modula-agent');
	expect(fixture.agents).toBe(1);
	expect(fixture.role_caps).toEqual({ read: true });
});

test('Modula capabilities exist only while a Modula tool runs, and not after a failed call', () => {
	const none = {
		edit_posts: false,
		upload_files: false,
		manage_options: false,
		activate_plugins: false,
	};
	expect(fixture.window.before).toEqual(none);
	expect(fixture.window.during).toEqual({
		edit_posts: true,
		upload_files: true,
		manage_options: false,
		activate_plugins: false,
	});
	// The grant reaches Modula objects and attachments, never core pages.
	expect(fixture.window.objects).toEqual({ attachment: true, page: false });
	expect(fixture.window.after_success).toEqual(none);
	expect(fixture.window.failed).toBe(true);
	expect(fixture.window.after_failure).toEqual(none);
	expect(fixture.window.core_after).toBe(403);
});

test('an agent Application Password uses Modula tools over MCP and nothing else', async () => {
	const client = await basicMcp(fixture.login, fixture.password);
	const evidence = {};
	try {
		for (const route of [
			'/wp-json/wp/v2/posts',
			'/wp-json/wp/v2/pages',
			'/wp-json/wp/v2/media',
			'/wp-json/wp/v2/users/me',
		]) {
			const response = await client.http.get(route);
			evidence[route] = response.status();
			expect([route, response.status()]).toEqual([route, 403]);
			expect((await response.json()).code).toBe('modula_agent_mcp_only');
		}
		// Some sites remove the users collection; then there is no route to reach at all.
		const users = await client.http.get('/wp-json/wp/v2/users');
		evidence['/wp-json/wp/v2/users'] = users.status();
		expect([
			[403, 'modula_agent_mcp_only'],
			[404, 'rest_no_route'],
		]).toContainEqual([users.status(), (await users.json()).code]);
		const initialized = await client.rpc('initialize', {
			protocolVersion: '2025-06-18',
			capabilities: {},
			clientInfo: { name: 'Modula agent E2E', version: '1' },
		});
		expect(initialized.status).toBe(200);
		expect(initialized.session).toBeTruthy();
		const listed = await client.rpc('tools/list', {});
		expect(listed.body.result.tools.map((tool) => tool.name)).toEqual(
			expect.arrayContaining([
				'modula-discover',
				'modula-create-gallery',
				'modula-read-gallery',
			])
		);
		const discovered = toolData(
			await client.rpc('tools/call', {
				name: 'modula-discover',
				arguments: { per_page: 1 },
			})
		);
		expect(discovered.capability_protocol).toBe(1);
		const input = {
			request_id: fixture.prefix + 'create',
			title: fixture.prefix + 'create',
			status: 'draft',
			attachment_ids: fixture.attachment_ids,
		};
		const created = toolData(
			await client.rpc('tools/call', {
				name: 'modula-create-gallery',
				arguments: input,
			})
		);
		expect(created.status).toBe('succeeded');
		const read = toolData(
			await client.rpc('tools/call', {
				name: 'modula-read-gallery',
				arguments: { id: created.gallery.id },
			})
		);
		expect(read.items.map((item) => item.id)).toEqual(
			fixture.attachment_ids
		);
		const viaGeneric = toolData(
			await client.rpc('tools/call', {
				name: 'mcp-adapter-execute-ability',
				arguments: {
					ability_name: 'modula/read-gallery',
					parameters: { id: created.gallery.id },
				},
			})
		);
		expect(viaGeneric.data.gallery.id).toBe(created.gallery.id);
		// manage_options is never granted, so site settings stay out of reach.
		const settings = await client.rpc('tools/call', {
			name: 'modula-update-site-settings',
			arguments: { request_id: fixture.prefix + 'settings' },
		});
		expect(permissionDenied(settings)).toBe(true);
		// Per-object permission callbacks still decide: a page is not a gallery.
		const page = await client.rpc('tools/call', {
			name: 'modula-read-gallery',
			arguments: { id: fixture.page_id },
		});
		expect(permissionDenied(page)).toBe(true);
		Object.assign(evidence, {
			created,
			settings: settings.body,
			page: page.body,
		});
		const afterCalls = await client.http.get('/wp-json/wp/v2/posts');
		expect(afterCalls.status()).toBe(403);
	} finally {
		await test.info().attach('agent-containment', {
			body: JSON.stringify(evidence, null, 2),
			contentType: 'application/json',
		});
		await client.close();
	}
});
