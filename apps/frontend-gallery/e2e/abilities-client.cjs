const path = require('path');
const { expect } = require('./evidence.cjs');
async function native(page, name, input, method = 'GET') {
	return page.evaluate(
		async ({ name, input, method }) =>
			window.wp.apiFetch(
				method === 'POST'
					? {
							path: `/wp-abilities/v1/abilities/${name}/run`,
							method,
							data: { input },
						}
					: {
							path: `/wp-abilities/v1/abilities/${name}/run?${new URLSearchParams(Object.entries(input).map(([key, value]) => [`input[${key}]`, String(value)]))}`,
						}
			),
		{ name, input, method }
	);
}
async function mcp(page, method, params, session) {
	return page.evaluate(
		async ({ method, params, session, run }) => {
			const response = await fetch(
				'/wp-json/mcp/mcp-adapter-default-server',
				{
					method: 'POST',
					signal: AbortSignal.timeout(15000),
					headers: {
						'Content-Type': 'application/json',
						'X-WP-Nonce': window.wpApiSettings.nonce,
						'X-Modula-E2E-Run': run,
						...(session ? { 'Mcp-Session-Id': session } : {}),
					},
					body: JSON.stringify({
						jsonrpc: '2.0',
						id: 1,
						method,
						params,
					}),
				}
			);
			return {
				status: response.status,
				session: response.headers.get('Mcp-Session-Id'),
				body: await response.json(),
			};
		},
		{
			method,
			params,
			session,
			run: path.basename(process.env.MODULA_E2E_RUN_DIR),
		}
	);
}
function toolData(response) {
	expect(response.status).toBe(200);
	expect(response.body.error).toBeUndefined();
	expect(response.body.result.isError).not.toBe(true);
	return (
		response.body.result.structuredContent ||
		JSON.parse(response.body.result.content[0].text)
	);
}

module.exports = { native, mcp, toolData };
