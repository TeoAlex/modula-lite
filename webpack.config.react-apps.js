const path = require('path');
const defaultConfig = require('@wordpress/scripts/config/webpack.config');
const isProduction = process.env.NODE_ENV === 'production';

/*
 * @wordpress/scripts versions lazy JS chunks (`[name].js?ver=[chunkhash]`) but not their CSS
 * (`[name].css`), so a browser that cached a chunk stylesheet long-term keeps the old styles
 * after an update. A content hash in the name changes the URL whenever the CSS changes. It is
 * in the name, not a query, because the RTL plugin only handles assets ending in `.css`.
 * The plugin's own class is reused so it stays paired with the loader @wordpress/scripts uses.
 */
const plugins = defaultConfig.plugins.map((plugin) =>
	plugin.constructor.name === 'MiniCssExtractPlugin'
		? new plugin.constructor({
				...plugin.options,
				chunkFilename: '[name].[contenthash:8].css',
			})
		: plugin
);

module.exports = {
	...defaultConfig,
	resolve: {
		...defaultConfig.resolve,
		alias: {
			...(defaultConfig.resolve && defaultConfig.resolve.alias),
			'gallery-shared': path.resolve(__dirname, 'apps/gallery-shared'),
			'shared-ui': path.resolve(__dirname, 'apps/shared-ui'),
			'admin-ui': path.resolve(__dirname, 'apps/admin-ui'),
			'license-card': path.resolve(__dirname, 'apps/license-card'),
			'editor-shell': path.resolve(__dirname, 'apps/editor-shell'),
		},
	},
	plugins,
	mode: isProduction ? 'production' : 'development',
};
