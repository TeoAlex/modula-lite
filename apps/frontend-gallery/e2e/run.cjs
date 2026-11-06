/* Run against the user-designated Local dev site; never reset its database. */
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFileSync, spawn } = require('child_process');
const { chromium } = require('@playwright/test');
const { expiredRuns, retentionPolicy } = require('./run-retention.cjs');

const liteRoot = path.resolve(__dirname, '../../..');
const proRoot = path.resolve(liteRoot, '../modula-pro');
const artifacts = path.join(liteRoot, '.scratch/wordpress-e2e');
const localRoot = path.join(os.homedir(), 'Library/Application Support/Local');
const sites = Object.values(
	JSON.parse(fs.readFileSync(path.join(localRoot, 'sites.json')))
);
const site = sites.find((entry) => entry.name === 'dev');
if (!site || site.services.nginx.ports.HTTP[0] !== 10003) {
	throw new Error('Expected the existing Local site dev on port 10003.');
}
const phpService = fs
	.readdirSync(path.join(localRoot, 'lightning-services'))
	.find((name) => name.startsWith(`php-${site.services.php.version}+`));
const php = path.join(
	localRoot,
	'lightning-services',
	phpService,
	'bin',
	`darwin-${os.arch()}`,
	'bin/php'
);
const wpCli =
	'/Applications/Local.app/Contents/Resources/extraResources/bin/wp-cli/wp-cli.phar';
const wpPath = path.join(site.path.replace(/^~/, os.homedir()), 'app/public');
const recovery = process.argv[2] === '--cleanup' ? process.argv[3] : null;
const specIndex = process.argv.indexOf('--spec');
const grepIndex = process.argv.indexOf('--grep');
const selectedGrep = grepIndex < 0 ? null : process.argv[grepIndex + 1];
if (grepIndex >= 0 && (!selectedGrep || selectedGrep.startsWith('--'))) {
	throw new Error('--grep requires a test-title pattern.');
}
const nativeOnly = process.argv.includes('--abilities-native-only');
const proCompatibilityOnly = process.argv.includes(
	'--abilities-pro-compatibility-only'
);
const foldersOnly = process.argv.includes('--abilities-folders-only');
// Inventory mode: record per-mode pre-check and Playwright failures, keep running, fail at the end.
const keepGoing = process.argv.includes('--keep-going');
const keepGoingFailures = [];
// The mode whose pre-checks and specs may fail without stopping; null outside that window.
let toleratedMode = null;
const selectedSpec = specIndex < 0 ? null : process.argv[specIndex + 1];
/**
 * Whether a family's pre-checks run: its spec is selected (or no spec is) and still lives here.
 * Specs moved to parked/ are kept as backup; their pre-checks are skipped (see parked/README.md).
 */
function prechecksFor(...specs) {
	return specs.some(
		(spec) =>
			(!selectedSpec || selectedSpec === spec) &&
			fs.existsSync(path.join(__dirname, spec))
	);
}
const packageIndex = process.argv.indexOf('--pro-package');
const packageRoot = packageIndex < 0 ? null : process.argv[packageIndex + 1];
if (
	packageIndex >= 0 &&
	(!packageRoot ||
		!fs.existsSync(
			path.join(packageRoot, 'includes/vendor/autoload.php')
		) ||
		!process.argv.includes('--skip-build'))
) {
	throw new Error(
		'--pro-package requires an extracted Pro package and --skip-build.'
	);
}
if (
	specIndex >= 0 &&
	(!selectedSpec ||
		!/^[a-z-]+\.spec\.cjs$/.test(selectedSpec) ||
		!fs.existsSync(path.join(__dirname, selectedSpec)))
) {
	throw new Error(
		'--spec requires an existing spec filename from this directory.'
	);
}
if (process.argv[2] === '--cleanup' && !recovery) {
	throw new Error(
		'--cleanup requires the identifier of the interrupted run.'
	);
}
const retention = retentionPolicy(process.env);
const run = recovery || `modula-e2e-${crypto.randomBytes(8).toString('hex')}`;
if (!/^modula-e2e-[a-f0-9]{16}$/.test(run)) {
	throw new Error('Invalid run identifier.');
}
const runDir = path.join(artifacts, run);
fs.mkdirSync(runDir, { recursive: true, mode: 0o700 });
const env = {
	...process.env,
	MAGICK_CODER_MODULE_PATH: path.join(
		path.dirname(path.dirname(php)),
		'ImageMagick/modules-Q16/coders'
	),
	MODULA_E2E_CLOUD_IMAGE_ONLY:
		selectedSpec === 'abilities-cloud-image.spec.cjs' ? '1' : '',
	MODULA_E2E_PHP: php,
	MODULA_E2E_PHP_INI: path.join(
		localRoot,
		'run',
		site.id,
		'conf/php/php.ini'
	),
	MODULA_E2E_WP_CLI: wpCli,
	MODULA_E2E_WP_PATH: wpPath,
	MODULA_E2E_RUN: run,
	MODULA_E2E_AI_RETIREMENT:
		selectedSpec === 'abilities-ai-retirement.spec.cjs' ? '1' : '',
	MODULA_E2E_RUN_DIR: runDir,
	MODULA_E2E_LITE_ROOT: liteRoot,
	MODULA_E2E_PRO_ROOT: proRoot,
	MODULA_E2E_PRO_PACKAGE_ROOT: packageRoot
		? fs.realpathSync(packageRoot)
		: '',
	MODULA_E2E_PASSWORD: crypto.randomBytes(32).toString('hex'),
};
function write(name, data) {
	fs.writeFileSync(path.join(runDir, name), JSON.stringify(data, null, 2), {
		mode: 0o600,
	});
}
// The activation mode the current step runs in; null for shared setup and final cleanup.
let timingMode = null;
const timings = [];
/**
 * Record one runner step's wall-clock time and rewrite timings.json, so an interrupted run keeps
 * what it measured. A helper's entry also spans the WP-CLI actions it calls.
 */
