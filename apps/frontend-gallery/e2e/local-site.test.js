/* eslint-env jest */
const { siteConfig, localRuntime, siteUrl } = require('./local-site.cjs');

/**
 * A read-only filesystem holding exactly the given files and directories.
 *
 * @param {Object} contents    File contents by path.
 * @param {Object} directories Entry names by directory path.
 * @return {Object} `existsSync`, `readFileSync` and `readdirSync`.
 */
function files(contents = {}, directories = {}) {
	return {
		existsSync: (file) => file in contents || file in directories,
		readFileSync: (file) => {
			if (!(file in contents)) {
				throw new Error(`ENOENT: ${file}`);
			}
			return contents[file];
		},
		readdirSync: (directory) => {
			if (!(directory in directories)) {
				throw new Error(`ENOENT: ${directory}`);
			}
			return directories[directory];
		},
	};
}

/**
 * Local's sites.json with one site.
 *
 * @param {Object} site Site entry.
 * @return {string} JSON.
 */
function sitesJson(site) {
	return JSON.stringify({ [site.id]: site });
}

const mac = {
	platform: 'darwin',
	env: {},
	liteRoot:
		'/Users/maintainer/Local Sites/dev/app/public/wp-content/plugins/modula-best-grid-gallery',
	configFile: '/Users/maintainer/e2e/local-site.json',
	fs: files(),
};

const windowsPlugins =
	'C:\\Users\\maintainer\\Local Sites\\modula\\app\\public\\wp-content\\plugins';
const windowsConfig = 'C:\\checkout\\e2e\\local-site.json';
const windows = {
	platform: 'win32',
	env: {},
	liteRoot: `${windowsPlugins}\\modula-best-grid-gallery`,
	configFile: windowsConfig,
	fs: files(),
};

describe('siteConfig', () => {
	it('keeps the macOS dev site on port 10003 and the sibling modula-pro without configuration', () => {
		expect(siteConfig(mac)).toEqual({
			site: 'dev',
			url: 'http://localhost:10003',
			proRoot:
				'/Users/maintainer/Local Sites/dev/app/public/wp-content/plugins/modula-pro',
			localApp: null,
		});
	});

	it('reads the site, its URL and a Pro path relative to Lite from the config file', () => {
		const config = siteConfig({
			...windows,
			fs: files({
				[windowsConfig]: JSON.stringify({
					site: 'modula',
					url: 'https://modula.com',
					proRoot: '../modula',
					localApp: 'C:\\sites\\Local',
				}),
			}),
		});

		expect(config).toEqual({
			site: 'modula',
			url: 'https://modula.com',
			proRoot: `${windowsPlugins}\\modula`,
			localApp: 'C:\\sites\\Local',
		});
	});

	it('lets the environment override the config file, one setting at a time', () => {
		const config = siteConfig({
			...windows,
			env: {
				MODULA_E2E_SITE: 'modula3',
				MODULA_E2E_SITE_URL: 'http://modula3.local',
				MODULA_E2E_PRO_PATH: 'D:\\pro',
				MODULA_E2E_LOCAL_APP: 'D:\\Local',
			},
			fs: files({
				[windowsConfig]: JSON.stringify({
					site: 'modula',
					url: 'https://modula.com',
					proRoot: '../modula',
				}),
			}),
		});

		expect(config).toEqual({
			site: 'modula3',
			url: 'http://modula3.local',
			proRoot: 'D:\\pro',
			localApp: 'D:\\Local',
		});
		expect(
			siteConfig({ ...windows, env: { MODULA_E2E_SITE_URL: '' } }).url
		).toBe('http://localhost:10003');
	});

	it('normalizes a trailing slash on the URL', () => {
		expect(
			siteConfig({
				...windows,
				env: { MODULA_E2E_SITE_URL: 'https://modula.com/' },
			}).url
		).toBe('https://modula.com');
	});

	it.each([
		[{ sites: 'modula' }, /Unknown setting "sites"/],
		[{ site: 7 }, /"site" must be a non-empty string/],
		[{ proRoot: '' }, /"proRoot" must be a non-empty string/],
		[{ url: 'modula.com' }, /"url" must be an http\(s\) site address/],
		[
			{ url: 'ftp://modula.com' },
			/"url" must be an http\(s\) site address/,
		],
		[
			{ url: 'https://modula.com/blog' },
			/"url" must be an http\(s\) site address/,
		],
	])('refuses the config file %j', (settings, message) => {
		expect(() =>
			siteConfig({
				...windows,
				fs: files({ [windowsConfig]: JSON.stringify(settings) }),
			})
		).toThrow(message);
	});

	it('names the config file when it is not valid JSON', () => {
		expect(() =>
			siteConfig({ ...windows, fs: files({ [windowsConfig]: '{site:' }) })
		).toThrow(windowsConfig);
	});
});

