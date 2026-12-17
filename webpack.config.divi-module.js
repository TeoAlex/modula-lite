const path = require('path');
const defaultConfig = require('@wordpress/scripts/config/webpack.config');

const outputPath = path.resolve(__dirname, 'assets/js/divi-module');

/*
 * The Divi 5 module runs in the Visual Builder app window, which has Divi's globals but not
 * WordPress's script handles. Every import below resolves to a Divi global, and the asset file
 * lists the Divi handle that provides it.
 */
const vendorExternals = {
	react: { global: ['vendor', 'React'], handle: 'divi-vendor-react' },
	'react-dom': {
		global: ['vendor', 'ReactDOM'],
		handle: 'divi-vendor-react-dom',
	},
	'@wordpress/data': {
		global: ['vendor', 'wp', 'data'],
		handle: 'divi-vendor-wp-data',
	},
	'@wordpress/hooks': {
		global: ['vendor', 'wp', 'hooks'],
		handle: 'divi-vendor-wp-hooks',
	},
	'@wordpress/i18n': {
		global: ['vendor', 'wp', 'i18n'],
		handle: 'divi-vendor-wp-i18n',
	},
	jquery: { global: 'jQuery', handle: 'jquery' },
};

const DIVI_PACKAGE = /^@divi\/([a-z-]+)$/;

/**
 * @param {string} request Import request.
 * @return {string[]|string|undefined} Global the request resolves to; undefined bundles it.
 */
function requestToExternal(request) {
	const divi = request.match(DIVI_PACKAGE);
	if (divi) {
		// @divi/module-library is window.divi.moduleLibrary.
		return [
			'divi',
			divi[1].replace(/-([a-z])/g, (match, letter) =>
				letter.toUpperCase()
			),
		];
	}
	return vendorExternals[request]?.global;
}

/**
 * @param {string} request Import request.
 * @return {string|undefined} Script handle that provides the request.
 */
function requestToHandle(request) {
	const divi = request.match(DIVI_PACKAGE);
	if (divi) {
		return `divi-${divi[1]}`;
	}
	return vendorExternals[request]?.handle;
}

/**
 * @param {Object} rule Webpack module rule.
 * @return {boolean} Whether the rule compiles JavaScript (replaced below).
 */
function isScriptRule(rule) {
	return rule.test instanceof RegExp && rule.test.test('index.js');
}

const plugins = defaultConfig.plugins.map((plugin) => {
	switch (plugin.constructor.name) {
		case 'DependencyExtractionWebpackPlugin':
			return new plugin.constructor({
				...plugin.options,
				useDefaults: false,
				requestToExternal,
				requestToHandle,
			});
		case 'CopyPlugin':
			// Divi reads module.json and conversion-outline.json from the build folder.
			return new plugin.constructor({
				patterns: ['module.json', 'conversion-outline.json'].map(
					(file) => ({
						from: path.resolve(__dirname, 'apps/divi-module', file),
						to: outputPath,
					})
				),
			});
		default:
			return plugin;
	}
});

module.exports = {
	...defaultConfig,
	entry: { index: path.resolve(__dirname, 'apps/divi-module/index.js') },
	output: { ...defaultConfig.output, path: outputPath },
	module: {
		...defaultConfig.module,
		rules: [
			{
				test: /\.jsx?$/,
				exclude: /node_modules/,
				use: {
					loader: require.resolve('babel-loader'),
					options: {
						// The repo's babel config compiles JSX for react/jsx-runtime, which Divi does
						// not provide; this preset compiles it to createElement from Divi's React.
						babelrc: false,
						configFile: false,
						presets: [
							require.resolve('@wordpress/babel-preset-default'),
						],
					},
				},
			},
			...defaultConfig.module.rules.filter((rule) => !isScriptRule(rule)),
		],
	},
	plugins,
};
