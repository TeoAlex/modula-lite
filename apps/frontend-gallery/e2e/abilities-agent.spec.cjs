const fs = require('fs');
const path = require('path');
// HTTP and fixture checks only, with no browser page: evidence.cjs requires a served plugin
// asset per test, which no page means none, so this spec attaches its own JSON evidence instead.
const { test, expect } = require('@playwright/test');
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

const none = {
	edit_posts: false,
	upload_files: false,
	manage_options: false,
	activate_plugins: false,
	modula_manage_settings: false,
	modula_toggle_extensions: false,
};
const granted = {
	edit_posts: true,
	upload_files: true,
	manage_options: false,
	activate_plugins: false,
	modula_manage_settings: true,
	modula_toggle_extensions: true,
};

test('Modula capabilities exist only while a Modula tool runs, and not after a failed call', () => {
	expect(fixture.window.before).toEqual(none);
	expect(fixture.window.during).toEqual(granted);
	// The grant reaches Modula objects and attachments, never core pages.
	expect(fixture.window.objects).toEqual({ attachment: true, page: false });
	expect(fixture.window.after_success).toEqual(none);
	expect(fixture.window.failed).toBe(true);
	expect(fixture.window.after_failure).toEqual(none);
	expect(fixture.window.core_after).toBe(403);
});

test('reading Modula settings grants the Modula capabilities, never WordPress administration', () => {
	expect(fixture.window.settings_during).toEqual(granted);
	// A nested core request during the call inherits the grant and is still refused.
	expect([401, 403]).toContain(fixture.window.core_settings);
	expect(fixture.window.after_settings).toEqual(none);
});

test('a refused call shows its reason code in the activity', () => {
	expect(fixture.activity).toContainEqual({
		tool: 'modula-read-diagnostics',
		ok: false,
		reason: 'modula_agent_permission_denied',
	});
	expect(fixture.activity).toContainEqual({
		tool: 'modula-read-site-settings',
		ok: true,
		reason: '',
	});
});

