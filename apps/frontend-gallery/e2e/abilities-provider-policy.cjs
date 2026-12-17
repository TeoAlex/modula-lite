/* Native and authenticated MCP policy matrix; the shared runner owns all fixtures. */
const assert = require('node:assert/strict');
const { request } = require('@playwright/test');
const { siteUrl } = require('./local-site.cjs');
module.exports = async ({ wordpress, write, env, mode, password }) => {
	const run = env.MODULA_E2E_RUN;
	const http = await request.newContext({
		baseURL: siteUrl(),
	});
	let session;
	let profile = 'baseline';
	let nonce;
	let deniedTarget;
	const evidence = [];
	const headers = () => ({
		'X-WP-Nonce': nonce,
		...(deniedTarget
			? { 'X-Modula-E2E-Deny-Target': String(deniedTarget) }
			: {}),
		'X-Modula-E2E-Run': run,
		'X-Modula-E2E-Policy': profile,
		'X-Modula-E2E-Folders':
			profile === 'folders-missing' || profile === 'compound'
				? 'missing-tables'
				: '',
		'MCP-Protocol-Version': '2025-06-18',
		...(session ? { 'Mcp-Session-Id': session } : {}),
	});
	async function rpcEnvelope(method, params) {
		const response = await http.post(
			'/wp-json/mcp/mcp-adapter-default-server',
			{
				headers: headers(),
				data: { jsonrpc: '2.0', id: 1, method, params },
			}
		);
		assert.equal(response.status(), 200, await response.text());
		session = response.headers()['mcp-session-id'] || session;
		const body = await response.json();
		return body;
	}
	async function rpc(method, params) {
		const body = await rpcEnvelope(method, params);
		assert.equal(body.error, undefined, JSON.stringify(body));
		return body.result;
	}
	async function call(abilityName, parameters) {
		const result = await rpc('tools/call', {
			name: 'mcp-adapter-execute-ability',
			arguments: { ability_name: abilityName, parameters },
		});
		const body =
			result.structuredContent || JSON.parse(result.content[0].text);
		assert.notEqual(result.isError, true, JSON.stringify(body));
		assert.notEqual(body.success, false, JSON.stringify(body));
		return body.data;
	}
	function assertRecommendation(outcome) {
		const commercial = (outcome.blockers || []).filter((blocker) =>
			['needs_pro', 'needs_plan_upgrade'].includes(blocker.reason)
		);
		if (outcome.status !== 'rejected' || commercial.length === 0) {
			assert.equal('recommendation' in outcome, false);
			return;
		}
		const recommendation = outcome.recommendation;
		assert.ok(recommendation);
		assert.equal(recommendation.feature, commercial[0].feature);
		assert.match(recommendation.id, /^rec_[a-f0-9]{32}$/);
		assert.ok(recommendation.message.length > 0);
		assert.ok(recommendation.relevance.length > 0);
		assert.equal(recommendation.action, 'view_upgrade_options');
		assert.equal(recommendation.hint, 'after_result');
		assert.match(
			recommendation.destination,
			/^https:\/\/wp-modula\.com\/pricing\//
		);
		if (commercial[0].reason === 'needs_pro') {
			assert.match(recommendation.relevance, /activate.*already/i);
		}
	}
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
		nonce = (
			await (
				await http.get('/wp-admin/admin-ajax.php?action=rest-nonce')
			).text()
		).trim();
		assert.match(nonce, /^[a-f0-9]{10}$/);
		for (profile of [
			'baseline',
			'unsupported',
			'non-callable',
			'partial',
			'duplicate',
			'plan-excluded',
			'disabled',
			'compound',
			'folders-missing',
		]) {
			const native = wordpress(
				'abilities-provider-policy',
				{
					MODULA_E2E_MODE: mode,
					MODULA_E2E_POLICY: profile,
					MODULA_E2E_FOLDERS:
						profile === 'folders-missing' || profile === 'compound'
							? 'missing-tables'
							: '',
				},
				['--skip-plugins=mcp-adapter']
			);
			write(`${mode}/provider-policy-${profile}-native.json`, native);
			await rpc('initialize', {
				protocolVersion: '2025-06-18',
				capabilities: {},
				clientInfo: {
					name: 'Modula provider policy regression',
					version: '1',
				},
			});
			const discovery = await call('modula/discover', { per_page: 100 });
			const operations = [...discovery.operations];
			for (let page = 2; page <= discovery.total_pages; page++) {
				operations.push(
					...(await call('modula/discover', { page, per_page: 100 }))
						.operations
				);
			}
			assert.deepEqual(operations, native.operations);
			const row = operations.find(
				(operation) => operation.name === 'modula/list-albums'
			);
			const listing = await call('modula/list-albums', {});
			assert.deepEqual(listing, native.listing);
			assertRecommendation(listing);
			for (const entry of native.read_only) {
				const outcome = await call(entry.operation, entry.input);
				assert.deepEqual(outcome, entry.outcome);
				assertRecommendation(outcome);
			}
			const mutationInput = {
				...native.mutation.input,
				request_id: `${native.mutation.input.request_id}-http`,
			};
			const mutation = await call(
				native.mutation.operation,
				mutationInput
			);
			assert.equal(mutation.status, 'rejected');
			assert.deepEqual(
				mutation.blockers,
				native.mutation.outcome.blockers
			);
			assertRecommendation(mutation);
			if (native.mutation.retained) {
				assert.deepEqual(
					await call(native.mutation.operation, mutationInput),
					mutation
				);
				assert.deepEqual(
					await call('modula/recover-request', {
						request_id: mutationInput.request_id,
					}),
					mutation
				);
				const conflict = await call(native.mutation.operation, {
					...mutationInput,
					revision: 'b'.repeat(64),
				});
				assert.equal(conflict.code, 'request_payload_mismatch');
				assert.equal('recommendation' in conflict, false);
			} else {
				assert.equal('recommendation' in mutation, false);
			}
			const watermark = native.read_only.find(
				(entry) => entry.operation === 'modula/read-watermark-state'
			);
			const invalid = await call(watermark.operation, {
				...watermark.input,
				unknown_feature: true,
			});
			assert.equal(invalid.code, 'invalid_input');
			assert.equal('recommendation' in invalid, false);
			const read = await call('modula/read-gallery', {
				id: native.read.gallery.id,
			});
			assert.deepEqual(read, native.read);
			if (['unsupported', 'non-callable', 'partial'].includes(profile)) {
				assert.equal(row.provider, 'modula-lite-album-explanation');
				assert.equal(row.availability, 'explanatory');
				assert.equal(listing.status, 'rejected');
				const expectedReasons = {
					unsupported: 'needs_pro_update',
					'non-callable': 'needs_service_update',
					partial:
						mode === 'lite' ? 'needs_pro' : 'needs_service_update',
				};
				const expected = expectedReasons[profile];
				assert.equal(listing.blockers[0].reason, expected);
				assert.deepEqual(listing.blockers, row.blockers);
				if (expected !== 'needs_pro') {
					assert.equal('recommendation' in listing, false);
				}
			}
			if (profile === 'duplicate') {
				assert.equal(
					operations.find(
						(operation) => operation.name === 'modula/read-gallery'
					).provider,
					'modula-lite-galleries'
				);
				assert.ok(
					native.rejected.some(
						(rejection) =>
							rejection.reason === 'duplicate_operation'
					)
				);
			}
			if (mode === 'pro' && profile === 'plan-excluded') {
				assert.ok(
					row.blockers.some(
						(blocker) => blocker.reason === 'needs_plan_upgrade'
					)
				);
			}
			if (mode === 'pro' && profile === 'disabled') {
				assert.ok(
					row.blockers.some(
						(blocker) => blocker.reason === 'needs_enable'
					)
				);
				assert.equal(row.availability, 'explanatory');
				assert.equal('recommendation' in listing, false);
			}
			if (profile === 'compound') {
				assert.ok(
					native.storage.some(
						(blocker) => blocker.reason === 'dependency_unavailable'
					)
				);
				if (mode === 'pro') {
					assert.deepEqual(
						native.compound
							.filter(
								(blocker) =>
									blocker.reason === 'needs_plan_upgrade'
							)
							.map((blocker) => blocker.feature)
							.sort(),
						['modula-albums', 'modula-defaults']
					);
				}
			}
			assert.equal(native.revoked_refused, true);
			deniedTarget = native.read.gallery.id;
			const revoked = await rpcEnvelope('tools/call', {
				name: 'mcp-adapter-execute-ability',
				arguments: {
					ability_name: 'modula/read-gallery',
					parameters: { id: deniedTarget },
				},
			});
			assert.ok(
				revoked.error || revoked.result?.isError,
				JSON.stringify(revoked)
			);
			assert.match(
				JSON.stringify(revoked),
				/permission|forbidden|not allowed/i
			);
			assert.equal(JSON.stringify(revoked).includes('"gallery":'), false);
			const deniedRead = await call(watermark.operation, watermark.input);
			assert.equal('recommendation' in deniedRead, false);
			assert.equal(deniedRead.blockers[0].reason, 'permission_denied');
			const deniedRecovery = await call('modula/recover-request', {
				request_id: mutationInput.request_id,
			});
			assert.equal(
				deniedRecovery.status,
				native.mutation.retained ? 'forbidden' : 'not_found'
			);
			assert.equal('recommendation' in deniedRecovery, false);
			const deniedMutation = await call(native.mutation.operation, {
				...mutationInput,
				request_id: `${mutationInput.request_id}-denied`,
			});
			assert.equal('recommendation' in deniedMutation, false);
			deniedTarget = undefined;
			assert.equal(native.pure, true);
			evidence.push({ profile, operations, listing, pure: native.pure });
			await http.delete('/wp-json/mcp/mcp-adapter-default-server', {
				headers: headers(),
			});
			session = undefined;
		}
		write(`${mode}/provider-policy-http.json`, evidence);
		profile = 'baseline';
		await rpc('initialize', {
			protocolVersion: '2025-06-18',
			capabilities: {},
			clientInfo: {
				name: 'Recommendation history regression',
				version: '1',
			},
		});
		await require('./abilities-recommendations.cjs')({
			wordpress,
			write,
			env,
			mode,
			call,
			setPolicy: (value) => {
				profile = value;
			},
			setDeniedTarget: (value) => {
				deniedTarget = value;
			},
		});
	} finally {
		if (session) {
			await http.delete('/wp-json/mcp/mcp-adapter-default-server', {
				headers: headers(),
			});
		}
		await http.dispose();
	}
};
