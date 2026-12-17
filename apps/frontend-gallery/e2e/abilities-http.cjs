/* Authenticated official MCP sessions inside the shared Local runner lifecycle. */
const assert = require('node:assert/strict');
const { request } = require('@playwright/test');
const { siteUrl } = require('./local-site.cjs');
module.exports = async function withMcp({ env, password }, verify) {
	const http = await request.newContext({
		baseURL: siteUrl(),
	});
	let session;
	let profile = '';
	let policy = '';
	let deniedTarget;
	try {
		await http.get('/wp-login.php');
		await http.post('/wp-login.php', {
			form: {
				log: env.MODULA_E2E_RUN,
				pwd: password,
				'wp-submit': 'Log In',
				testcookie: '1',
			},
		});
		const nonce = (
			await (
				await http.get('/wp-admin/admin-ajax.php?action=rest-nonce')
			).text()
		).trim();
		assert.match(nonce, /^[a-f0-9]{10}$/);
		const rpc = async (method, params) => {
			const response = await http.post(
				'/wp-json/mcp/mcp-adapter-default-server',
				{
					headers: {
						'X-WP-Nonce': nonce,
						'MCP-Protocol-Version': '2025-06-18',
						'X-Modula-E2E-Run': env.MODULA_E2E_RUN,
						'X-Modula-E2E-Organization-Profile': profile,
						'X-Modula-E2E-Policy': policy,
						...(deniedTarget
							? {
									'X-Modula-E2E-Deny-Target':
										String(deniedTarget),
								}
							: {}),
						...(session ? { 'Mcp-Session-Id': session } : {}),
					},
					data: { jsonrpc: '2.0', id: 1, method, params },
				}
			);
			assert.equal(response.status(), 200, await response.text());
			session = response.headers()['mcp-session-id'] || session;
			const body = await response.json();
			assert.equal(body.error, undefined, JSON.stringify(body));
			return body.result;
		};
		const call = async (name, parameters) => {
			const result = await rpc('tools/call', {
				name: 'mcp-adapter-execute-ability',
				arguments: { ability_name: name, parameters },
			});
			const body =
				result.structuredContent || JSON.parse(result.content[0].text);
			assert.notEqual(result.isError, true, JSON.stringify(body));
			assert.notEqual(body.success, false, JSON.stringify(body));
			return body.data;
		};
		await rpc('initialize', {
			protocolVersion: '2025-06-18',
			capabilities: {},
			clientInfo: {
				name: 'Intake and terminal refusal regression',
				version: '1',
			},
		});
		await verify({
			call,
			setProfile: (value) => {
				profile = value;
			},
			setPolicy: (value) => {
				policy = value;
			},
			setDeniedTarget: (value) => {
				deniedTarget = value;
			},
		});
	} finally {
		await http.dispose();
	}
};
