/* Which Local site the real WordPress suite runs against, and where Local keeps its runtime. */
const path = require('path');

const DEFAULTS = {
	site: 'dev',
	url: 'http://localhost:10003',
	proRoot: '../modula-pro',
	localApp: null,
};

// Environment variable that overrides each setting; unset or empty keeps the file or default.
const ENV_NAMES = {
	site: 'MODULA_E2E_SITE',
	url: 'MODULA_E2E_SITE_URL',
	proRoot: 'MODULA_E2E_PRO_PATH',
	localApp: 'MODULA_E2E_LOCAL_APP',
};

/**
 * The settings the environment sets.
 *
 * @param {Object} env Process environment.
 * @return {Object} Settings keyed as DEFAULTS.
 */
function fromEnv(env) {
	const settings = {};
	for (const [setting, name] of Object.entries(ENV_NAMES)) {
		if (env[name]) {
			settings[setting] = env[name];
		}
	}
	return settings;
}

/**
 * The settings in the config file, if there is one.
 *
 * @param {string} configFile Path of the JSON file.
 * @param {Object} fs         `existsSync` and `readFileSync`.
 * @return {Object} Settings keyed as DEFAULTS; throws on bad JSON or an unknown key.
 */
function fromFile(configFile, fs) {
	if (!fs.existsSync(configFile)) {
		return {};
	}
	let settings;
	try {
		settings = JSON.parse(fs.readFileSync(configFile, 'utf8'));
	} catch (error) {
		throw new Error(`${configFile} is not valid JSON: ${error.message}`);
	}
	for (const setting of Object.keys(settings)) {
		if (!(setting in DEFAULTS)) {
			throw new Error(`Unknown setting "${setting}" in ${configFile}.`);
		}
	}
	return settings;
}

/**
 * Refuse a setting that is not a non-empty string; `localApp` may stay null to search defaults.
 *
 * @param {Object} settings Merged settings.
 * @param {string} setting  Key to check.
 */
function requireString(settings, setting) {
	const value = settings[setting];
	if (setting === 'localApp' && value === null) {
		return;
	}
	if (typeof value !== 'string' || value === '') {
		throw new Error(`"${setting}" must be a non-empty string.`);
	}
}

/**
 * The site address as an origin without a trailing slash, as WordPress stores siteurl.
 *
 * @param {string} url Configured address.
 * @return {string} Origin; throws unless the address is http(s) without a path.
 */
function siteOrigin(url) {
	const invalid = new Error(
		`"url" must be an http(s) site address without a path, such as https://modula.com; got ${url}.`
	);
	let parsed;
	try {
		parsed = new URL(url);
	} catch {
		throw invalid;
	}
	const isSiteAddress =
		['http:', 'https:'].includes(parsed.protocol) &&
		parsed.pathname === '/' &&
		!parsed.search &&
		!parsed.hash;
	if (!isSiteAddress) {
		throw invalid;
	}
	return parsed.origin;
}

/**
 * Path helpers for the target platform, so results do not depend on the host running them.
 *
 * @param {string} platform `process.platform`.
 * @return {Object} `path.win32` or `path.posix`.
 */
function pathsFor(platform) {
	return platform === 'win32' ? path.win32 : path.posix;
}

/**
 * The site the run targets: environment, then the config file, then the macOS dev site.
 *
 * @param {Object} options
 * @param {string} options.platform   `process.platform` of the machine running Local.
 * @param {Object} options.env        Process environment; see ENV_NAMES.
 * @param {string} options.liteRoot   Absolute path of this Lite checkout; a relative
 *                                    `proRoot` is resolved from it.
 * @param {string} options.configFile Optional JSON file with any of the settings.
 * @param {Object} options.fs         `existsSync` and `readFileSync`.
 * @return {{site: string, url: string, proRoot: string, localApp: ?string}} Resolved settings.
 */
