const path = require('path');
const defaultConfig = require('@wordpress/scripts/config/webpack.config');

const configs = Array.isArray(defaultConfig) ? defaultConfig : [defaultConfig];

module.exports = configs.map((config) => ({
	...config,
	context: path.resolve(__dirname),
	entry: {
		'media-library': path.resolve(__dirname, 'src/media-library.js'),
		'storage-settings': path.resolve(__dirname, 'src/storage-settings.js'),
		'folders-workspace': path.resolve(
			__dirname,
			'src/folders-workspace.js'
		),
	},
	output: {
		...config.output,
		path: path.resolve(__dirname, 'build'),
		filename: '[name].js',
	},
}));
