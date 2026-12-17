/* HTTP organization coverage and fresh-process recovery reuse the Local runner lifecycle. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { request } = require('@playwright/test');
const { siteUrl } = require('./local-site.cjs');
module.exports = async ({
	wordpress,
	write,
	env,
	runDir,
	mode,
	password,
	family,
}) => {
	const run = env.MODULA_E2E_RUN;
	const fixtureName =
		family === 'bound' ? 'abilities-storage' : 'abilities-media';
	const fixture = JSON.parse(
		fs.readFileSync(
			path.join(runDir, mode, `${fixtureName}-native-only.json`)
		)
	);
	const http = await request.newContext({
		baseURL: siteUrl(),
	});
	let session;
	let profile = '';
	let foldersProfile = '';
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
		const rpc = async (method, params) => {
			const response = await http.post(
				'/wp-json/mcp/mcp-adapter-default-server',
				{
					headers: {
						'X-WP-Nonce': nonce,
						'MCP-Protocol-Version': '2025-06-18',
						'X-Modula-E2E-Run': run,
						'X-Modula-E2E-Storage': run,
						'X-Modula-E2E-Organization-Profile': profile,
						'X-Modula-E2E-Folders': foldersProfile,
						...(session ? { 'Mcp-Session-Id': session } : {}),
					},
					data: { jsonrpc: '2.0', id: 1, method, params },
				}
			);
			assert.equal(response.status(), 200, await response.text());
			session = response.headers()['mcp-session-id'] || session;
			const body = await response.json();
			assert.equal(body.error, undefined, JSON.stringify(body));
			return body.result;
		};
		const call = async (name, parameters) => {
			const result = await rpc('tools/call', {
				name: 'mcp-adapter-execute-ability',
				arguments: { ability_name: name, parameters },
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
			clientInfo: { name: 'Organization ownership', version: '1' },
		});
		const output = {};
		const entries = [...(fixture.organization_retained || [])];
		if (family === 'collections') {
			const revision = async () =>
				(await call('modula/list-favorites', { page: 1 })).revision;
			const input = {
				request_id: `${run}-${mode}-collection-http`,
				revision: await revision(),
				name: `${run}-${mode}-collection-http`,
			};
			const created = await call('modula/create-collection', input);
			output.created = created;
			if (mode === 'lite') {
				assert.equal(created.status, 'rejected');
				assert.ok(
					created.blockers.some(
						(blocker) => blocker.reason === 'needs_pro'
					)
				);
			} else {
				assert.equal(
					created.status,
					'succeeded',
					JSON.stringify(created)
				);
				assert.deepEqual(
					await call('modula/create-collection', input),
					created
				);
				const id = created.collection.id;
				const label = {
					request_id: `${run}-collection-label-http`,
					revision: await revision(),
					id: fixture.attachment_id,
					collection_id: id,
				};
				const added = await call('modula/add-collection-member', label);
				assert.equal(added.status, 'succeeded');
				assert.equal(
					(await call('modula/list-collection-members', { id }))
						.attachments[0].id,
					fixture.attachment_id
				);
				profile = 'denied';
				const denied = await call('modula/add-collection-member', {
					...label,
					request_id: `${run}-collection-denied-http`,
					revision: await revision(),
				});
				assert.equal(denied.status, 'rejected');
				assert.ok(
					denied.blockers.some(
						(blocker) => blocker.reason === 'permission_denied'
					)
				);
				profile = '';
				const deletedInput = {
					request_id: `${run}-collection-delete-http`,
					id,
					revision: await revision(),
				};
				const deleted = await call(
					'modula/delete-collection',
					deletedInput
				);
				assert.equal(deleted.status, 'succeeded');
				assert.equal(
					(
						await call('modula/read-attachment', {
							id: fixture.attachment_id,
						})
					).attachment.id,
					fixture.attachment_id
				);
				entries.push({
					operation: 'modula/add-collection-member',
					input: label,
					outcome: added,
					deny: true,
				});
				entries.push({
					operation: 'modula/delete-collection',
					input: deletedInput,
					outcome: deleted,
					deny: true,
				});
				Object.assign(output, { added, denied, deleted });
			}
		}
		if (mode === 'pro') {
			write(`pro/${family}-retained-inputs.json`, entries);
			output.admission = wordpress('abilities-organization-admission', {
				MODULA_E2E_ORGANIZATION_FAMILY: family,
				MODULA_E2E_ORGANIZATION_PROFILE: 'admission-loss',
			});
			profile = 'admission-loss';
			const admissionId = `${run}-${family}-admission-http`;
			const admissionInput =
				family === 'bound'
					? {
							...entries[0].input,
							request_id: admissionId,
							title: admissionId,
							revision: (
								await call('modula/read-bind-target', {
									target: entries[0].input.target,
								})
							).revision,
						}
					: {
							request_id: admissionId,
							name: admissionId,
							revision: (
								await call('modula/list-favorites', { page: 1 })
							).revision,
						};
			const admissionOperation =
				family === 'bound'
					? 'modula/create-bound-gallery'
					: 'modula/create-collection';
			const rejected = await call(admissionOperation, admissionInput);
			assert.equal(rejected.status, 'rejected', JSON.stringify(rejected));
			assert.ok(rejected.blockers.length > 0);
			assert.deepEqual(
				await call('modula/recover-request', {
					request_id: admissionId,
				}),
				rejected
			);
			profile = '';
			output.admissionHttp = rejected;
			output.retained = [];
			try {
				for (const state of ['no-pro', 'no-folders', 'denied']) {
					wordpress('mode', {
						MODULA_E2E_MODE: state === 'no-pro' ? 'lite' : 'pro',
					});
					profile = state === 'no-pro' ? '' : state;
					const native = wordpress(
						'abilities-organization-retained',
						{
							MODULA_E2E_ORGANIZATION_FAMILY: family,
							MODULA_E2E_ORGANIZATION_PROFILE: profile,
						}
					);
					assert.equal(native.passed, true);
					assert.equal(native.pro_loaded, state !== 'no-pro');
					const outcomes = [];
					for (const entry of entries) {
						const recovered = await call('modula/recover-request', {
							request_id: entry.input.request_id,
						});
						assert.deepEqual(
							await call(entry.operation, entry.input),
							recovered
						);
						outcomes.push(recovered);
					}
					assert.deepEqual(outcomes, native.outcomes);
					if (family === 'collections' && state === 'no-pro') {
						const star = {
							request_id: `${run}-retained-free-star`,
							id: fixture.attachment_id,
							revision: (
								await call('modula/list-favorites', { page: 1 })
							).revision,
						};
						assert.equal(
							(await call('modula/add-favorite', star)).status,
							'succeeded'
						);
						assert.equal(
							(
								await call('modula/remove-favorite', {
									...star,
									request_id: `${run}-retained-free-unstar`,
									revision: (
										await call('modula/list-favorites', {
											page: 1,
										})
									).revision,
								})
							).status,
							'succeeded'
						);
					}
					output.retained.push({ state, native, outcomes });
				}
			} finally {
				profile = '';
				wordpress('mode', { MODULA_E2E_MODE: 'pro' });
			}
		}
		for (const state of ['absent', 'uninitialized']) {
			foldersProfile = state;
			const free = await call('modula/list-galleries', { page: 1 });
			assert.ok(Array.isArray(free.galleries));
			const blocked =
				family === 'bound'
					? await call('modula/read-bind-target', {
							target: { type: 'media_folder', folder_id: 1 },
						})
					: await call('modula/list-collections', { page: 1 });
			assert.equal(blocked.status, 'rejected');
			assert.ok(
				blocked.blockers.some(
					(blocker) => blocker.reason === 'dependency_unavailable'
				),
				JSON.stringify({ family, state, blocked })
			);
		}
		foldersProfile = '';
		write(`${mode}/abilities-${family}-ownership-http.json`, output);
	} finally {
		await http.dispose();
	}
};