function recordTiming(kind, step, started) {
	timings.push({
		mode: timingMode,
		kind,
		step,
		startedAt: started.toISOString(),
		seconds: (Date.now() - started.getTime()) / 1000,
	});
	write('timings.json', timings);
}
/**
 * Under --keep-going, record a failure inside the tolerated mode window and return a marker the
 * caller writes as its artifact. Setup, activation, restore, cleanup and interruption still throw.
 */
function tolerate(step, error, consequenceOf = null) {
	if (!keepGoing || !toleratedMode || interrupted) {
		throw error;
	}
	const lines = String(error.message).split('\n');
	const message = lines.find((line) => line.startsWith('Error:')) || lines[0];
	keepGoingFailures.push({
		mode: toleratedMode,
		step,
		message,
		...(consequenceOf ? { consequenceOf } : {}),
	});
	const suffix = consequenceOf ? ` (after ${consequenceOf})` : '';
	console.error(`[keep-going] ${toleratedMode} ${step}${suffix}: ${message}`);
	return { keepGoingFailure: true, step, message };
}
// Helpers switch modes mid-pass; a failed switch or restore would leave later steps in the
// wrong plugin state, so these actions always stop the run.
const untoleratedActions = ['mode', 'restore'];
function wordpress(action, extra = {}, cliArgs = []) {
	const started = new Date();
	try {
		return require('./wordpress-driver.cjs').wordpress(
			action,
			extra,
			cliArgs,
			env
		);
	} catch (error) {
		if (untoleratedActions.includes(action)) {
			throw error;
		}
		return tolerate(action, error);
	} finally {
		recordTiming('wp-cli', [action, ...cliArgs].join(' '), started);
	}
}
/** A pre-check helper module whose failure --keep-going may record. */
function precheckModule(file) {
	return async (...args) => {
		const recordedBefore = keepGoingFailures.length;
		const started = new Date();
		try {
			return await require(file)(...args);
		} catch (error) {
			// A helper usually fails on the marker of a step it called and that was already recorded.
			const cause = keepGoingFailures[recordedBefore];
			return tolerate(file, error, cause ? cause.step : null);
		} finally {
			recordTiming('helper', path.basename(file, '.cjs'), started);
		}
	};
}

function revision(root) {
	return {
		commit: execFileSync('git', ['rev-parse', 'HEAD'], {
			cwd: root,
			encoding: 'utf8',
		}).trim(),
		status: execFileSync('git', ['status', '--short'], {
			cwd: root,
			encoding: 'utf8',
		}),
		diffSha256: crypto
			.createHash('sha256')
			.update(
				execFileSync('git', ['diff', 'HEAD'], {
					cwd: root,
					// Tracked editor bundles can exceed Node's default 1 MiB buffer.
					maxBuffer: 64 * 1024 * 1024,
				})
			)
			.digest('hex'),
	};
}

