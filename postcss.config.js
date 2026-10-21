module.exports = {
	plugins: [
		require('autoprefixer'),
		require('postcss-prefix-selector')({
			prefix: '.modula-best-grid-gallery',
			exclude: [
				'html',
				'body',
				/^#wpchill-notifications-root/,
				/^#modula-settings-app/,
				/^#wpcontent/,
				/^#mgJo4qgDDlzuqMIoKOJU/,
			],
			// fancybox.css is already scoped under `.modula-best-grid-gallery`; skip double-prefix when bundled via settings-editor.
			// `[/\\]` so the paths also match on Windows.
			ignoreFiles: [
				/apps[/\\].*/,
				/.*\.module\.scss$/,
				/assets[/\\]css[/\\]front[/\\]fancybox\.css$/,
				/wpchill-folders[/\\].*/,
			],
		}),
	],
};
