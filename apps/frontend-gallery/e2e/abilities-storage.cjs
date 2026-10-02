/* Real HTTP MCP; shared runner owns the actor, synthetic files and provider objects. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { request } = require('@playwright/test');
module.exports = async ({ write, env, mode, password, runDir }) => {
	const fixture = JSON.parse(
		fs.readFileSync(path.join(runDir, mode, 'abilities-storage.json'))
	);
	const run = env.MODULA_E2E_RUN;
	const http = await request.newContext({
		baseURL: 'http://localhost:10003',
	});
	let session;
	try {
		await http.get('/wp-login.php');
		await http.post('/wp-login.php', {
			form: {
				log: run,
				pwd: password,
				'wp-submit': 'Log In',
				testcookie: '1',
			},
		});
		const nonce = (
			await (
				await http.get('/wp-admin/admin-ajax.php?action=rest-nonce')
			).text()
		).trim();
		assert.match(nonce, /^[a-f0-9]{10}$/);
		const headers = () => ({
			'X-WP-Nonce': nonce,
			'X-Modula-E2E-Run': run,
			'X-Modula-E2E-Storage': run,
			...(session ? { 'Mcp-Session-Id': session } : {}),
		});
		const rpc = async (method, params) => {
			const response = await http.post(
				'/wp-json/mcp/mcp-adapter-default-server',
				{
					headers: headers(),
					data: { jsonrpc: '2.0', id: 1, method, params },
				}
			);
			assert.equal(
				response.status(),
				200,
				`${method} ${params?.arguments?.ability_name || ''}: ${await response.text()}`
			);
			session = response.headers()['mcp-session-id'] || session;
			const body = await response.json();
			assert.equal(body.error, undefined, JSON.stringify(body));
			return body.result;
		};
		const call = async (name, parameters) => {
			const result = await rpc('tools/call', {
				name: 'mcp-adapter-execute-ability',
				arguments: { ability_name: `modula/${name}`, parameters },
			});
			const body =
				result.structuredContent || JSON.parse(result.content[0].text);
			assert.notEqual(result.isError, true, JSON.stringify(body));
			assert.notEqual(body.success, false, JSON.stringify(body));
			return body.data;
		};
		await rpc('initialize', {
			protocolVersion: '2025-06-18',
			capabilities: {},
			clientInfo: { name: 'Storage and file abilities', version: '1' },
		});
		const read = await call('read-attachment-file', { id: fixture.id });
		const input = {
			id: fixture.id,
			revision: read.file.revision,
			request_id: `${run}-${mode}-file-http`,
			filename: 'replacement.jpg',
			content_base64: fixture.content_base64,
		};
		const concurrent = await Promise.all([
			call('replace-attachment-file', input),
			call('replace-attachment-file', input),
		]);
		assert.ok(
			concurrent.some((r) => r.status === 'succeeded'),
			JSON.stringify(concurrent)
		);
		const saved = await call('recover-request', {
			request_id: input.request_id,
		});
		assert.equal(saved.status, 'succeeded');
		assert.deepEqual(await call('replace-attachment-file', input), saved);
		const hash = crypto
			.createHash('sha256')
			.update(Buffer.from(fixture.content_base64, 'base64'))
			.digest('hex');
		const bytes = await http.get(fixture.url + '?e2e=' + run);
		assert.equal(
			crypto
				.createHash('sha256')
				.update(await bytes.body())
				.digest('hex'),
			hash
		);
		const media = await http.get(
			`/wp-json/wp/v2/media/${fixture.id}?context=edit`,
			{ headers: headers() }
		);
		assert.equal(media.status(), 200);
		assert.equal((await media.json()).title.raw, 'Preserved shared title');
		const output = {
			replacement: saved,
			sha256: hash,
			id: fixture.id,
			galleries: fixture.galleries,
			page: fixture.page,
		};
		const anonymous = await request.newContext({
			baseURL: 'http://localhost:10003',
		});
		try {
			const denied = await anonymous.post(
				'/wp-json/mcp/mcp-adapter-default-server',
				{
					headers: { 'X-Modula-E2E-Run': run },
					data: {
						jsonrpc: '2.0',
						id: 1,
						method: 'tools/call',
						params: {
							name: 'mcp-adapter-execute-ability',
							arguments: {
								ability_name: 'modula/recover-request',
								parameters: { request_id: input.request_id },
							},
						},
					},
				}
			);
			assert.equal(denied.status(), 401);
			output.anonymous_recovery_denied = true;
		} finally {
			await anonymous.dispose();
		}
		if (mode === 'pro') {
			const browse = await call('browse-storage', {
				connection_id: fixture.connection_id,
				prefix: fixture.remote_prefix,
				per_page: 1,
			});
			assert.equal(browse.entries.length, 1);
			assert.ok(browse.next_cursor);
			const ingest = {
				request_id: `${run}-${mode}-ingest-http`,
				connection_id: fixture.connection_id,
				key: fixture.remote_key,
				revision: browse.revision,
			};
			const results = await Promise.all([
				call('ingest-storage-object', ingest),
				call('ingest-storage-object', ingest),
			]);
			assert.ok(
				results.some((r) => r.status === 'succeeded'),
				JSON.stringify(results)
			);
			const ingested = await call('recover-request', {
				request_id: ingest.request_id,
			});
			assert.equal(ingested.status, 'succeeded');
			assert.deepEqual(
				await call('ingest-storage-object', ingest),
				ingested
			);
			const id = ingested.storage.attachment_id;
			const library = await http.get(
				`/wp-json/wp/v2/media/${id}?context=edit`,
				{ headers: headers() }
			);
			assert.equal(library.status(), 200);
			assert.equal((await library.json()).id, id);
			const remove = {
				request_id: `${run}-${mode}-uningest-http`,
				id,
				revision: (await call('read-attachment', { id })).attachment
					.revision,
				storage_revision: (
					await call('list-storage-connections', { page: 1 })
				).revision,
			};
			const removed = await call('uningest-storage-object', remove);
			assert.equal(removed.status, 'succeeded');
			assert.deepEqual(
				await call('uningest-storage-object', remove),
				removed
			);
			const after = await call('browse-storage', {
				connection_id: fixture.connection_id,
				prefix: fixture.remote_prefix,
				per_page: 100,
			});
			assert.ok(
				after.entries.some(
					(r) => r.key === fixture.remote_key && r.attachment_id === 0
				)
			);
			output.storage = { ingested, removed, remote_preserved: true };
		}
		write(`${mode}/abilities-storage-http.json`, output);
	} finally {
		await http.dispose();
	}
};