function siteConfig({ platform, env, liteRoot, configFile, fs }) {
	const settings = {
		...DEFAULTS,
		...fromFile(configFile, fs),
		...fromEnv(env),
	};
	for (const setting of Object.keys(DEFAULTS)) {
		requireString(settings, setting);
	}
	return {
		...settings,
		url: siteOrigin(settings.url),
		proRoot: pathsFor(platform).resolve(liteRoot, settings.proRoot),
	};
}

// Where Local keeps its data, PHP builds and bundled WP-CLI on each supported platform.
const PLATFORMS = {
	darwin: {
		dataRoot: ({ homedir }) =>
			path.posix.join(homedir, 'Library/Application Support/Local'),
		phpBin: ({ arch }) => `darwin-${arch}`,
		phpExecutable: 'bin/php',
		appCandidates: () => ['/Applications/Local.app'],
		wpCliInApp: 'Contents/Resources/extraResources/bin/wp-cli/wp-cli.phar',
		phpEnv: (binDir) => ({
			MAGICK_CODER_MODULE_PATH: path.posix.join(
				binDir,
				'ImageMagick/modules-Q16/coders'
			),
		}),
	},
	win32: {
		dataRoot: ({ env }) => path.win32.join(env.APPDATA, 'Local'),
		phpBin: () => 'win64',
		phpExecutable: 'php.exe',
		appCandidates: ({ env }) =>
			[
				env.ProgramFiles,
				env['ProgramFiles(x86)'],
				env.LOCALAPPDATA &&
					path.win32.join(env.LOCALAPPDATA, 'Programs'),
			]
				.filter(Boolean)
				.map((root) => path.win32.join(root, 'Local')),
		wpCliInApp: 'resources/extraResources/bin/wp-cli/wp-cli.phar',
		// php_imagick.dll loads ImageMagick's DLLs from PATH, as Local's own shell sets it up.
		// Windows spells the key Path; a second key in another case would make spawn's choice arbitrary.
		phpEnv: (binDir, { env }) => {
			const key =
				Object.keys(env).find(
					(name) => name.toUpperCase() === 'PATH'
				) || 'Path';
			const imageMagick = path.win32.join(binDir, 'ImageMagick');
			return {
				[key]: env[key] ? `${imageMagick};${env[key]}` : imageMagick,
			};
		},
	},
};

/**
 * Local's data folder and layout on the host.
 *
 * @param {Object} host See localRuntime().
 * @return {{host: Object, layout: Object, paths: Object, dataRoot: string}} Lookup context.
 */
function localInstall(host) {
	if (!Object.hasOwn(PLATFORMS, host.platform)) {
		throw new Error(`Local on ${host.platform} is not supported.`);
	}
	const layout = PLATFORMS[host.platform];
	return {
		host,
		layout,
		paths: pathsFor(host.platform),
		dataRoot: layout.dataRoot(host),
	};
}

/**
 * The configured site's entry in Local's sites.json.
 *
 * @param {Object} local See localInstall().
 * @param {string} name  Site name as Local shows it.
 * @return {Object} The entry; throws when sites.json is unreadable or no site has that name.
 */
function findSite(local, name) {
	const { host, paths, dataRoot } = local;
	const file = paths.join(dataRoot, 'sites.json');
	let sites;
	try {
		sites = Object.values(JSON.parse(host.fs.readFileSync(file, 'utf8')));
	} catch (error) {
		throw new Error(
			`Could not read Local's sites from ${file}: ${error.message}`
		);
	}
	const site = sites.find((entry) => entry.name === name);
	if (!site) {
		throw new Error(`No Local site named "${name}".`);
	}
	return site;
}

/**
 * The folder holding the site's PHP build, e.g. lightning-services/php-8.2.29+0/bin/darwin-arm64.
 *
 * @param {Object} local See localInstall().
 * @param {Object} site  Entry from sites.json.
 * @return {string} Folder path; throws when Local lacks the site's PHP version.
 */
