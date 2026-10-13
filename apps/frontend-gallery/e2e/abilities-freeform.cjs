/* Freeform contracts through authenticated official MCP in the shared Local lifecycle. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const withMcp = require('./abilities-http.cjs');
const verifyLifecycle = require('./abilities-freeform-lifecycle.cjs');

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

function verifyStdio(env, input, write, mode) {
	const tool = (id, name, parameters) => ({
		jsonrpc: '2.0',
		id,
		method: 'tools/call',
		params: {
			name: 'mcp-adapter-execute-ability',
			arguments: { ability_name: name, parameters },
		},
	});
	const requests = [
		{
			jsonrpc: '2.0',
			id: 1,
			method: 'initialize',
			params: {
				protocolVersion: '2025-06-18',
				capabilities: {},
				clientInfo: { name: 'modula-freeform-e2e', version: '1' },
			},
		},
		tool(2, 'modula/update-gallery', input),
		tool(3, 'modula/update-gallery', {
			...input,
			request_id: `${input.request_id}-reset`,
			settings: { freeform: { placements: [] } },
		}),
		tool(4, 'modula/update-galleries', {
			request_id: `${input.request_id}-batch`,
			targets: [input],
		}),
		tool(5, 'modula/read-gallery', { id: input.id }),
	];
	const output = execFileSync(
		env.MODULA_E2E_PHP,
		[
			'-c',
			env.MODULA_E2E_PHP_INI,
			env.MODULA_E2E_WP_CLI,
			`--path=${env.MODULA_E2E_WP_PATH}`,
			`--user=${env.MODULA_E2E_RUN}`,
			'mcp-adapter',
			'serve',
			'--server=mcp-adapter-default-server',
		],
		{
			env,
			encoding: 'utf8',
			input:
				requests.map((request) => JSON.stringify(request)).join('\n') +
				'\n',
			timeout: 30000,
		}
	);
	const responses = output
		.split('\n')
		.filter((line) => line.startsWith('{'))
		.map((line) => JSON.parse(line));
	for (const id of [2, 3, 4]) {
		const response = responses.find((item) => item.id === id);
		assert.equal(response?.result?.isError, true);
		assert.match(
			response.result.content[0].text,
			/exact JSON collection types/
		);
		assert.equal('recommendation' in response.result, false);
	}
	assert.notEqual(
		responses.find((item) => item.id === 5)?.result?.isError,
		true
	);
	write(`${mode}/abilities-freeform-stdio.json`, { responses });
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
			!!discovery.gallery_settings.usable.properties.freeform,
			mode === 'pro'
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
				revision: (
					await call('modula/read-gallery', { id: fixture.id })
				).gallery.revision,
				settings: { freeform: { placements }, layout: { gutter: 97 } },
				metadata: { title: 'Must not save mixed subset' },
			};
			const outcome = await call('modula/update-gallery', input);
			if (mode === 'lite') {
				refusal(outcome, mode, 'freeform.placements');
			} else {
				assert.equal(outcome.status, 'succeeded');
			}
			entries.push({ input, outcome });
		}
		const afterGeometry = snapshot(fixture.id);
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
		const validPlacements = existing.gallery.settings.freeform.placements;
		const badPlacements = [
			{},
			[validPlacements[0]],
			validPlacements.map((p, i) =>
				i === 1 ? { ...p, id: validPlacements[0].id } : p
			),
			validPlacements.map((p, i) =>
				i === 0 ? { ...p, id: 'foreign:0' } : p
			),
			...[
				{ x: -1 },
				{ y: -1 },
				{ w: 0 },
				{ h: 0 },
				{ z: -1 },
				{ x: 23, w: 2 },
				{ w: 25 },
				{ y: 100001 },
				{ h: 100001 },
				{ z: 100001 },
				{ x: 1.5 },
				{ x: true },
				{ x: null },
				{ tablet: [] },
			].map((patch) =>
				validPlacements.map((p, i) =>
					i === 0 ? { ...p, ...patch } : p
				)
			),
			validPlacements.map(({ z, ...p }) => p),
			Array.from({ length: 1001 }, () => validPlacements[0]),
		];
		for (const [index, placements] of badPlacements.entries()) {
			const invalid = await call('modula/update-gallery', {
				request_id: `${prefix}-bad-geometry-${index}`,
				id: fixture.id,
				revision: (
					await call('modula/read-gallery', { id: fixture.id })
				).gallery.revision,
				metadata: { title: 'Invalid geometry must not save this' },
				settings: { freeform: { placements }, layout: { gutter: 77 } },
			});
			assert.equal(invalid.status, 'rejected');
			assert.ok(
				['invalid_input', 'invalid_settings'].includes(invalid.code),
				JSON.stringify({ index, invalid })
			);
			assert.equal('recommendation' in invalid, false);
			assert.equal('blockers' in invalid, false);
		}
		const stale = await call('modula/update-gallery', {
			request_id: `${prefix}-stale`,
			id: fixture.id,
			revision: '0'.repeat(64),
			settings: { freeform: { placements: validPlacements } },
		});
		assert.equal(stale.code, 'stale_revision');
		assert.equal('recommendation' in stale, false);
		const malformedBatchInput = {
			request_id: `${prefix}-batch-malformed-list`,
			targets: [
				{
					id: fixture.id,
					revision: (
						await call('modula/read-gallery', { id: fixture.id })
					).gallery.revision,
					settings: {
						freeform: { placements: {} },
						layout: { gutter: 77 },
					},
				},
			],
		};
		const malformedBatch = await call(
			'modula/update-galleries',
			malformedBatchInput
		);
		assert.equal(malformedBatch.targets[0].code, 'invalid_input');
		assert.equal('recommendation' in malformedBatch, false);
		assert.deepEqual(
			await call('modula/update-galleries', malformedBatchInput),
			malformedBatch
		);
		assert.deepEqual(snapshot(fixture.id), afterGeometry);
		verifyStdio(
			env,
			{
				request_id: `${prefix}-stdio-object`,
				id: fixture.id,
				revision: existing.gallery.revision,
				settings: { freeform: { placements: {} } },
			},
			write,
			mode
		);
		assert.deepEqual(snapshot(fixture.id), afterGeometry);
		setDeniedTarget(existing.items[0].id);
		const mediaDenied = await call('modula/update-gallery', {
			request_id: `${prefix}-media-denied`,
			id: fixture.id,
			revision: (await call('modula/read-gallery', { id: fixture.id }))
				.gallery.revision,
			settings: { freeform: { placements: [] } },
		});
		assert.equal(mediaDenied.status, 'forbidden');
		assert.equal('recommendation' in mediaDenied, false);
		assert.equal('blockers' in mediaDenied, false);
		setDeniedTarget(undefined);
		setDeniedTarget(fixture.id);
		const forbidden = await call('modula/update-gallery', {
			...entries[0].input,
			request_id: `${prefix}-denied`,
		});
		assert.equal(forbidden.status, 'forbidden');
		assert.equal('recommendation' in forbidden, false);
		assert.equal('blockers' in forbidden, false);
		setDeniedTarget(undefined);
		assert.deepEqual(snapshot(fixture.id), afterGeometry);
		const beforeFree = await call('modula/read-gallery', {
			id: fixture.id,
		});
		const free = await call('modula/update-gallery', {
			request_id: `${prefix}-free`,
			id: fixture.id,
			revision: (await call('modula/read-gallery', { id: fixture.id }))
				.gallery.revision,
			settings: { layout: { gutter: 22 } },
		});
		assert.equal(free.status, 'succeeded');
		const preserved = await call('modula/read-gallery', { id: fixture.id });
		assert.deepEqual(preserved.items, existing.items);
		assert.deepEqual(
			preserved.gallery.settings.freeform,
			beforeFree.gallery.settings.freeform
		);
		const authoredInput = {
			request_id: `${prefix}-author`,
			id: fixture.id,
			revision: preserved.gallery.revision,
			metadata: { status: 'publish' },
			settings: {
				general: { type: 'freeform', shuffle: false },
				layout: { gutter: 10 },
				responsive: { enableResponsive: true },
				freeform: { placements: validPlacements },
			},
		};
		const authored = await call('modula/update-gallery', authoredInput);
		if (mode === 'pro') {
			assert.equal(authored.status, 'succeeded');
		} else {
			refusal(authored, mode, 'general.type');
		}
		entries.push({ input: authoredInput, outcome: authored });
		const authoredRead = await call('modula/read-gallery', {
			id: fixture.id,
		});
		assert.deepEqual(
			authoredRead.gallery.settings.freeform.placements,
			validPlacements
		);
		const authoredPage = wordpress('abilities-freeform-page', {
			MODULA_E2E_FREEFORM_ID: String(fixture.id),
		});
		write(`${mode}/abilities-freeform-authoring.json`, {
			input: authoredInput,
			outcome: authored,
			read: authoredRead,
			page: authoredPage,
		});
		const created = await call('modula/create-gallery', {
			request_id: `${prefix}-create`,
			title: `${prefix}-created`,
			status: 'publish',
			attachment_ids: [catalog.attachments[0].id],
		});
		assert.equal(created.status, 'succeeded', JSON.stringify(created));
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
			assert.equal(
				selected.status,
				'succeeded',
				JSON.stringify(selected)
			);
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
					settings: { freeform: { placements: [] } },
				};
				const outcome = await call('modula/update-gallery', lostInput);
				refusal(outcome, 'lite', 'freeform.placements');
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
	if (mode === 'pro') {
		await verifyLifecycle(context);
	}
};
