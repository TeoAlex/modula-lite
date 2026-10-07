/* Free upload and premium ZIP through real authenticated MCP, sharing fixture ownership. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const withMcp = require('./abilities-http.cjs');
module.exports = async (context) => {
	const { runDir, mode, env, write } = context;
	const fixture = JSON.parse(
		fs.readFileSync(
			path.join(runDir, mode, 'abilities-administration.json')
		)
	);
	await withMcp(context, async ({ call, setProfile }) => {
		const gallery = async () =>
			await call('modula/read-gallery', { id: fixture.gallery.id });
		const prefix = `${env.MODULA_E2E_RUN}-${mode}-intake-http`;
		const input = {
			request_id: `${prefix}-upload`,
			filename: `${prefix}.jpg`,
			content_base64: fs.readFileSync(
				path.join(runDir, mode, 'intake-image.txt'),
				'utf8'
			),
			id: fixture.gallery.id,
			revision: (await gallery()).gallery.revision,
		};
		const uploads = await Promise.all([
			call('modula/upload-image', input),
			call('modula/upload-image', input),
		]);
		assert.ok(
			uploads.some((row) => row.status === 'succeeded'),
			JSON.stringify(uploads)
		);
		const uploaded = await call('modula/upload-image', input);
		assert.equal(uploaded.status, 'succeeded');
		assert.equal(uploaded.intake.attachment_ids.length, 1);
		assert.ok(
			(await gallery()).items.some(
				(row) => row.id === uploaded.intake.attachment_ids[0]
			)
		);
		assert.deepEqual(
			await call('modula/recover-request', {
				request_id: input.request_id,
			}),
			uploaded
		);
		const zipInput = {
			request_id: `${prefix}-zip`,
			filename: `${prefix}.zip`,
			content_base64: fs.readFileSync(
				path.join(runDir, mode, 'intake-zip.txt'),
				'utf8'
			),
			id: fixture.gallery.id,
			revision: (await gallery()).gallery.revision,
		};
		const before = (await gallery()).items;
		const zip = await call('modula/import-zip', zipInput);
		if (mode === 'pro') {
			assert.equal(zip.status, 'succeeded', JSON.stringify(zip));
			assert.equal(zip.intake.attachment_ids.length, 2);
			assert.equal((await gallery()).items.length, before.length + 2);
		} else {
			assert.equal(zip.code, 'feature_unavailable');
			assert.equal(zip.blockers[0].reason, 'needs_pro');
			assert.equal(zip.intake, undefined);
			assert.deepEqual((await gallery()).items, before);
		}
		assert.deepEqual(await call('modula/import-zip', zipInput), zip);
		assert.deepEqual(
			await call('modula/recover-request', {
				request_id: zipInput.request_id,
			}),
			zip
		);
		setProfile('denied');
		assert.equal(
			(
				await call('modula/recover-request', {
					request_id: zipInput.request_id,
				})
			).status,
			'forbidden'
		);
		setProfile('');
		write(`${mode}/abilities-intake-mcp.json`, {
			passed: true,
			uploaded,
			zip,
			checks: [
				'free upload',
				'concurrent upload',
				'gallery readback',
				'ZIP success/Lite explanation',
				'retained replay',
				'current target authorization',
			],
		});
	});
};
