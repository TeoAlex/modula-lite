const path = require('path');
const defaultConfig = require('@wordpress/scripts/config/webpack.config');
const isProduction = process.env.NODE_ENV === 'production';

module.exports = {
	...defaultConfig,
	resolve: {
		...defaultConfig.resolve,
		alias: {
			...(defaultConfig.resolve && defaultConfig.resolve.alias),
			'gallery-shared': path.resolve(__dirname, 'apps/gallery-shared'),
		},
	},
	mode: isProduction ? 'production' : 'development',
};
