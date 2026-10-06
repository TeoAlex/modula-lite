/* Invoke the existing site-lock/ownership checked WP-CLI fixture driver. */
const path = require('path');
const { execFileSync } = require('child_process');
function wordpress(action, extra = {}, cliArgs = [], env = process.env) {
	const output = execFileSync(
		env.MODULA_E2E_PHP,
		[
			'-c',
			env.MODULA_E2E_PHP_INI,
			env.MODULA_E2E_WP_CLI,
			`--path=${env.MODULA_E2E_WP_PATH}`,
			...cliArgs,
			'eval-file',
			path.join(__dirname, 'wordpress.php'),
		],
		{
			env: { ...env, ...extra, MODULA_E2E_ACTION: action },
			encoding: 'utf8',
			maxBuffer: 16 * 1024 * 1024,
			timeout: 60000,
		}
	);
	const result = output
		.split('\n')
		.find((line) => line.startsWith('MODULA_E2E_JSON:'));
	if (!result) {
		throw new Error(`No fixture result for ${action}: ${output}`);
	}
	return JSON.parse(result.slice('MODULA_E2E_JSON:'.length));
}
module.exports = { wordpress };