function phpBinDir(local, site) {
	const { host, layout, paths, dataRoot } = local;
	const services = paths.join(dataRoot, 'lightning-services');
	const version = site.services.php.version;
	const service = host.fs
		.readdirSync(services)
		.find((name) => name.startsWith(`php-${version}+`));
	if (!service) {
		throw new Error(
			`Local has no PHP ${version} for the site "${site.name}".`
		);
	}
	return paths.join(services, service, 'bin', layout.phpBin(host));
}

/**
 * WP-CLI bundled with the configured Local install, or with the first default install found.
 *
 * @param {Object}  local    See localInstall().
 * @param {?string} localApp Configured install folder, or null.
 * @return {string} Path of wp-cli.phar; throws when none exists.
 */
function findWpCli(local, localApp) {
	const { host, layout, paths } = local;
	const apps = localApp ? [localApp] : layout.appCandidates(host);
	const candidates = apps.map((app) => paths.join(app, layout.wpCliInApp));
	const wpCli = candidates.find((file) => host.fs.existsSync(file));
	if (!wpCli) {
		throw new Error(
			`Local's WP-CLI was not found at ${candidates.join(', ')}. Set "localApp" to the folder Local is installed in.`
		);
	}
	return wpCli;
}

/**
 * The self-signed certificate Local's router serves for an https site, if it made one. Trusting
 * it alone keeps TLS verification on for everything else.
 *
 * @param {Object} local See localInstall().
 * @param {string} url   Site origin.
 * @return {?string} Certificate path, or null for http or when Local made none.
 */
function siteCertificate(local, url) {
	const { host, paths, dataRoot } = local;
	const { protocol, hostname } = new URL(url);
	if (protocol !== 'https:') {
		return null;
	}
	const file = paths.join(
		dataRoot,
		'run/router/nginx/certs',
		`${hostname}.crt`
	);
	return host.fs.existsSync(file) ? file : null;
}

/**
 * The Local runtime that serves the configured site.
 *
 * @param {Object} config        Result of siteConfig().
 * @param {Object} host
 * @param {string} host.platform `process.platform`.
 * @param {string} host.arch     `process.arch`.
 * @param {Object} host.env      Process environment.
 * @param {string} host.homedir  `os.homedir()`.
 * @param {Object} host.fs       `existsSync`, `readFileSync` and `readdirSync`.
 * @return {{wpPath: string, php: string, phpIni: string, wpCli: string, phpEnv: Object, caFile: ?string}}
 *         `phpEnv` holds variables PHP needs to load its extensions; `caFile` is the certificate
 *         to trust for an https site, when Local made one.
 */
function localRuntime(config, host) {
	const local = localInstall(host);
	const site = findSite(local, config.site);
	const binDir = phpBinDir(local, site);
	return {
		wpPath: local.paths.join(
			site.path.replace(/^~(?=$|[\\/])/, host.homedir),
			'app/public'
		),
		php: local.paths.join(binDir, local.layout.phpExecutable),
		phpIni: local.paths.join(
			local.dataRoot,
			'run',
			site.id,
			'conf/php/php.ini'
		),
		wpCli: findWpCli(local, config.localApp),
		phpEnv: local.layout.phpEnv(binDir, host),
		caFile: siteCertificate(local, config.url),
	};
}

/**
 * The site address of the current run, for specs and helpers. run.cjs resolves it once and puts
 * it in the environment of every process it starts.
 *
 * @param {Object} env Process environment.
 * @return {string} Origin without a trailing slash, e.g. http://localhost:10003.
 */
function siteUrl(env = process.env) {
	if (!env.MODULA_E2E_BASE_URL) {
		throw new Error(
			'Use npm run test:wordpress-browser so the run knows its site.'
		);
	}
	return env.MODULA_E2E_BASE_URL;
}

module.exports = { siteConfig, localRuntime, siteUrl };
