const path = require('path');
const { defineConfig } = require('@playwright/test');
const { siteUrl } = require('./local-site.cjs');

if (!process.env.MODULA_E2E_RUN_DIR) {
	throw new Error(
		'Use npm run test:wordpress-browser so site cleanup is guaranteed.'
	);
}

module.exports = defineConfig({
	testDir: __dirname,
	testMatch: '*.spec.cjs',
	// Backup specs for unreleased features; see parked/README.md.
	testIgnore: '**/parked/**',
	workers: 1,
	fullyParallel: false,
	retries: 0,
	timeout: 90000,
	// The complete Pro matrix runs over 160 serial editor/visitor and delayed-load checks
	// (about 25 min on 2026-10-13). Keep individual deadlines strict while allowing it to finish.
	globalTimeout: 2400000,
	expect: { timeout: 15000 },
	outputDir: path.join(
		process.env.MODULA_E2E_RUN_DIR,
		process.env.MODULA_E2E_MODE,
		'results'
	),
	reporter: [
		['list'],
		[
			'json',
			{
				outputFile: path.join(
					process.env.MODULA_E2E_RUN_DIR,
					process.env.MODULA_E2E_MODE,
					'report.json'
				),
			},
		],
	],
	use: {
		baseURL: siteUrl(),
		storageState: path.join(process.env.MODULA_E2E_RUN_DIR, 'auth.json'),
		browserName: 'chromium',
		actionTimeout: 15000,
		navigationTimeout: 20000,
		channel: 'chrome',
		viewport: { width: 1440, height: 1000 },
		deviceScaleFactor: 1,
		reducedMotion: 'reduce',
		trace:
			process.env.MODULA_E2E_TRACE === 'on' ? 'on' : 'retain-on-failure',
		screenshot: 'only-on-failure',
	},
});
