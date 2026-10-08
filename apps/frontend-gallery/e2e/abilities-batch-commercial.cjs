/* Multi-target aggregation at the native and authenticated official MCP seams. */
const assert = require('node:assert/strict');
const path = require('node:path');
const withMcp = require('./abilities-http.cjs');

function assertAggregate(outcome, expectedStatuses, commercial) {
	assert.equal(outcome.status, 'partial');
	assert.deepEqual(
		outcome.targets.map((target) => target.status),
		expectedStatuses
	);
	assert.equal('recommendation' in outcome, commercial);
	assert.ok(outcome.targets.every((target) => !target.recommendation));
	if (commercial) {
		assert.equal(outcome.recommendation.feature, 'modula-image-guardian');
		assert.equal(outcome.recommendation.action, 'view_upgrade_options');
		assert.equal(outcome.recommendation.hint, 'after_result');
	}
}

function assertSettingsBlockers(outcome, mode) {
	for (const target of outcome.targets) {
		assert.equal(target.code, 'feature_unavailable');
		assert.ok(
			target.blockers.some((b) => b.path === 'protection.protection')
		);
		assert.ok(target.blockers.some((b) => b.path === 'general.type'));
		if (mode === 'lite') {
			assert.ok(
				target.blockers.some(
					(b) =>
						b.path === 'hover.builder' &&
						b.value === 'cinematic-dark'
				)
			);
		}
	}
}

async function verifyHistory({
	call,
	native,
	setPolicy,
	setDeniedTarget,
	deniedId,
	input,
	outcome,
}) {
	setPolicy('recommendations-included');
	assert.deepEqual(await call('modula/update-galleries', input), outcome);
	assert.deepEqual(
		await call('modula/recover-request', {
			request_id: input.request_id,
		}),
		outcome
	);
	assert.deepEqual(
		native('modula/update-galleries', input, 'baseline'),
		outcome
	);
	assert.deepEqual(
		native(
			'modula/recover-request',
			{ request_id: input.request_id },
			'baseline'
		),
		outcome
	);
	const changed = {
		...input,
		targets: input.targets.slice(1),
	};
	assert.equal(
		(await call('modula/update-galleries', changed)).code,
		'request_payload_mismatch'
	);
	setDeniedTarget(deniedId);
	const denied = await call('modula/recover-request', {
		request_id: input.request_id,
	});
	assert.equal(denied.targets[0].status, 'forbidden');
	assert.equal('blockers' in denied.targets[0], false);
	assert.equal('gallery' in denied.targets[0], false);
	assert.deepEqual(denied.recommendation, outcome.recommendation);
	setDeniedTarget(undefined);
	assert.deepEqual(
		native(
			'modula/recover-request',
			{ request_id: input.request_id },
			'baseline',
			{ deny_id: deniedId }
		),
		denied
	);
	const expired = native(
		'modula/recover-request',
		{ request_id: input.request_id },
		'baseline',
		{ expires_at: outcome.expires_at }
	);
	assert.equal(expired.status, 'expired');
	assert.equal('recommendation' in expired, false);
}

