/* Actual Pro deactivation/reactivation; shared runner restores owned options and activation. */
const assert = require('node:assert/strict');
const path = require('node:path');
const withMcp = require('./abilities-http.cjs');
module.exports = async (context) => {
	const { wordpress, write, env, mode, runDir } = context;
	const run = env.MODULA_E2E_RUN;
	const modeTo = (next) => wordpress('mode', { MODULA_E2E_MODE: next });
	try {
		modeTo('lite');
		const fixtures = [];
		for (const adapter of [true, false]) {
			const name = `${mode}/refusals-${adapter ? 'adapter' : 'native'}.json`;
			const fixture = wordpress(
				'abilities-rejections',
				{
					MODULA_E2E_REJECTION_PREFIX: `${mode}-${adapter ? 'adapter' : 'native'}`,
				},
				adapter ? [] : ['--skip-plugins=mcp-adapter']
			);
			assert.equal(fixture.pro_loaded, false);
			assert.equal(fixture.network, 0);
			write(name, fixture);
			fixtures.push({ name, fixture });
		}
		await withMcp(context, async ({ call, setProfile }) => {
			const entries = [];
			for (const entry of fixtures[0].fixture.entries) {
				const input = {
					...entry.input,
					request_id: `${entry.input.request_id}-http`,
				};
				const responses = await Promise.all([
					call(entry.operation, input),
					call(entry.operation, input),
				]);
				assert.ok(
					responses.some((row) => row.status === 'rejected'),
					JSON.stringify(responses)
				);
				const rejected = await call(entry.operation, input);
				assert.equal(rejected.code, 'feature_unavailable');
				assert.deepEqual(
					await call('modula/recover-request', {
						request_id: input.request_id,
					}),
					rejected
				);
				entries.push({
					operation: entry.operation,
					input,
					outcome: rejected,
				});
			}
			const httpName = `${mode}/refusals-http.json`;
			write(httpName, { entries });
			modeTo('pro');
			for (const { name } of [...fixtures, { name: httpName }]) {
				const result = wordpress('abilities-rejections-replay', {
					MODULA_E2E_REJECTION_FILE: path.join(runDir, name),
				});
				assert.equal(result.passed, true);
				assert.equal(result.pro_loaded, true);
				write(name.replace('.json', '-enabled-replay.json'), result);
			}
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
				assert.equal(
					(
						await call(entry.operation, {
							...entry.input,
							revision: 'b'.repeat(64),
						})
					).code,
					'request_payload_mismatch'
				);
				if (entry.input.id) {
					setProfile('denied');
					assert.equal(
						(
							await call('modula/recover-request', {
								request_id: entry.input.request_id,
							})
						).status,
						'forbidden'
					);
					setProfile('');
				}
				if (entry.input.attachment_id || entry.input.user_id) {
					setProfile(
						entry.input.attachment_id
							? 'denied-attachment'
							: 'denied-client'
					);
					assert.equal(
						(
							await call('modula/recover-request', {
								request_id: entry.input.request_id,
							})
						).status,
						'forbidden'
					);
					setProfile('');
				}
			}
			const current = await call('modula/read-site-settings', {});
			const toggle = {
				request_id: `${run}-${mode}-fresh-toggle`,
				revision: current.revision,
				extension: 'modula-albums',
				enabled: current.extensions['modula-albums'].enabled,
			};
			assert.equal(
				(await call('modula/set-extension', toggle)).status,
				'succeeded'
			);
			modeTo('lite');
			for (const entry of entries) {
				assert.deepEqual(
					await call('modula/recover-request', {
						request_id: entry.input.request_id,
					}),
					entry.outcome
				);
				assert.deepEqual(
					await call(entry.operation, entry.input),
					entry.outcome
				);
			}
			write(`${mode}/refusals-mcp.json`, {
				passed: true,
				entries,
				checks: [
					'terminal identity',
					'concurrent rejection',
					'actual Pro activation',
					'no-Pro recovery',
					'changed revision conflict',
					'current resource denial',
					'fresh identity success',
				],
			});
		});
		for (const { name } of fixtures) {
			const result = wordpress(
				'abilities-rejections-replay',
				{ MODULA_E2E_REJECTION_FILE: path.join(runDir, name) },
				['--skip-plugins=mcp-adapter']
			);
			assert.equal(result.pro_loaded, false);
			write(name.replace('.json', '-no-pro-replay.json'), result);
		}
	} finally {
		modeTo(mode);
	}
};
