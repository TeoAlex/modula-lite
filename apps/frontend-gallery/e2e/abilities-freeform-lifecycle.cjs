/* MCP-authored Freeform through existing gallery lifecycle operations (Compatible Pro). */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const withMcp = require('./abilities-http.cjs');

const byId = (placements) =>
	Object.fromEntries(placements.map((p) => [p.id, p]));

module.exports = async (context) => {
	const { wordpress, write, env, runDir } = context;
	const catalog = JSON.parse(
		fs.readFileSync(path.join(runDir, 'catalog.json'))
	);
	const [a0, a1, a2, a3] = catalog.attachments.map((row) => row.id);
	const prefix = `${env.MODULA_E2E_RUN}-pro-freeform-lifecycle`;
	const own = (id) =>
		assert.equal(
			wordpress('abilities-freeform-own', {
				MODULA_E2E_FREEFORM_ID: String(id),
			}).owned,
			true
		);
	const snapshot = (id) =>
		wordpress('abilities-freeform-snapshot', {
			MODULA_E2E_FREEFORM_ID: String(id),
		}).resource;
	await withMcp(context, async ({ call, setPolicy }) => {
		const read = (id) => call('modula/read-gallery', { id });
		const revision = async (id) => (await read(id)).gallery.revision;
		const replayed = [];
		const succeed = async (operation, input) => {
			const outcome = await call(operation, input);
			assert.equal(outcome.status, 'succeeded', JSON.stringify(outcome));
			replayed.push({ operation, input, outcome });
			return outcome;
		};
		const update = async (id, label, settings) =>
			succeed('modula/update-gallery', {
				request_id: `${prefix}-${label}`,
				id,
				revision: await revision(id),
				settings,
			});
		const compose = async (id, label, changes) =>
			succeed('modula/update-gallery-images', {
				request_id: `${prefix}-${label}`,
				id,
				revision: await revision(id),
				changes,
			});

		const created = await call('modula/create-gallery', {
			request_id: `${prefix}-create`,
			title: `${prefix}-gallery`,
			status: 'publish',
			attachment_ids: [a0, a1, a2],
		});
		assert.equal(created.status, 'succeeded');
		const id = created.gallery.id;
		own(id);
		wordpress('abilities-freeform-occurrence', {
			MODULA_E2E_FREEFORM_ID: String(id),
		});
		const occurrences = (await read(id)).items.map((row) => row.freeformId);
		assert.deepEqual(occurrences, [
			`${a0}:0`,
			`${a1}:0`,
			`${a2}:0`,
			`${a0}:1`,
		]);
		const authored = [
			{ id: `${a0}:0`, x: 0, y: 0, w: 10, h: 7, z: 3 },
			{ id: `${a1}:0`, x: 6, y: 2, w: 8, h: 6, z: 1 },
			{ id: `${a2}:0`, x: 14, y: 0, w: 10, h: 9, z: 0 },
			{ id: `${a0}:1`, x: 3, y: 9, w: 12, h: 5, z: 2 },
		];
		await update(id, 'author', {
			general: { type: 'freeform', shuffle: false },
			layout: { gutter: 10 },
			responsive: { enableResponsive: true },
			freeform: { placements: authored },
		});
		assert.deepEqual(
			(await read(id)).gallery.settings.freeform.placements,
			authored
		);

		// Additions keep survivors and append below the authored extent.
		await compose(id, 'append', [{ action: 'add', id: a3 }]);
		const appended = (await read(id)).gallery.settings.freeform.placements;
		assert.deepEqual(appended.slice(0, 4), authored);
		assert.equal(appended.length, 5);
		assert.equal(appended[4].id, `${a3}:0`);
		assert.deepEqual(
			{ x: appended[4].x, y: appended[4].y, w: appended[4].w },
			{ x: 0, y: 14, w: 8 }
		);
		assert.equal(appended[4].z, 4);
		assert.ok(Number.isInteger(appended[4].h) && appended[4].h >= 1);

		// Removing a single occurrence drops only its placement.
		await compose(id, 'remove', [{ action: 'remove', id: a1 }]);
		const removed = await read(id);
		const afterRemoval = appended.filter((p) => p.id !== `${a1}:0`);
		assert.deepEqual(
			removed.gallery.settings.freeform.placements,
			afterRemoval
		);
		assert.deepEqual(
			removed.items.map((row) => row.freeformId),
			afterRemoval.map((p) => p.id)
		);

		// Attachment-addressed changes cannot pick one of two occurrences.
		const beforeAmbiguous = snapshot(id);
		const ambiguous = await call('modula/update-gallery-images', {
			request_id: `${prefix}-ambiguous-remove`,
			id,
			revision: removed.gallery.revision,
			changes: [{ action: 'remove', id: a0 }],
		});
		assert.equal(ambiguous.status, 'rejected');
		assert.equal(ambiguous.code, 'invalid_composition');
		assert.equal('recommendation' in ambiguous, false);
		assert.equal(snapshot(id), beforeAmbiguous);

		// Catalog order is independent of spatial placement and stacking.
		await compose(id, 'reorder', [
			{ action: 'move', id: a3, before_id: a2 },
		]);
		const reordered = await read(id);
		assert.deepEqual(
			reordered.items.map((row) => row.freeformId),
			[`${a0}:0`, `${a3}:0`, `${a2}:0`, `${a0}:1`]
		);
		assert.deepEqual(
			byId(reordered.gallery.settings.freeform.placements),
			byId(afterRemoval)
		);

		// Custom Grid geometry stays independent across a round trip.
		await update(id, 'custom-grid', { general: { type: 'custom-grid' } });
		await compose(id, 'grid-cell', [
			{
				action: 'update',
				id: a2,
				fields: { width: 4, height: 3, gridX: 2, gridY: 1 },
			},
		]);
		await update(id, 'restore-freeform', {
			general: { type: 'freeform' },
		});
		const restored = await read(id);
		assert.equal(restored.gallery.settings.general.type, 'freeform');
		assert.deepEqual(
			byId(restored.gallery.settings.freeform.placements),
			byId(afterRemoval)
		);
		assert.deepEqual(
			restored.items
				.filter((row) => row.id === a2)
				.map(({ width, height, gridX, gridY }) => ({
					width,
					height,
					gridX,
					gridY,
				})),
			[{ width: 4, height: 3, gridX: 2, gridY: 1 }]
		);
		const composition = restored.gallery.settings.freeform.placements;

		// Without Pro, free layouts and free patches keep the dormant composition.
		let lite;
		try {
			wordpress('mode', { MODULA_E2E_MODE: 'lite' });
			const stored = await read(id);
			assert.equal(stored.gallery.settings.general.type, 'freeform');
			assert.deepEqual(
				stored.gallery.settings.freeform.placements,
				composition
			);
			await update(id, 'lite-grid', {
				general: { type: 'grid' },
				layout: { gutter: 14 },
			});
			const dormant = await read(id);
			assert.equal(dormant.gallery.settings.general.type, 'grid');
			assert.deepEqual(
				dormant.gallery.settings.freeform.placements,
				composition
			);
			const beforeRefusal = snapshot(id);
			const refused = await call('modula/update-gallery', {
				request_id: `${prefix}-lite-select`,
				id,
				revision: dormant.gallery.revision,
				settings: { general: { type: 'freeform' } },
			});
			assert.equal(refused.code, 'feature_unavailable');
			assert.equal(refused.recommendation.feature, 'modula-pro');
			assert.match(refused.recommendation.message, /Freeform/);
			assert.equal(snapshot(id), beforeRefusal);
			lite = { dormant, refused };
		} finally {
			wordpress('mode', { MODULA_E2E_MODE: 'pro' });
		}
		// Reactivation never executes the refused request; a fresh one restores the layout.
		assert.deepEqual(
			await call('modula/recover-request', {
				request_id: `${prefix}-lite-select`,
			}),
			lite.refused
		);
		assert.equal((await read(id)).gallery.settings.general.type, 'grid');
		await update(id, 'reactivated', {
			general: { type: 'freeform' },
			layout: { gutter: 10 },
		});
		const reactivated = await read(id);
		assert.deepEqual(
			reactivated.gallery.settings.freeform.placements,
			composition
		);

		// Duplication copies the composition into an independently editable gallery.
		const duplicated = await succeed('modula/duplicate-gallery', {
			request_id: `${prefix}-duplicate`,
			id,
			revision: reactivated.gallery.revision,
			status: 'draft',
		});
		const copyId = duplicated.gallery.id;
		own(copyId);
		const copy = await read(copyId);
		assert.deepEqual(copy.items, reactivated.items);
		assert.deepEqual(
			copy.gallery.settings.freeform,
			reactivated.gallery.settings.freeform
		);
		await update(copyId, 'duplicate-reset', {
			freeform: { placements: [] },
		});
		assert.notDeepEqual(
			(await read(copyId)).gallery.settings.freeform.placements,
			composition
		);
		assert.deepEqual(await read(id), reactivated);

		// A Preset's layout carries another gallery's occurrence ids and maps by
		// catalog order (ADR 0051): slots holding the composition's geometry give
		// each item its own placement back.
		// The request-scoped baseline policy enables the included Presets extension.
		setPolicy('baseline');
		const preset = await succeed('modula/create-gallery-preset', {
			request_id: `${prefix}-preset`,
			title: `${prefix}-preset`,
			status: 'publish',
			sorting: 'manual',
			settings: {
				general: { type: 'freeform' },
				// The rendered check measures the authored 10px gutter.
				layout: { gutter: 10 },
				captions: { titleColor: '#123456' },
				freeform: {
					placements: composition.map((placement, slot) => ({
						...placement,
						id: `foreign:${slot}`,
					})),
				},
			},
		});
		const presetId = preset.preset.id;
		own(presetId);
		const presetRead = await call('modula/read-gallery-preset', {
			id: presetId,
		});
		await succeed('modula/apply-gallery-preset', {
			request_id: `${prefix}-apply-preset`,
			id,
			revision: await revision(id),
			preset_id: presetId,
			preset_revision: presetRead.preset.revision,
		});
		setPolicy('');
		const afterPreset = await read(id);
		assert.equal(
			afterPreset.gallery.settings.captions.titleColor,
			'#123456'
		);
		assert.equal(afterPreset.gallery.settings.general.type, 'freeform');
		assert.deepEqual(
			afterPreset.gallery.settings.freeform.placements,
			composition
		);
		assert.deepEqual(afterPreset.items, reactivated.items);

		for (const { operation, input, outcome } of replayed) {
			assert.deepEqual(await call(operation, input), outcome);
		}
		const page = wordpress('abilities-freeform-page', {
			MODULA_E2E_FREEFORM_ID: String(id),
		});
		write('pro/abilities-freeform-lifecycle.json', {
			id,
			copyId,
			editorUrl: afterPreset.gallery.editor_url,
			page,
			placements: afterPreset.gallery.settings.freeform.placements,
			items: afterPreset.items.map((row) => row.freeformId),
			lite,
			replayed: replayed.length,
		});
	});
};
