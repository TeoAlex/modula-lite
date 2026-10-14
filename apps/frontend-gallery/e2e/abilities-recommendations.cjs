/* Recommendation replay uses the existing policy MCP session and owned fixtures. */
const assert = require('node:assert/strict');
const path = require('node:path');
module.exports = async ({
	wordpress,
	write,
	env,
	mode,
	call,
	setPolicy,
	setDeniedTarget,
}) => {
	const fixtures = [];
	const modeTo = (next) => wordpress('mode', { MODULA_E2E_MODE: next });
	const save = (name, fixture) => {
		write(name, fixture);
		fixtures.push({ name, fixture });
	};
	const verifyNative = (name, adapter, policy, suffix) => {
		const result = wordpress(
			'abilities-recommendations-verify',
			{
				MODULA_E2E_RECOMMENDATION_FILE: path.join(
					env.MODULA_E2E_RUN_DIR,
					name
				),
				MODULA_E2E_POLICY: policy,
			},
			adapter ? [] : ['--skip-plugins=mcp-adapter']
		);
		assert.equal(result.passed, true);
		write(name.replace('.json', `-${suffix}.json`), result);
	};
	const verifyMcpHistory = async (entries) => {
		for (const entry of entries) {
			assert.deepEqual(
				await call(entry.operation, entry.input),
				entry.outcome
			);
			assert.deepEqual(
				await call('modula/recover-request', {
					request_id: entry.input.request_id,
				}),
				entry.outcome
			);
			for (const [requestId, history] of Object.entries(entry.history)) {
				if (!requestId.startsWith('batch_')) {
					continue;
				}
				const expected = { ...history.result };
				delete expected.recommendation;
				assert.deepEqual(
					await call('modula/recover-request', {
						request_id: requestId,
					}),
					expected
				);
			}
		}
	};
	try {
		modeTo('pro');
		for (const kind of ['included', 'recommended', 'legacy']) {
			const policy =
				kind === 'included'
					? 'recommendations-included'
					: 'plan-excluded';
			for (const adapter of [true, false]) {
				const name = `${mode}/recommendations-${kind}-${adapter ? 'adapter' : 'native'}.json`;
				const fixture = wordpress(
					'abilities-recommendations-prepare',
					{
						MODULA_E2E_RECOMMENDATION_KIND: kind,
						MODULA_E2E_RECOMMENDATION_PREFIX: `${mode}-${kind}-${adapter ? 'adapter' : 'native'}`,
						MODULA_E2E_POLICY: policy,
					},
					adapter ? [] : ['--skip-plugins=mcp-adapter']
				);
				save(name, fixture);
				verifyNative(name, adapter, 'plan-excluded', 'changed-plan');
			}
			setPolicy(policy);
			const template = fixtures[fixtures.length - 1].fixture.entries[0];
			const input = {
				...template.input,
				request_id: `${env.MODULA_E2E_RUN}-${mode}-${kind}-http-create`,
			};
			const outcome = await call('modula/create-gallery', input);
			assert.equal(outcome.status, 'succeeded');
			assert.equal('recommendation' in outcome, kind !== 'included');
			if (outcome.recommendation) {
				assert.equal(outcome.recommendation.feature, 'modula-albums');
				assert.match(
					outcome.recommendation.destination,
					/^https:\/\/wp-modula\.com\/pricing\//
				);
			}
			const read = await call('modula/read-gallery', {
				id: outcome.gallery.id,
			});
			const batchInput = {
				request_id: `${env.MODULA_E2E_RUN}-${mode}-${kind}-http-batch`,
				targets: [
					{
						id: outcome.gallery.id,
						revision: read.gallery.revision,
						metadata: { title: 'HTTP recommendation batch' },
					},
				],
			};
			const batchOutcome = await call(
				'modula/update-galleries',
				batchInput
			);
			assert.equal(batchOutcome.status, 'succeeded');
			assert.equal('recommendation' in batchOutcome, kind !== 'included');
			assert.ok(
				batchOutcome.targets.every((target) => !target.recommendation)
			);
			const name = `${mode}/recommendations-${kind}-http.json`;
			const entries = [
				{ operation: 'modula/create-gallery', input, outcome },
				{
					operation: 'modula/update-galleries',
					input: batchInput,
					outcome: batchOutcome,
				},
			];
			if (kind !== 'included') {
				const current = await call('modula/read-gallery', {
					id: outcome.gallery.id,
				});
				const patch = {
					id: outcome.gallery.id,
					revision: current.gallery.revision,
					settings: { general: { type: 'slider' } },
				};
				for (const [operation, rejectedInput, status] of [
					[
						'modula/remove-watermark',
						{
							id: outcome.gallery.id,
							attachment_id: input.attachment_ids[0],
							revision: 'a'.repeat(64),
							request_id: `${input.request_id}-watermark-rejected`,
						},
						'rejected',
					],
					[
						'modula/update-gallery',
						{
							...patch,
							request_id: `${input.request_id}-rejected`,
						},
						'rejected',
					],
					[
						'modula/update-galleries',
						{
							request_id: `${input.request_id}-rejected-batch`,
							targets: [patch],
						},
						'partial',
					],
				]) {
					const rejected = await call(operation, rejectedInput);
					assert.equal(rejected.status, status);
					assert.ok(rejected.recommendation);
					assert.ok(
						(rejected.targets || []).every(
							(target) => !target.recommendation
						)
					);
					entries.push({
						operation,
						input: rejectedInput,
						outcome: rejected,
					});
				}
			}
			write(name, {
				entries,
			});
			const fixture = wordpress('abilities-recommendations-capture', {
				MODULA_E2E_RECOMMENDATION_FILE: path.join(
					env.MODULA_E2E_RUN_DIR,
					name
				),
				MODULA_E2E_RECOMMENDATION_KIND: kind,
			});
			save(name, fixture);
		}
		modeTo('lite');
		setPolicy('baseline');
		for (const { name, fixture } of fixtures) {
			verifyNative(name, true, 'baseline', 'deactivated');
			verifyNative(name, false, 'baseline', 'deactivated-native');
			await verifyMcpHistory(fixture.entries);
			verifyNative(name, true, 'baseline', 'after-http');
			setDeniedTarget(fixture.entries[0].outcome.gallery.id);
			const denied = await call('modula/recover-request', {
				request_id: fixture.entries[0].input.request_id,
			});
			assert.equal(denied.status, 'forbidden');
			assert.equal('gallery' in denied, false);
			assert.equal('recommendation' in denied, false);
			setDeniedTarget(undefined);
		}
		modeTo('pro');
		setPolicy('recommendations-included');
		for (const { fixture } of fixtures) {
			await verifyMcpHistory(fixture.entries);
		}
		setPolicy('plan-excluded');
		const dedicated = fixtures
			.flatMap(({ fixture }) => fixture.entries)
			.find((entry) => entry.operation === 'modula/remove-watermark');
		const expiryInput = {
			...dedicated.input,
			request_id: `${env.MODULA_E2E_RUN}-${mode}-http-expiry-refusal`,
		};
		const expiryOutcome = await call(dedicated.operation, expiryInput);
		assert.equal(expiryOutcome.status, 'rejected');
		assert.ok(expiryOutcome.recommendation);
		const expiryName = `${mode}/recommendations-dedicated-http-expiry.json`;
		write(expiryName, {
			entries: [
				{
					operation: dedicated.operation,
					input: expiryInput,
					outcome: expiryOutcome,
				},
			],
		});
		wordpress('abilities-recommendations-capture', {
			MODULA_E2E_RECOMMENDATION_FILE: path.join(
				env.MODULA_E2E_RUN_DIR,
				expiryName
			),
			MODULA_E2E_RECOMMENDATION_KIND: 'expired',
		});
		const expiredRecovery = await call('modula/recover-request', {
			request_id: expiryInput.request_id,
		});
		const expiredReplay = await call(dedicated.operation, expiryInput);
		for (const outcome of [expiredRecovery, expiredReplay]) {
			assert.equal(outcome.status, 'expired');
			assert.equal('recommendation' in outcome, false);
		}
		write(expiryName, {
			input: expiryInput,
			expiredRecovery,
			expiredReplay,
		});
		write(`${mode}/recommendations-http-summary.json`, {
			passed: true,
			fixtures: fixtures.map(({ name }) => name),
			entries: fixtures.reduce(
				(count, { fixture }) => count + fixture.entries.length,
				0
			),
		});
	} finally {
		setDeniedTarget(undefined);
		setPolicy('baseline');
		modeTo(mode);
	}
};