module.exports = async (context) => {
	const { wordpress, write, env, mode, runDir } = context;
	const prepared = wordpress('abilities-batch-commercial-prepare');
	const file = `${mode}/batch-commercial-call.json`;
	const fixtureFile = path.join(runDir, file);
	const native = (operation, input, policy, extra = {}) => {
		write(file, { operation, input, ...extra });
		return wordpress(
			'abilities-batch-commercial-call',
			{ MODULA_E2E_BATCH_FILE: fixtureFile, MODULA_E2E_POLICY: policy },
			['--skip-plugins=mcp-adapter']
		);
	};
	const snapshot = () => {
		write(file, { ids: prepared.ids });
		return wordpress('abilities-batch-commercial-snapshot', {
			MODULA_E2E_BATCH_FILE: fixtureFile,
		});
	};
	const entries = [];
	await withMcp(context, async ({ call, setPolicy, setDeniedTarget }) => {
		for (const [transport, policy] of [
			['native', 'plan-excluded'],
			['native', 'disabled'],
			['http', 'plan-excluded'],
			['http', 'disabled'],
		]) {
			setPolicy(policy);
			const invoke = (operation, input, extra) =>
				transport === 'native'
					? native(operation, input, policy, extra)
					: call(operation, input);
			const before = snapshot();
			const targets = prepared.ids.map((id) => ({
				id,
				revision: before.galleries[id].read.gallery.revision,
			}));
			const locked = targets.slice(0, 2).map((target) => ({
				...target,
				metadata: { title: 'Refused aggregate metadata' },
				settings: {
					protection: { protection: true },
					general: { type: 'slider' },
					hover: { builder: prepared.premium_builder },
					layout: { gutter: 99 },
				},
			}));
			const prefix = `${env.MODULA_E2E_RUN}-${mode}-${transport}-${policy}-aggregate`;
			const multiple = {
				request_id: `${prefix}-multiple`,
				targets: locked,
			};
			const commercial = mode === 'lite' || policy === 'plan-excluded';
			const refused = await invoke('modula/update-galleries', multiple);
			assertAggregate(refused, ['rejected', 'rejected'], commercial);
			assertSettingsBlockers(refused, mode);
			assert.deepEqual(snapshot(), before);
			const mixed = {
				request_id: `${prefix}-mixed`,
				targets: [
					...locked,
					{ ...targets[2], settings: { layout: { gutter: 42 } } },
					{
						...targets[3],
						settings: { layout: { gutter: 'invalid' } },
					},
				],
			};
			const outcome = await invoke('modula/update-galleries', mixed);
			assertAggregate(
				outcome,
				['rejected', 'rejected', 'succeeded', 'rejected'],
				commercial
			);
			assert.equal(outcome.targets[3].code, 'invalid_input');
			const after = snapshot();
			for (const index of [0, 1, 3]) {
				const id = prepared.ids[index];
				assert.deepEqual(after.galleries[id], before.galleries[id]);
			}
			assert.equal(after.attachment, before.attachment);
			assert.equal(
				after.galleries[prepared.ids[2]].read.gallery.settings.layout
					.gutter,
				42
			);
			for (const [input, result] of [
				[multiple, refused],
				[mixed, outcome],
			]) {
				await verifyHistory({
					call,
					native,
					setPolicy,
					setDeniedTarget,
					deniedId: prepared.ids[0],
					input,
					outcome: result,
				});
				entries.push({ transport, policy, input, outcome: result });
			}
			assert.deepEqual(snapshot(), after);
			setPolicy('baseline');
			const restore = await call('modula/update-gallery', {
				request_id: `${prefix}-restore`,
				id: prepared.ids[2],
				revision:
					after.galleries[prepared.ids[2]].read.gallery.revision,
				settings: {
					layout: {
						gutter: before.galleries[prepared.ids[2]].read.gallery
							.settings.layout.gutter,
					},
				},
			});
			assert.equal(restore.status, 'succeeded');
		}
		const before = snapshot();
		const id = prepared.ids[0];
		const invalid = {
			request_id: `${env.MODULA_E2E_RUN}-${mode}-aggregate-technical`,
			targets: [
				{
					id,
					revision: before.galleries[id].read.gallery.revision,
					settings: { layout: { gutter: 'invalid' } },
				},
			],
		};
		const technical = await call('modula/update-galleries', invalid);
		assertAggregate(technical, ['rejected'], false);
		setDeniedTarget(id);
		const forbidden = await call('modula/update-galleries', {
			...invalid,
			request_id: `${invalid.request_id}-forbidden`,
			targets: [
				{
					id,
					revision: invalid.targets[0].revision,
					settings: { protection: { protection: true } },
				},
			],
		});
		assertAggregate(forbidden, ['forbidden'], false);
		assert.equal('blockers' in forbidden.targets[0], false);
		setDeniedTarget(undefined);
		assert.deepEqual(snapshot(), before);
		wordpress('mode', {
			MODULA_E2E_MODE: mode === 'lite' ? 'pro' : 'lite',
		});
		try {
			for (const entry of entries) {
				assert.deepEqual(
					await call('modula/update-galleries', entry.input),
					entry.outcome
				);
				assert.deepEqual(
					native(
						'modula/recover-request',
						{ request_id: entry.input.request_id },
						'baseline'
					),
					entry.outcome
				);
			}
			assert.deepEqual(snapshot(), before);
		} finally {
			wordpress('mode', { MODULA_E2E_MODE: mode });
		}
		write(`${mode}/abilities-batch-commercial.json`, {
			passed: true,
			entries,
			technical,
			forbidden,
		});
	});
};
