const path = require('path');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');

const isProduction = process.env.NODE_ENV === 'production';

const config = {
	entry: {
		'modula-gallery': './apps/frontend-gallery/index.jsx',
	},
	resolve: {
		extensions: ['.jsx', '.js', '.json'],
		alias: {
			'gallery-shared': path.resolve(__dirname, 'apps/gallery-shared'),
		},
	},
	output: {
		filename: 'js/front/modula-gallery.js',
		path: path.resolve(__dirname, 'assets'),
		library: {
			name: 'ModulaGallery',
			type: 'umd',
			export: 'default',
		},
		globalObject: 'this',
	},
	module: {
		rules: [
			{
				test: /\.(js|jsx)$/,
				exclude: /node_modules\/(?!@fancyapps\/ui)/,
				use: {
					loader: 'babel-loader',
					options: {
						presets: [
							[
								'@babel/preset-env',
								{
									targets: {
										browsers: [
											'> 1%',
											'last 2 versions',
											'not ie <= 11',
										],
									},
									modules: false,
								},
							],
							[
								'@babel/preset-react',
								{
									runtime: 'automatic',
								},
							],
						],
					},
				},
			},
			{
				test: /\.(scss|css)$/,
				use: [
					MiniCssExtractPlugin.loader,
					'css-loader',
					{
						loader: 'sass-loader',
						options: {
							sassOptions: {
								outputStyle: isProduction
									? 'compressed'
									: 'expanded',
							},
						},
					},
				],
			},
		],
	},
	plugins: [
		new MiniCssExtractPlugin({
			filename: 'css/front/modula-gallery.css',
		}),
	],
	optimization: {
		minimize: isProduction,
	},
	devtool: isProduction ? false : 'source-map',
	mode: isProduction ? 'production' : 'development',
};

module.exports = config;