describe('localRuntime', () => {
	const macLocal = '/Users/maintainer/Library/Application Support/Local';
	const devSite = {
		id: 'abc123',
		name: 'dev',
		path: '~/Local Sites/dev',
		services: { php: { version: '8.2.29' } },
	};
	const macWpCli =
		'/Applications/Local.app/Contents/Resources/extraResources/bin/wp-cli/wp-cli.phar';
	const macHost = {
		platform: 'darwin',
		arch: 'arm64',
		env: {},
		homedir: '/Users/maintainer',
		fs: files(
			{
				[`${macLocal}/sites.json`]: sitesJson(devSite),
				[macWpCli]: '',
			},
			{
				[`${macLocal}/lightning-services`]: [
					'php-8.2.2+1',
					'php-8.2.29+0',
					'nginx-1.26.1+3',
				],
			}
		),
	};
	const devConfig = {
		site: 'dev',
		url: 'http://localhost:10003',
		proRoot: '/irrelevant',
		localApp: null,
	};

	it('finds the macOS dev site, its PHP, php.ini, ImageMagick coders and the bundled WP-CLI', () => {
		const services = `${macLocal}/lightning-services/php-8.2.29+0/bin/darwin-arm64`;

		expect(localRuntime(devConfig, macHost)).toEqual({
			wpPath: '/Users/maintainer/Local Sites/dev/app/public',
			php: `${services}/bin/php`,
			phpIni: `${macLocal}/run/abc123/conf/php/php.ini`,
			wpCli: macWpCli,
			phpEnv: {
				MAGICK_CODER_MODULE_PATH: `${services}/ImageMagick/modules-Q16/coders`,
			},
			caFile: null,
		});
	});

	const winLocal = 'C:\\Users\\maintainer\\AppData\\Roaming\\Local';
	const modulaSite = {
		id: 'lddC5VhcT',
		name: 'modula',
		path: '~\\Local Sites\\modula',
		services: { php: { version: '8.4.10' } },
	};
	const winWpCli =
		'C:\\sites\\Local\\resources\\extraResources\\bin\\wp-cli\\wp-cli.phar';
	const winCert = `${winLocal}\\run\\router\\nginx\\certs\\modula.com.crt`;
	const winHost = {
		platform: 'win32',
		arch: 'x64',
		env: {
			APPDATA: 'C:\\Users\\maintainer\\AppData\\Roaming',
			Path: 'C:\\Windows\\system32;C:\\Windows',
		},
		homedir: 'C:\\Users\\maintainer',
		fs: files(
			{
				[`${winLocal}\\sites.json`]: sitesJson(modulaSite),
				[winWpCli]: '',
				[winCert]: '',
			},
			{
				[`${winLocal}\\lightning-services`]: [
					'php-8.4.10+0',
					'php-8.4.16+1',
				],
			}
		),
	};
	const modulaConfig = {
		site: 'modula',
		url: 'https://modula.com',
		proRoot: '/irrelevant',
		localApp: 'C:\\sites\\Local',
	};

	it('finds the Windows site, php.exe, its ImageMagick DLLs, WP-CLI in a custom install and the site certificate', () => {
		const binDir = `${winLocal}\\lightning-services\\php-8.4.10+0\\bin\\win64`;

		expect(localRuntime(modulaConfig, winHost)).toEqual({
			wpPath: 'C:\\Users\\maintainer\\Local Sites\\modula\\app\\public',
			php: `${binDir}\\php.exe`,
			phpIni: `${winLocal}\\run\\lddC5VhcT\\conf\\php\\php.ini`,
			wpCli: winWpCli,
			phpEnv: {
				Path: `${binDir}\\ImageMagick;C:\\Windows\\system32;C:\\Windows`,
			},
			caFile: winCert,
		});
	});

	it('finds WP-CLI in a default Windows install when no Local folder is configured', () => {
		const programFilesCli =
			'C:\\Program Files (x86)\\Local\\resources\\extraResources\\bin\\wp-cli\\wp-cli.phar';
		const host = {
			...winHost,
			env: {
				...winHost.env,
				'ProgramFiles(x86)': 'C:\\Program Files (x86)',
			},
			fs: files(
				{
					[`${winLocal}\\sites.json`]: sitesJson(modulaSite),
					[programFilesCli]: '',
				},
				{ [`${winLocal}\\lightning-services`]: ['php-8.4.10+0'] }
			),
		};

		const runtime = localRuntime({ ...modulaConfig, localApp: null }, host);

		expect(runtime.wpCli).toBe(programFilesCli);
		expect(runtime.caFile).toBeNull();
	});

	it('explains a missing site, PHP build or WP-CLI', () => {
		expect(() =>
			localRuntime({ ...modulaConfig, site: 'modula9' }, winHost)
		).toThrow('No Local site named "modula9".');
		expect(() =>
			localRuntime(modulaConfig, {
				...winHost,
				fs: files(
					{ [`${winLocal}\\sites.json`]: sitesJson(modulaSite) },
					{ [`${winLocal}\\lightning-services`]: ['php-8.4.1+0'] }
				),
			})
		).toThrow('Local has no PHP 8.4.10 for the site "modula".');
		expect(() =>
			localRuntime({ ...modulaConfig, localApp: 'D:\\Nowhere' }, winHost)
		).toThrow(/WP-CLI was not found.*Set "localApp"/);
		expect(() =>
			localRuntime(modulaConfig, { ...winHost, platform: 'linux' })
		).toThrow('Local on linux is not supported.');
	});
});

describe('siteUrl', () => {
	it('is the address run.cjs gives every process it starts', () => {
		expect(siteUrl({ MODULA_E2E_BASE_URL: 'https://modula.com' })).toBe(
			'https://modula.com'
		);
	});

	it('refuses to guess outside a run', () => {
		expect(() => siteUrl({})).toThrow(/npm run test:wordpress-browser/);
	});
});
