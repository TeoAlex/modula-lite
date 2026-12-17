const path = require('path');
const { request } = require('@playwright/test');
const { expect } = require('./evidence.cjs');
const { siteUrl } = require('./local-site.cjs');
async function native(page, name, input, method = 'GET') {
	return page.evaluate(
		async ({ name: abilityName, input: payload, method: httpMethod }) =>
			window.wp.apiFetch(
				httpMethod === 'POST'
					? {
							path: `/wp-abilities/v1/abilities/${abilityName}/run`,
							method: httpMethod,
							data: { input: payload },
						}
					: {
							path: `/wp-abilities/v1/abilities/${abilityName}/run?${new URLSearchParams(Object.entries(payload).map(([key, value]) => [`input[${key}]`, String(value)]))}`,
						}
			),
		{ name, input, method }
	);
}
async function mcp(page, method, params, session, mediaTrash = false) {
	return page.evaluate(
		async ({
			method: rpcMethod,
			params: rpcParams,
			session: sessionId,
			run,
			mediaTrash: enableTrash,
		}) => {
			const response = await fetch(
				'/wp-json/mcp/mcp-adapter-default-server',
				{
					method: 'POST',
					signal: AbortSignal.timeout(15000),
					headers: {
						'Content-Type': 'application/json',
						'MCP-Protocol-Version': '2025-06-18',
						'X-WP-Nonce': window.wpApiSettings.nonce,
						'X-Modula-E2E-Run': run,
						...(enableTrash
							? { 'X-Modula-E2E-Media-Trash': run }
							: {}),
						...(sessionId ? { 'Mcp-Session-Id': sessionId } : {}),
					},
					body: JSON.stringify({
						jsonrpc: '2.0',
						id: 1,
						method: rpcMethod,
						params: rpcParams,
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
			mediaTrash,
			run: path.basename(process.env.MODULA_E2E_RUN_DIR),
		}
	);
}
/**
 * Official MCP over an Application Password (Basic auth), as an external client connects.
 * Returns the same { status, session, body } responses as mcp().
 * @param {string} username
 * @param {string} password
 */
async function basicMcp(username, password) {
	const http = await request.newContext({
		baseURL: siteUrl(),
		// No admin cookie from the configured storage state: WordPress would authenticate it
		// first, then drop the user for a missing nonce, and never try the password.
		storageState: { cookies: [], origins: [] },
		extraHTTPHeaders: {
			Authorization: `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`,
			'X-Modula-E2E-Run': path.basename(process.env.MODULA_E2E_RUN_DIR),
		},
	});
	let session;
	const rpc = async (method, params) => {
		const response = await http.post(
			'/wp-json/mcp/mcp-adapter-default-server',
			{
				timeout: 15000,
				headers: {
					'MCP-Protocol-Version': '2025-06-18',
					...(session ? { 'Mcp-Session-Id': session } : {}),
				},
				data: { jsonrpc: '2.0', id: 1, method, params },
			}
		);
		session = response.headers()['mcp-session-id'] || session;
		return {
			status: response.status(),
			session,
			body: await response.json(),
		};
	};
	const close = async () => {
		try {
			if (session) {
				await http.delete('/wp-json/mcp/mcp-adapter-default-server', {
					headers: { 'Mcp-Session-Id': session },
				});
			}
		} finally {
			await http.dispose();
		}
	};
	return { rpc, http, close };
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

module.exports = { native, mcp, basicMcp, toolData };
