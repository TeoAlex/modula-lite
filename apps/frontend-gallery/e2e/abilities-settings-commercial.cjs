/* Focused settings requests through the official authenticated MCP adapter. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const withMcp = require('./abilities-http.cjs');

function recommendation(outcome, expected) {
	assert.equal(
		'recommendation' in outcome,
		expected,
		JSON.stringify(outcome)
	);
	if (!expected) {
		return;
	}
	assert.equal(outcome.recommendation.feature, 'modula-image-guardian');
	for (const key of ['id', 'message', 'relevance', 'action', 'destination']) {
		assert.equal(typeof outcome.recommendation[key], 'string');
		assert.ok(outcome.recommendation[key].length > 0);
	}
	assert.equal(outcome.recommendation.action, 'view_upgrade_options');
	assert.equal(outcome.recommendation.hint, 'after_result');
}

module.exports = async (context) => {
	const { wordpress, write, env, mode, runDir } = context;
	const fixture = JSON.parse(
		fs.readFileSync(
			path.join(runDir, mode, 'abilities-settings-native-only.json')
		)
	).commercial;
	const entries = [];
	await withMcp(context, async ({ call, setPolicy, setDeniedTarget }) => {
		for (const policy of ['baseline', 'plan-excluded', 'disabled']) {
			setPolicy(policy);
			const id = fixture.input.id;
			const before = await call('modula/read-gallery', { id });
			const input = {
				request_id: `${env.MODULA_E2E_RUN}-${mode}-${policy}-settings-mixed`,
				id,
				revision: before.gallery.revision,
				metadata: { title: 'Rejected mixed settings metadata' },
				settings: {
					protection: { protection: true },
					general: { type: 'slider' },
					hover: { builder: fixture.premium_builder },
					layout: { gutter: 98 },
				},
			};
			const outcome = await call('modula/update-gallery', input);
			assert.equal(outcome.status, 'rejected');
			assert.equal(outcome.code, 'feature_unavailable');
			const blockers = Object.fromEntries(
				outcome.blockers.map((blocker) => [blocker.path, blocker])
			);
			assert.equal(blockers['protection.protection'].value, true);
			assert.equal(blockers['general.type'].value, 'slider');
			assert.equal(
				blockers['protection.protection'].feature,
				'modula-image-guardian'
			);
			if (mode === 'lite') {
				assert.equal(blockers['hover.builder'].value, 'cinematic-dark');
				assert.equal(
					blockers['hover.builder'].feature,
					'hover-builder'
				);
				assert.equal(outcome.blockers.length, 3);
			} else {
				assert.equal(outcome.blockers.length, 2);
			}
			recommendation(
				outcome,
				mode === 'lite' || policy === 'plan-excluded'
			);
			assert.deepEqual(await call('modula/read-gallery', { id }), before);
			assert.deepEqual(
				await call('modula/update-gallery', input),
				outcome
			);
			assert.deepEqual(
				await call('modula/recover-request', {
					request_id: input.request_id,
				}),
				outcome
			);
			setPolicy('recommendations-included');
			assert.deepEqual(
				await call('modula/update-gallery', input),
				outcome
			);
			assert.equal(
				(
					await call('modula/update-gallery', {
						...input,
						settings: { layout: { gutter: 93 } },
					})
				).code,
				'request_payload_mismatch'
			);
			setDeniedTarget(id);
			const denied = await call('modula/recover-request', {
				request_id: input.request_id,
			});
			assert.equal(denied.status, 'forbidden');
			assert.equal('recommendation' in denied, false);
			setDeniedTarget(undefined);
			entries.push({ policy, input, outcome });
		}
		setPolicy('baseline');
		const id = fixture.input.id;
		const before = await call('modula/read-gallery', { id });
		for (const [index, settings] of [
			{ protection: { protection: 'true' } },
			{ protection: { invented: true } },
			{ general: { type: 'invented' } },
			{ hover: { builder: { cardEnterDelayMs: '77' } } },
		].entries()) {
			const invalid = await call('modula/update-gallery', {
				request_id: `${env.MODULA_E2E_RUN}-${mode}-settings-invalid-${index}`,
				id,
				revision: before.gallery.revision,
				settings,
			});
			assert.equal(invalid.status, 'rejected');
			assert.equal(invalid.code, 'invalid_input');
			assert.equal('recommendation' in invalid, false);
			assert.equal('blockers' in invalid, false);
		}
		assert.deepEqual(await call('modula/read-gallery', { id }), before);
		setDeniedTarget(id);
		const forbidden = await call('modula/update-gallery', {
			...entries[0].input,
			request_id: `${env.MODULA_E2E_RUN}-${mode}-settings-denied`,
		});
		assert.equal(forbidden.status, 'forbidden');
		assert.equal('recommendation' in forbidden, false);
		assert.equal('blockers' in forbidden, false);
		setDeniedTarget(undefined);
		let admission;
		if (mode === 'pro') {
			const nativeAdmission = wordpress(
				'abilities-settings-commercial-admission',
				{
					MODULA_E2E_SETTINGS_FILE: path.join(
						runDir,
						mode,
						'abilities-settings-native-only.json'
					),
					MODULA_E2E_POLICY: 'settings-admission-loss',
				},
				['--skip-plugins=mcp-adapter']
			);
			assert.equal(nativeAdmission.passed, true);
			write(
				`${mode}/abilities-settings-commercial-admission-native.json`,
				nativeAdmission
			);
			setPolicy('settings-admission-loss');
			const discovery = await call('modula/discover', {});
			assert.ok(
				discovery.gallery_settings.usable.properties.protection
					.properties.protection
			);
			const input = {
				...nativeAdmission.input,
				request_id: `${nativeAdmission.input.request_id}-http`,
			};
			admission = await call('modula/update-gallery', input);
			assert.equal(admission.status, 'rejected');
			assert.equal(admission.blockers[0].reason, 'needs_enable');
			assert.equal('recommendation' in admission, false);
			setPolicy('baseline');
			assert.deepEqual(
				await call('modula/update-gallery', input),
				admission
			);
			assert.deepEqual(
				await call('modula/recover-request', {
					request_id: input.request_id,
				}),
				admission
			);
			assert.deepEqual(await call('modula/read-gallery', { id }), before);
		}
		const snapshot = wordpress('abilities-settings-commercial-snapshot', {
			MODULA_E2E_SETTINGS_FILE: path.join(
				runDir,
				mode,
				'abilities-settings-native-only.json'
			),
		});
		assert.equal(snapshot.passed, true);
		const freeInput = {
			request_id: `${env.MODULA_E2E_RUN}-${mode}-settings-free`,
			id,
			revision: before.gallery.revision,
			settings: { layout: { gutter: 41 } },
		};
		const free = await call('modula/update-gallery', freeInput);
		assert.equal(free.status, 'succeeded');
		const after = await call('modula/read-gallery', { id });
		assert.deepEqual(after.items, before.items);
		assert.deepEqual(after.gallery.settings, {
			...before.gallery.settings,
			layout: { ...before.gallery.settings.layout, gutter: 41 },
		});
		assert.deepEqual(await call('modula/update-gallery', freeInput), free);
		const restored = await call('modula/update-gallery', {
			request_id: `${freeInput.request_id}-restore`,
			id,
			revision: after.gallery.revision,
			settings: {
				layout: { gutter: before.gallery.settings.layout.gutter },
			},
		});
		assert.equal(restored.status, 'succeeded');
		write(`${mode}/abilities-settings-commercial-http.json`, {
			entries,
			free,
			snapshot,
			...(admission ? { admission } : {}),
		});
	});
};