function cleanupWordpress() {
	const metadataFile = path.join(runDir, 'environment.json');
	const metadata = fs.existsSync(metadataFile)
		? JSON.parse(fs.readFileSync(metadataFile))
		: null;
	if (metadata?.proPackageRoot) {
		// A package bootstrap failure must not prevent restoring the checkout.
		write(
			'pro-package-restoration.json',
			wordpress('pro-package-restore', {}, [
				`--skip-plugins=${path.dirname(metadata.plugins.pro)}`,
			])
		);
	}
	return wordpress('cleanup');
}
function hashAssets(root, directory, output = {}) {
	const full = path.join(root, directory);
	if (!fs.existsSync(full)) {
		return output;
	}
	for (const entry of fs.readdirSync(full, { withFileTypes: true })) {
		const relative = path.join(directory, entry.name);
		if (entry.isDirectory()) {
			hashAssets(root, relative, output);
		} else if (/\.(js|css)$/.test(entry.name)) {
			output[relative] = crypto
				.createHash('sha256')
				.update(fs.readFileSync(path.join(root, relative)))
				.digest('hex');
		}
	}
	return output;
}

/**
 * Delete run folders beyond the retention limit. Called only while this run owns the site lock,
 * so no other run is active; a run whose cleanup failed keeps the lock and blocks pruning until
 * it is recovered. Failures are logged and never stop the run.
 */
function pruneArtifacts() {
	let folders;
	try {
		folders = fs
			.readdirSync(artifacts, { withFileTypes: true })
			.filter((entry) => entry.isDirectory())
			.map((entry) => ({
				name: entry.name,
				mtimeMs: fs.statSync(path.join(artifacts, entry.name)).mtimeMs,
			}));
	} catch (error) {
		console.error(`Skipped pruning old runs: ${error.message}`);
		return;
	}
	const expired = expiredRuns(folders, {
		...retention,
		now: Date.now(),
		protectedRuns: [run],
	});
	let pruned = 0;
	for (const name of expired) {
		try {
			fs.rmSync(path.join(artifacts, name), { recursive: true });
			pruned++;
		} catch (error) {
			console.error(`Could not prune ${name}: ${error.message}`);
		}
	}
	if (expired.length) {
		console.log(
			`Pruned ${pruned} of ${expired.length} old run folder(s), keeping the newest ${retention.keepRuns} or the last ${retention.keepDays} day(s).`
		);
	}
}

const debugFile = path.join(wpPath, 'wp-content/debug.log');
const debugBefore = fs.existsSync(debugFile) ? fs.statSync(debugFile).size : 0;
function debugEvidence() {
	const after = fs.existsSync(debugFile) ? fs.statSync(debugFile).size : 0;
	const delta = fs.existsSync(debugFile)
		? fs
				.readFileSync(debugFile)
				.subarray(after >= debugBefore ? debugBefore : 0)
				.toString()
		: '';
	const evidence = {
		beforeBytes: debugBefore,
		afterBytes: after,
		truncatedExternally: after < debugBefore,
		addedBytes: Buffer.byteLength(delta),
		databaseErrors: (delta.match(/WordPress database error/g) || []).length,
		warnings: (delta.match(/PHP Warning:/g) || []).length,
		fatals: (delta.match(/PHP Fatal error:/g) || []).length,
		notices: (delta.match(/PHP Notice:/g) || []).length,
		deprecated: (delta.match(/PHP Deprecated:/g) || []).length,
	};
	write('debug-log.json', evidence);
	return evidence;
}

let child;
let interrupted = false;
let ownsLock = false;
for (const signal of ['SIGINT', 'SIGTERM']) {
	process.on(signal, () => {
		interrupted = true;
		if (child) {
			process.kill(-child.pid, 'SIGTERM');
		}
	});
}
async function command(bin, args, cwd, log, extraEnv = {}) {
	if (interrupted) {
		throw new Error('Interrupted; restoring the dev site.');
	}
	const fd = log ? fs.openSync(path.join(runDir, log), 'w', 0o600) : null;
	const started = new Date();
	try {
		const code = await new Promise((resolve, reject) => {
			child = spawn(bin, args, {
				cwd,
				detached: true,
				env: { ...env, ...extraEnv },
				stdio: fd === null ? 'inherit' : ['ignore', fd, fd],
			});
			child.once('error', reject);
			child.once('exit', (status) => resolve(status ?? 1));
		});
		if (code !== 0 || interrupted) {
			throw new Error(
				`${bin} ${args.join(' ')} failed (${code}); see ${log || runDir}`
			);
		}
	} finally {
		child = null;
		// Only the specs command has no log of its own.
		recordTiming(
			'command',
			log ? log.replace(/\.log$/, '') : 'specs',
			started
		);
		if (fd !== null) {
			fs.closeSync(fd);
		}
	}
}