test('a read-only connection reads Modula settings but cannot change them', () => {
	expect(fixture.read_only).toEqual({
		read_listed: true,
		update_listed: false,
		extension_listed: false,
		read_ran: true,
	});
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
		// manage_options is never granted, so Diagnostics and proofing clients stay out of reach.
		const diagnostics = await client.rpc('tools/call', {
			name: 'modula-read-diagnostics',
			arguments: {},
		});
		expect(permissionDenied(diagnostics)).toBe(true);
		const debug = await client.rpc('tools/call', {
			name: 'modula-enable-debug-log',
			arguments: { request_id: fixture.prefix + 'debug' },
		});
		expect(permissionDenied(debug)).toBe(true);
		const proofingClient = await client.rpc('tools/call', {
			name: 'modula-create-proofing-client',
			arguments: {
				request_id: fixture.prefix + 'client',
				email: fixture.prefix + 'client@example.com',
			},
		});
		expect(permissionDenied(proofingClient)).toBe(true);
		// Per-object permission callbacks still decide: a page is not a gallery.
		const page = await client.rpc('tools/call', {
			name: 'modula-read-gallery',
			arguments: { id: fixture.page_id },
		});
		expect(permissionDenied(page)).toBe(true);
		Object.assign(evidence, {
			created,
			diagnostics: diagnostics.body,
			debug: debug.body,
			proofingClient: proofingClient.body,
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

test('the agent reads and changes Modula settings, and toggles only extensions in the package', async () => {
	const client = await basicMcp(fixture.login, fixture.password);
	const evidence = {};
	const call = async (name, args) =>
		toolData(await client.rpc('tools/call', { name, arguments: args }));
	const read = () => call('modula-read-site-settings', {});
	try {
		await client.rpc('initialize', {
			protocolVersion: '2025-06-18',
			capabilities: {},
			clientInfo: { name: 'Modula agent settings E2E', version: '1' },
		});
		const before = await read();
		expect(before.compatible_pro).toBe(mode === 'pro');
		evidence.before = before.settings;
		if (mode === 'pro') {
			await changeProSettings(call, read, before, evidence);
			await toggleExtension(call, read, evidence);
		} else {
			await changeLiteSettings(call, read, before, evidence);
		}
	} finally {
		await test.info().attach('agent-settings', {
			body: JSON.stringify(evidence, null, 2),
			contentType: 'application/json',
		});
		await client.close();
	}
});

/** Watermark position and Standalone slug change, recover, and go back through the agent. */
async function changeProSettings(call, read, before, evidence) {
	const original = {
		position: before.settings.modula_watermark?.watermark_position,
		slug: before.settings.modula_standalone?.gallery?.slug,
	};
	const position = original.position === 'center' ? 'top_left' : 'center';
	const updated = await call('modula-update-site-settings', {
		request_id: fixture.prefix + 'settings',
		revision: before.revision,
		settings: {
			modula_watermark: { watermark_position: position },
			modula_standalone: { gallery: { slug: fixture.slug } },
		},
	});
	expect(updated.status).toBe('succeeded');
	expect(
		await call('modula-recover-request', {
			request_id: fixture.prefix + 'settings',
		})
	).toEqual(updated);
	const after = await read();
	expect(after.settings.modula_watermark.watermark_position).toBe(position);
	expect(after.settings.modula_standalone.gallery.slug).toBe(fixture.slug);
	evidence.updated = updated;
	// Going back through the agent runs the Standalone rewrite refresh again; cleanup also restores the options.
	const restore = {};
	if (original.position) {
		restore.modula_watermark = { watermark_position: original.position };
	}
	if (original.slug) {
		restore.modula_standalone = { gallery: { slug: original.slug } };
	}
	if (Object.keys(restore).length === 0) {
		return;
	}
	const restored = await call('modula-update-site-settings', {
		request_id: fixture.prefix + 'settings-restore',
		revision: after.revision,
		settings: restore,
	});
	expect(restored.status).toBe('succeeded');
}

/** One extension in the package toggles and toggles back; one outside it is refused. */
async function toggleExtension(call, read, evidence) {
	expect(fixture.extension).not.toBeNull();
	const { slug, enabled } = fixture.extension;
	const toggle = async (suffix, state) =>
		call('modula-set-extension', {
			request_id: fixture.prefix + suffix,
			revision: (await read()).revision,
			extension: slug,
			enabled: state,
		});
	expect((await toggle('extension-first', !enabled)).status).toBe(
		'succeeded'
	);
	expect((await read()).extensions[slug].enabled).toBe(!enabled);
	expect((await toggle('extension-back', enabled)).status).toBe('succeeded');
	expect((await read()).extensions[slug].enabled).toBe(enabled);
	const unknown = await call('modula-set-extension', {
		request_id: fixture.prefix + 'extension-unknown',
		revision: (await read()).revision,
		// The input schema allows only lowercase letters and dashes after `modula-`.
		extension: 'modula-not-in-package',
		enabled: true,
	});
	expect([unknown.status, unknown.code]).toEqual([
		'rejected',
		'extension_unavailable',
	]);
	evidence.extension = { slug, enabled, unknown };
}

/** Lite: free settings change; premium groups and extension toggles explain the missing Pro. */
async function changeLiteSettings(call, read, before, evidence) {
	const author =
		before.settings.modula_image_licensing_option?.image_licensing_author;
	const updated = await call('modula-update-site-settings', {
		request_id: fixture.prefix + 'settings',
		revision: before.revision,
		settings: {
			modula_image_licensing_option: {
				image_licensing_author: fixture.slug,
			},
		},
	});
	expect(updated.status).toBe('succeeded');
	const after = await read();
	expect(
		after.settings.modula_image_licensing_option.image_licensing_author
	).toBe(fixture.slug);
	const premium = await call('modula-update-site-settings', {
		request_id: fixture.prefix + 'premium',
		revision: after.revision,
		settings: { modula_watermark: { watermark_position: 'center' } },
	});
	expect([premium.status, premium.code]).toEqual([
		'rejected',
		'feature_unavailable',
	]);
	const extension = await call('modula-set-extension', {
		request_id: fixture.prefix + 'extension-unknown',
		revision: after.revision,
		extension: 'modula-albums',
		enabled: true,
	});
	expect([extension.status, extension.code]).toEqual([
		'rejected',
		'feature_unavailable',
	]);
	Object.assign(evidence, { updated, premium, extension });
	if (author === undefined) {
		return;
	}
	const restored = await call('modula-update-site-settings', {
		request_id: fixture.prefix + 'settings-restore',
		revision: after.revision,
		settings: {
			modula_image_licensing_option: { image_licensing_author: author },
		},
	});
	expect(restored.status).toBe('succeeded');
}
