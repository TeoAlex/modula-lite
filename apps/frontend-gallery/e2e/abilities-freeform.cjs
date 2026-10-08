/* Freeform contracts through authenticated official MCP in the shared Local lifecycle. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const withMcp = require('./abilities-http.cjs');

function refusal(outcome, mode, field) {
	assert.equal(outcome.status, 'rejected');
	assert.equal(outcome.code, 'feature_unavailable');
	assert.equal(outcome.blockers[0].feature, 'modula-pro');
	assert.equal(outcome.blockers[0].path, field);
	assert.equal(
		outcome.blockers[0].reason,
		mode === 'lite' ? 'needs_pro' : 'needs_service_update'
	);
	assert.equal('recommendation' in outcome, mode === 'lite');
	if (mode === 'lite') {
		assert.equal(outcome.recommendation.feature, 'modula-pro');
		assert.match(outcome.recommendation.message, /Freeform/);
	}
}

async function verifyHistory(call, entries) {
	for (const { input, outcome } of entries) {
		assert.deepEqual(await call('modula/update-gallery', input), outcome);
		assert.deepEqual(
			await call('modula/recover-request', {
				request_id: input.request_id,
			}),
			outcome
		);
		const conflict = await call('modula/update-gallery', {
			...input,
			settings: { layout: { gutter: 72 } },
		});
		assert.equal(conflict.code, 'request_payload_mismatch');
		assert.equal('recommendation' in conflict, false);
	}
}

module.exports = async (context) => {
	const { wordpress, write, env, mode, runDir } = context;
	const fixture = JSON.parse(
		fs.readFileSync(
			path.join(runDir, mode, 'abilities-freeform-native.json')
		)
	);
	const catalog = JSON.parse(
		fs.readFileSync(path.join(runDir, 'catalog.json'))
	);
	const prefix = `${env.MODULA_E2E_RUN}-${mode}-freeform-http`;
	const snapshot = (id) =>
		wordpress('abilities-freeform-snapshot', {
			MODULA_E2E_FREEFORM_ID: String(id),
		});
	const entries = [];
	await withMcp(context, async ({ call, setPolicy, setDeniedTarget }) => {
		const before = snapshot(fixture.id);
		const discovery = await call('modula/discover', {});
		assert.ok(
			discovery.gallery_settings.recognized.properties.general.properties.type.enum.includes(
				'freeform'
			)
		);
		assert.equal(
			discovery.gallery_settings.usable.properties.general.properties.type.enum.includes(
				'freeform'
			),
			mode === 'pro'
		);
		assert.equal(
			discovery.gallery_settings.recognized.properties.freeform.properties
				.placements.readOnly,
			true
		);
		assert.equal(
			discovery.gallery_settings.usable.properties.freeform,
			undefined
		);
		const existing = await call('modula/read-gallery', { id: fixture.id });
		assert.deepEqual(existing, fixture.read);
		assert.equal(existing.gallery.settings.general.type, 'freeform');
		assert.equal(existing.gallery.settings.freeform.placements.length, 4);
		assert.equal(
			new Set(existing.items.map((row) => row.freeformId)).size,
			4
		);
		const page = await call('modula/read-gallery', {
			id: fixture.id,
			page: 2,
			per_page: 1,
		});
		assert.equal(page.items[0].freeformId, existing.items[1].freeformId);
		assert.deepEqual(snapshot(fixture.id), before);
		for (const [index, placements] of [
			existing.gallery.settings.freeform.placements,
			[],
		].entries()) {
			const input = {
				request_id: `${prefix}-geometry-${index}`,
				id: fixture.id,
				revision: existing.gallery.revision,
				settings: { freeform: { placements }, layout: { gutter: 97 } },
				metadata: { title: 'Must not save mixed subset' },
			};
			const outcome = await call('modula/update-gallery', input);
			refusal(outcome, mode, 'freeform.placements');
			entries.push({ input, outcome });
		}
		for (const [index, settings] of [
			{ general: { type: 'invented' } },
			{
				freeform: {
					placements: [
						{ id: 'invalid', x: '0', y: 0, w: 8, h: 6, z: 0 },
					],
				},
			},
			{ freeform: { tablet: [] } },
		].entries()) {
			const invalid = await call('modula/update-gallery', {
				request_id: `${prefix}-invalid-${index}`,
				id: fixture.id,
				revision: existing.gallery.revision,
				settings,
			});
			assert.equal(invalid.code, 'invalid_input');
			assert.equal('recommendation' in invalid, false);
			assert.equal('blockers' in invalid, false);
		}
		setDeniedTarget(fixture.id);
		const forbidden = await call('modula/update-gallery', {
			...entries[0].input,
			request_id: `${prefix}-denied`,
		});
		assert.equal(forbidden.status, 'forbidden');
		assert.equal('recommendation' in forbidden, false);
		assert.equal('blockers' in forbidden, false);
		setDeniedTarget(undefined);
		assert.deepEqual(snapshot(fixture.id), before);
		const free = await call('modula/update-gallery', {
			request_id: `${prefix}-free`,
			id: fixture.id,
			revision: existing.gallery.revision,
			settings: { layout: { gutter: 22 } },
		});
		assert.equal(free.status, 'succeeded');
		const preserved = await call('modula/read-gallery', { id: fixture.id });
		assert.deepEqual(preserved.items, existing.items);
		assert.deepEqual(
			preserved.gallery.settings.freeform,
			existing.gallery.settings.freeform
		);
		const created = await call('modula/create-gallery', {
			request_id: `${prefix}-create`,
			title: `${prefix}-created`,
			status: 'publish',
			attachment_ids: [catalog.attachments[0].id],
		});
		assert.equal(created.status, 'succeeded');
		const id = created.gallery.id;
		assert.equal(
			wordpress('abilities-freeform-own', {
				MODULA_E2E_FREEFORM_ID: String(id),
			}).owned,
			true
		);
		const createdRead = await call('modula/read-gallery', { id });
		const input = {
			request_id: `${prefix}-select`,
			id,
			revision: createdRead.gallery.revision,
			settings: { general: { type: 'freeform' } },
		};
		// Base Compatible Pro layouts do not acquire an extension/tier requirement.
		setPolicy('plan-excluded');
		const selected = await call('modula/update-gallery', input);
		setPolicy('baseline');
		if (mode === 'lite') {
			refusal(selected, mode, 'general.type');
			assert.deepEqual(
				await call('modula/read-gallery', { id }),
				createdRead
			);
		} else {
			assert.equal(selected.status, 'succeeded');
			assert.equal(
				(await call('modula/read-gallery', { id })).gallery.settings
					.general.type,
				'freeform'
			);
		}
		entries.push({ input, outcome: selected });
		const selectedRead = await call('modula/read-gallery', { id });
		const visitorPage = wordpress('abilities-freeform-page', {
			MODULA_E2E_FREEFORM_ID: String(id),
		});
		write(`${mode}/abilities-freeform-selection.json`, {
			created,
			input,
			outcome: selected,
			read: selectedRead,
			page: visitorPage,
		});
		let admission;
		try {
			if (mode === 'pro') {
				assert.ok(
					(
						await call('modula/discover', {})
					).gallery_settings.usable.properties.general.properties.type.enum.includes(
						'freeform'
					)
				);
				wordpress('mode', { MODULA_E2E_MODE: 'lite' });
				const lostBefore = snapshot(id);
				const lostInput = {
					...input,
					request_id: `${prefix}-admission-loss`,
					revision: selectedRead.gallery.revision,
				};
				const outcome = await call('modula/update-gallery', lostInput);
				refusal(outcome, 'lite', 'general.type');
				assert.deepEqual(snapshot(id), lostBefore);
				admission = { input: lostInput, outcome };
				entries.push(admission);
			} else {
				wordpress('mode', { MODULA_E2E_MODE: 'pro' });
			}
			await verifyHistory(call, entries);
			await verifyHistory(call, [fixture.gates[0], fixture.gates[3]]);
		} finally {
			wordpress('mode', { MODULA_E2E_MODE: mode });
		}
		await verifyHistory(call, entries);
		assert.deepEqual(
			await call('modula/read-gallery', { id }),
			selectedRead
		);
		write(`${mode}/abilities-freeform-http.json`, {
			entries,
			before,
			preserved,
			free,
			...(admission ? { admission } : {}),
		});
	});
};