async function cleanupProofingMail() {
	if (fs.existsSync(path.join(runDir, 'proofing-mail-enabled.json'))) {
		write(
			'proofing-mail-cleanup.json',
			await require('./proofing-mail.cjs')(run, true)
		);
	}
}

async function main() {
	console.log(`WordPress E2E artifacts: ${runDir}`);
	if (recovery) {
		write('cleanup.json', cleanupWordpress());
		try {
			await cleanupProofingMail();
		} finally {
			debugEvidence();
			fs.rmSync(path.join(runDir, 'auth.json'), { force: true });
		}
		return;
	}
	const response = await fetch('http://localhost:10003/wp-login.php', {
		signal: AbortSignal.timeout(15000),
	});
	if (!response.ok) {
		throw new Error('The designated dev site is unavailable.');
	}
	const original = wordpress('begin');
	ownsLock = true;
	try {
		pruneArtifacts();
		write('environment.json', {
			...original,
			proPackageRoot: env.MODULA_E2E_PRO_PACKAGE_ROOT || null,
			site: 'http://localhost:10003',
			startedAt: new Date().toISOString(),
			node: process.version,
			playwright: require('@playwright/test/package.json').version,
			measurementBuild:
				process.env.MODULA_PERFORMANCE_BUILD || 'working-tree',
			fixtureSha256: crypto
				.createHash('sha256')
				.update(fs.readFileSync(path.join(__dirname, 'wordpress.php')))
				.digest('hex'),
			lite: revision(liteRoot),
			pro: revision(proRoot),
		});
		if (
			!nativeOnly &&
			!foldersOnly &&
			!proCompatibilityOnly &&
			!process.argv.includes('--skip-build')
		) {
			for (const script of ['build', 'min:js', 'min:css']) {
				await command(
					'npm',
					['run', script],
					liteRoot,
					`${script.replace(':', '-')}.log`
				);
			}
			await command('npm', ['run', 'build'], proRoot, 'pro-build.log');
		}
		write('assets.json', {
			buildsReused:
				nativeOnly ||
				foldersOnly ||
				proCompatibilityOnly ||
				process.argv.includes('--skip-build'),
			plugins: original.plugins,
			lite: {
				...hashAssets(liteRoot, 'assets'),
				...hashAssets(liteRoot, 'includes'),
				...hashAssets(liteRoot, 'wpchill-folders/build'),
			},
			pro: {
				...hashAssets(packageRoot || proRoot, 'assets'),
				...hashAssets(
					packageRoot || proRoot,
					'includes/public/settings-editor-pro-core'
				),
				...hashAssets(packageRoot || proRoot, 'includes/extensions'),
			},
		});
		if (packageRoot) {
			write('pro-package.json', wordpress('pro-package-prepare'));
		}
		if (
			!foldersOnly &&
			!proCompatibilityOnly &&
			prechecksFor('abilities-media.spec.cjs')
		) {
			write('media-trash-fixture.json', wordpress('media-trash-prepare'));
		}
		const catalog = wordpress('seed');
		write('catalog.json', catalog);
		if (!selectedSpec || selectedSpec === 'abilities-settings.spec.cjs') {
			write(
				'abilities-field-requirements.json',
				JSON.parse(
					execFileSync(
						php,
						[
							path.join(
								__dirname,
								'abilities-field-requirements.php'
							),
						],
						{
							encoding: 'utf8',
						}
					)
				)
			);
		}
		if (proCompatibilityOnly) {
			await require('./abilities-pro-compatibility.cjs')({
				wordpress,
				write,
				env,
				runDir,
				proRoot,
			});
			return;
		}
		if (foldersOnly) {
			await require('./abilities-folders.cjs')({
				wordpress,
				write,
				env,
				runDir,
			});
			return;
		}
		if (!nativeOnly) {
			const browser = await chromium.launch({ channel: 'chrome' });
			try {
				write('browser.json', { version: browser.version() });
				// Authenticate before tracing: neither login POST nor password enters traces.
				const context = await browser.newContext();
				const page = await context.newPage();
				await page.goto('http://localhost:10003/wp-login.php');
				await page.getByLabel('Username or Email Address').fill(run);
				await page
					.getByLabel('Password', { exact: true })
					.fill(env.MODULA_E2E_PASSWORD);
				await Promise.all([
					page.waitForURL('**/wp-admin/**'),
					page
						.getByRole('button', { name: 'Log In', exact: true })
						.click(),
				]);
				write('auth.json', await context.storageState());
			} finally {
				await browser.close();
			}
		}
		const operationsPassword = env.MODULA_E2E_PASSWORD;
		delete env.MODULA_E2E_PASSWORD;
		for (const mode of ['lite', 'pro']) {
			timingMode = mode;
			fs.mkdirSync(path.join(runDir, mode), { recursive: true });
			try {
				write(
					`${mode}/activation.json`,
					wordpress('mode', { MODULA_E2E_MODE: mode })
				);
				if (packageRoot && mode === 'pro') {
					// Package boot needs the owned policy fixture even for browser-only specs.
					wordpress('abilities-transport-prepare');
					write(
						'pro/package-bootstrap.json',
						wordpress('pro-package-check', {
							MODULA_E2E_POLICY: 'baseline',
						})
					);
				}
				toleratedMode = mode;
				if (!selectedSpec || selectedSpec === 'item-link-xss.spec.cjs') {
					write(
						`${mode}/item-link-xss.json`,
						wordpress('item-link-xss', { MODULA_E2E_MODE: mode })
					);
				}
				if (
					!selectedSpec ||
					selectedSpec === 'beta-caption-albums.spec.cjs'
				) {
					write(
						`${mode}/beta-caption-albums.json`,
						wordpress('beta-caption-albums', {
							MODULA_E2E_MODE: mode,
						})
					);
				}
				if (
					!selectedSpec ||
					selectedSpec === 'gallery-business-operations.spec.cjs'
				) {
					write(
						`${mode}/gallery-business-operations.json`,
						wordpress('gallery-business-operations', {
							MODULA_E2E_MODE: mode,
						})
					);
				}
				if (
					!selectedSpec ||
					selectedSpec === 'settings-page.spec.cjs'
				) {
					write(
						`${mode}/settings-page.json`,
						wordpress('settings-page', {
							MODULA_E2E_MODE: mode,
						})
					);
				}
				if (
					!selectedSpec ||
					selectedSpec === 'legacy-rest-credentials.spec.cjs'
				) {
					write(
						`${mode}/legacy-rest-credentials.json`,
						wordpress('legacy-rest-credentials', {
							MODULA_E2E_MODE: mode,
						})
					);
				}
				if (
					!selectedSpec ||
					[
						'abilities-discovery.spec.cjs',
						'freeform-composition.spec.cjs',
						'abilities-creation.spec.cjs',
						'abilities-settings.spec.cjs',
						'abilities-composition.spec.cjs',
						'abilities-embedded.spec.cjs',
						'abilities-lifecycle.spec.cjs',
						'abilities-batch.spec.cjs',
						'abilities-albums.spec.cjs',
						'abilities-presets.spec.cjs',
						'abilities-media.spec.cjs',
						'abilities-administration.spec.cjs',
						'abilities-storage.spec.cjs',
						'abilities-cloud-image.spec.cjs',
						'abilities-cloud-jobs.spec.cjs',
						'abilities-watermark-video.spec.cjs',
						'vimeo-showcase.spec.cjs',
						'abilities-instagram-ai.spec.cjs',
						'abilities-ai-retirement.spec.cjs',
						'abilities-css-ai.spec.cjs',
						'abilities-proofing.spec.cjs',
						'abilities-agent.spec.cjs',
					].includes(selectedSpec)
				) {
					wordpress('abilities-transport-prepare', {
						MODULA_E2E_MODE: mode,
					});
				}
				if (
					!selectedSpec ||
					selectedSpec === 'abilities-agent.spec.cjs'
				) {
					write(
						`${mode}/abilities-agent.json`,
						wordpress('abilities-agent', { MODULA_E2E_MODE: mode })
					);
				}
				if (
					!selectedSpec ||
					selectedSpec === 'abilities-discovery.spec.cjs'
				) {
					write(
						`${mode}/abilities-discovery.json`,
						wordpress('abilities-discovery', {
							MODULA_E2E_MODE: mode,
						})
					);
					write(
						`${mode}/abilities-native-without-mcp.json`,
						wordpress(
							'abilities-native-without-mcp',
							{ MODULA_E2E_MODE: mode },
							['--skip-plugins=mcp-adapter']
						)
					);
				}
				if (
					!selectedSpec ||
					selectedSpec === 'freeform-composition.spec.cjs'
				) {
					write(
						`${mode}/abilities-freeform-native.json`,
						wordpress(
							'abilities-freeform',
							{ MODULA_E2E_MODE: mode },
							['--skip-plugins=mcp-adapter']
						)
					);
					await precheckModule('./abilities-freeform.cjs')({
						wordpress,
						write,
						env,
						mode,
						runDir,
						password: operationsPassword,
					});
				}
				if (selectedSpec === 'abilities-discovery.spec.cjs') {
					await precheckModule('./abilities-provider-policy.cjs')({
						wordpress,
						write,
						env,
						mode,
						password: operationsPassword,
					});
				}
				if (
					!selectedSpec ||
					selectedSpec === 'abilities-creation.spec.cjs'
				) {
					write(
						`${mode}/abilities-creation-prepare.json`,
						wordpress('abilities-creation-prepare', {
							MODULA_E2E_MODE: mode,
						})
					);
					write(
						`${mode}/abilities-creation-crash.json`,
						wordpress('abilities-creation-crash', {
							MODULA_E2E_MODE: mode,
						})
					);
					write(
						`${mode}/abilities-creation.json`,
						wordpress('abilities-creation', {
							MODULA_E2E_MODE: mode,
						})
					);
					write(
						`${mode}/abilities-creation-native-only.json`,
						wordpress(
							'abilities-creation-native-only',
							{ MODULA_E2E_MODE: mode },
							['--skip-plugins=mcp-adapter']
						)
					);
				}
				if (
					!selectedSpec ||
					selectedSpec === 'abilities-settings.spec.cjs'
				) {
					write(
						`${mode}/abilities-settings.json`,
						wordpress('abilities-settings', {
							MODULA_E2E_MODE: mode,
						})
					);
					write(
						`${mode}/abilities-settings-native-only.json`,
						wordpress(
							'abilities-settings-native-only',
							{ MODULA_E2E_MODE: mode },
							['--skip-plugins=mcp-adapter']
						)
					);
					await precheckModule('./abilities-settings-commercial.cjs')(
						{
							wordpress,
							write,
							env,
							mode,
							password: operationsPassword,
							runDir,
						}
					);
				}
				if (
					!selectedSpec ||
					selectedSpec === 'abilities-composition.spec.cjs'
				) {
					write(
						`${mode}/abilities-composition.json`,
						wordpress('abilities-composition', {
							MODULA_E2E_MODE: mode,
						})
					);
					write(
						`${mode}/abilities-composition-native-only.json`,
						wordpress(
							'abilities-composition-native-only',
							{ MODULA_E2E_MODE: mode },
							['--skip-plugins=mcp-adapter']
						)
					);
				}
				if (
					!selectedSpec ||
					selectedSpec === 'abilities-embedded.spec.cjs'
				) {
					write(
						`${mode}/abilities-embedded.json`,
						wordpress('abilities-embedded', {
							MODULA_E2E_MODE: mode,
						})
					);
					write(
						`${mode}/abilities-embedded-native-only.json`,
						wordpress(
							'abilities-embedded-native-only',
							{ MODULA_E2E_MODE: mode },
							['--skip-plugins=mcp-adapter']
						)
					);
				}
				if (
					!selectedSpec ||
					selectedSpec === 'abilities-lifecycle.spec.cjs'
				) {
					write(
						`${mode}/abilities-lifecycle.json`,
						wordpress('abilities-lifecycle', {
							MODULA_E2E_MODE: mode,
						})
					);
					write(
						`${mode}/abilities-lifecycle-native-only.json`,
						wordpress(
							'abilities-lifecycle-native-only',
							{ MODULA_E2E_MODE: mode },
							['--skip-plugins=mcp-adapter']
						)
					);
				}
				if (
					!selectedSpec ||
					selectedSpec === 'abilities-proofing.spec.cjs'
				) {
					write('proofing-mail-enabled.json', { run });
					write(
						`${mode}/abilities-proofing.json`,
						wordpress(
							'abilities-proofing',
							{ MODULA_E2E_MODE: mode },
							['--skip-plugins=mcp-adapter']
						)
					);
					await precheckModule('./abilities-proofing.cjs')({
						write,
						env,
						mode,
						password: operationsPassword,
						runDir,
					});
				}
				if (
					!selectedSpec ||
					selectedSpec === 'abilities-css-ai.spec.cjs'
				) {
					write(
						`${mode}/abilities-css-ai.json`,
						wordpress(
							'abilities-css-ai',
							{
								MODULA_E2E_MODE: mode,
							},
							['--skip-plugins=mcp-adapter']
						)
					);
					await precheckModule('./abilities-css-ai.cjs')({
						write,
						env,
						mode,
						password: operationsPassword,
						runDir,
					});
				}
				if (
					!selectedSpec ||
					[
						'abilities-instagram-ai.spec.cjs',
						'abilities-ai-retirement.spec.cjs',
					].includes(selectedSpec)
				) {
					write(
						`${mode}/abilities-instagram-ai.json`,
						wordpress('abilities-instagram-ai', {
							MODULA_E2E_MODE: mode,
						})
					);
					write(
						`${mode}/abilities-instagram-ai-native.json`,
						wordpress(
							'abilities-instagram-ai-native',
							{ MODULA_E2E_MODE: mode },
							['--skip-plugins=mcp-adapter']
						)
					);
					await precheckModule('./abilities-instagram-ai.cjs')({
						write,
						env,
						mode,
						password: operationsPassword,
						runDir,
					});
				}
				if (
					!selectedSpec ||
					selectedSpec === 'abilities-watermark-video.spec.cjs'
				) {
					write(
						`${mode}/abilities-watermark-video.json`,
						wordpress('abilities-watermark-video', {
							MODULA_E2E_MODE: mode,
						})
					);
					write(
						`${mode}/abilities-watermark-video-native.json`,
						wordpress(
							'abilities-watermark-video-native',
							{ MODULA_E2E_MODE: mode },
							['--skip-plugins=mcp-adapter']
						)
					);
					await precheckModule('./abilities-watermark-video.cjs')({
						write,
						env,
						mode,
						password: operationsPassword,
						runDir,
						wordpress,
					});
				}
				if (prechecksFor('abilities-cloud-jobs.spec.cjs')) {
					write(
						`${mode}/abilities-cloud-jobs.json`,
						wordpress('abilities-cloud-jobs', {
							MODULA_E2E_MODE: mode,
						})
					);
					write(
						`${mode}/abilities-cloud-jobs-native-only.json`,
						wordpress(
							'abilities-cloud-jobs-native-only',
							{ MODULA_E2E_MODE: mode },
							['--skip-plugins=mcp-adapter']
						)
					);
					await precheckModule('./abilities-cloud-jobs.cjs')({
						write,
						env,
						mode,
						password: operationsPassword,
						runDir,
						wordpress,
					});
				}

				if (
					prechecksFor(
						'abilities-storage.spec.cjs',
						'abilities-cloud-image.spec.cjs'
					)
				) {
					write(
						`${mode}/abilities-storage.json`,
						wordpress('abilities-storage', {
							MODULA_E2E_MODE: mode,
						})
					);
					write(
						`${mode}/abilities-storage-native-only.json`,
						wordpress(
							'abilities-storage-native-only',
							{ MODULA_E2E_MODE: mode },
							['--skip-plugins=mcp-adapter']
						)
					);
					await precheckModule('./abilities-storage.cjs')({
						write,
						env,
						mode,
						password: operationsPassword,
						runDir,
					});
					if (selectedSpec === 'abilities-storage.spec.cjs') {
						await precheckModule('./abilities-organization.cjs')({
							wordpress,
							write,
							env,
							runDir,
							mode,
							password: operationsPassword,
							family: 'bound',
						});
					}
				}
				if (
					!selectedSpec ||
					selectedSpec === 'abilities-administration.spec.cjs'
				) {
					write(
						`${mode}/abilities-operations.json`,
						wordpress('abilities-operations', {
							MODULA_E2E_MODE: mode,
						})
					);
					write(
						`${mode}/abilities-operations-native-only.json`,
						wordpress(
							'abilities-operations-native-only',
							{ MODULA_E2E_MODE: mode },
							['--skip-plugins=mcp-adapter']
						)
					);
					await precheckModule('./abilities-operations.cjs')({
						password: operationsPassword,
						wordpress,
						write,
						env,
						runDir,
						mode,
					});
					write(
						`${mode}/abilities-administration.json`,
						wordpress('abilities-administration', {
							MODULA_E2E_MODE: mode,
						})
					);
					write(
						`${mode}/abilities-administration-native-only.json`,
						wordpress(
							'abilities-administration-native-only',
							{ MODULA_E2E_MODE: mode },
							['--skip-plugins=mcp-adapter']
						)
					);
					await precheckModule('./abilities-intake.cjs')({
						wordpress,
						write,
						env,
						runDir,
						mode,
						password: operationsPassword,
					});
					await precheckModule('./abilities-rejections.cjs')({
						wordpress,
						write,
						env,
						runDir,
						mode,
						password: operationsPassword,
					});
				}
				if (prechecksFor('abilities-media.spec.cjs')) {
					write(
						`${mode}/abilities-media.json`,
						wordpress('abilities-media', { MODULA_E2E_MODE: mode })
					);
					write(
						`${mode}/abilities-media-native-only.json`,
						wordpress(
							'abilities-media-native-only',
							{ MODULA_E2E_MODE: mode },
							[
								'--skip-plugins=mcp-adapter',
								'--exec=define("MEDIA_TRASH", true);',
							]
						)
					);
					await precheckModule('./abilities-organization.cjs')({
						wordpress,
						write,
						env,
						runDir,
						mode,
						password: operationsPassword,
						family: 'collections',
					});
				}
				if (
					!selectedSpec ||
					selectedSpec === 'abilities-presets.spec.cjs'
				) {
					write(
						`${mode}/abilities-presets.json`,
						wordpress('abilities-presets', {
							MODULA_E2E_MODE: mode,
						})
					);
					write(
						`${mode}/abilities-presets-native-only.json`,
						wordpress(
							'abilities-presets-native-only',
							{ MODULA_E2E_MODE: mode },
							['--skip-plugins=mcp-adapter']
						)
					);
				}
				if (prechecksFor('abilities-albums.spec.cjs')) {
					write(
						`${mode}/abilities-albums.json`,
						wordpress('abilities-albums', { MODULA_E2E_MODE: mode })
					);
					write(
						`${mode}/abilities-albums-native-only.json`,
						wordpress(
							'abilities-albums-native-only',
							{ MODULA_E2E_MODE: mode },
							['--skip-plugins=mcp-adapter']
						)
					);
				}
				if (
					!selectedSpec ||
					selectedSpec === 'abilities-batch.spec.cjs'
				) {
					write(
						`${mode}/abilities-batch-crash.json`,
						wordpress('abilities-batch-crash', {
							MODULA_E2E_MODE: mode,
						})
					);
					write(
						`${mode}/abilities-batch.json`,
						wordpress('abilities-batch', {
							MODULA_E2E_MODE: mode,
						})
					);
					write(
						`${mode}/abilities-batch-native-only.json`,
						wordpress(
							'abilities-batch-native-only',
							{ MODULA_E2E_MODE: mode },
							['--skip-plugins=mcp-adapter']
						)
					);
				}
				if (selectedSpec === 'abilities-batch.spec.cjs') {
					await precheckModule('./abilities-batch-commercial.cjs')({
						wordpress,
						write,
						env,
						mode,
						runDir,
						password: operationsPassword,
					});
				}
				if (!nativeOnly)
					await command(
						process.execPath,
						process.argv.includes('--performance')
							? [path.join(__dirname, 'performance.cjs')]
							: [
									require.resolve('@playwright/test/cli'),
									'test',
									'--config',
									path.join(
										__dirname,
										'playwright.config.cjs'
									),
									...(selectedSpec ? [selectedSpec] : []),
									...(selectedGrep
										? ['--grep', selectedGrep]
										: []),
								],
						liteRoot,
						null,
						{ MODULA_E2E_MODE: mode }
					).catch((error) => tolerate('playwright', error));
			} finally {
				toleratedMode = null;
				write(`${mode}/restoration.json`, wordpress('restore'));
			}
		}
	} finally {
		timingMode = null;
		try {
			write('cleanup.json', cleanupWordpress());
			let debug;
			try {
				await cleanupProofingMail();
			} finally {
				debug = debugEvidence();
			}
			ownsLock = false;
			if (keepGoing) {
				write('keep-going-failures.json', keepGoingFailures);
			}
			if (
				debug.databaseErrors ||
				debug.warnings ||
				debug.fatals ||
				debug.notices ||
				debug.deprecated
			) {
				throw new Error(
					`New PHP or database diagnostics in debug.log; see ${runDir}/debug-log.json`
				);
			}
			if (keepGoingFailures.length) {
				const primary = keepGoingFailures.filter(
					(failure) => !failure.consequenceOf
				).length;
				console.error(
					`${primary} tolerated failure(s), ${keepGoingFailures.length - primary} consequence(s); see ${runDir}/keep-going-failures.json`
				);
				process.exitCode = 1;
			}
		} finally {
			fs.rmSync(path.join(runDir, 'auth.json'), { force: true });
		}
	}
}

main().catch((error) => {
	console.error(error.message);
	if (ownsLock) {
		console.error(
			`Recover with: npm run test:wordpress-browser -- --cleanup ${run}`
		);
	}
	process.exitCode = 1;
});
