'use strict';

const jsdocPlugin = require('eslint-plugin-jsdoc');

/** All `jsdoc/*` rules from eslint-plugin-jsdoc — ESLint has no rule-name wildcards in JSON. */
const jsdocRulesOff = Object.fromEntries(
	Object.keys(jsdocPlugin.rules).map((ruleId) => [`jsdoc/${ruleId}`, 'off'])
);

module.exports = {
	parser: '@babel/eslint-parser',
	env: {
		browser: true,
		es6: true,
		node: true,
	},
	extends: [
		'eslint:recommended',
		'plugin:import/recommended',
		'plugin:react/recommended',
		'plugin:jsx-a11y/recommended',
		'plugin:@wordpress/eslint-plugin/recommended',
		'plugin:@tanstack/eslint-plugin-query/recommended',
	],
	parserOptions: {
		ecmaVersion: 2018,
		sourceType: 'module',
		ecmaFeatures: {
			jsx: true,
		},
	},
	ignorePatterns: ['node_modules/', 'wpchill-folders/build/'],
	plugins: ['react', 'import', 'jsx-a11y', 'react-hooks', '@tanstack/query'],
	rules: {
		'babel/require-config-file': 'off',
		'react/no-unescaped-entities': 'off',
		'react/prop-types': 0,
		'react/jsx-uses-react': 'error',
		'react/jsx-uses-vars': 'error',
		'react/jsx-no-duplicate-props': 'error',
		'react/jsx-no-undef': 'error',
		'react/jsx-pascal-case': 'error',
		'react-hooks/rules-of-hooks': 'error',
		'react-hooks/exhaustive-deps': 'warn',
		'no-unused-vars': [
			'warn',
			{
				args: 'after-used',
				argsIgnorePattern: '^_',
				varsIgnorePattern: '^_',
				ignoreRestSiblings: true,
			},
		],
		'no-undef': 'error',
		'no-console': 'off',
		'@wordpress/no-unsafe-wp-apis': 'off',
		'import/no-extraneous-dependencies': 'off',
		'import/no-unresolved': 'off',
		'no-nested-ternary': 'off',
		...jsdocRulesOff,
	},
	settings: {
		react: {
			version: 'detect',
		},
	},
	overrides: [
		{
			files: [
				'apps/gallery-editor/**/*.{js,jsx}',
				'apps/frontend-gallery/**/*.{js,jsx}',
			],
			rules: {
				'no-restricted-imports': [
					'error',
					{
						paths: [
							{
								name: 'gallery-shared',
								message:
									'Import from gallery-shared/loader (detection), gallery-shared/runtime (visitor) or gallery-shared/preview (settings-editor).',
							},
						],
						patterns: [
							{
								group: [
									'gallery-shared/components/**',
									'gallery-shared/utils/**',
									'gallery-shared/store/**',
									'gallery-shared/layouts/**',
									'gallery-shared/context/**',
									'gallery-shared/lightbox/**',
									'gallery-shared/constants/**',
									'gallery-shared/video/**',
									'gallery-shared/hooks/**',
									'gallery-shared/api/**',
								],
								message:
									'Import from gallery-shared/loader, gallery-shared/runtime or gallery-shared/preview instead of deep paths.',
							},
						],
					},
				],
			},
		},
		{
			files: ['apps/frontend-gallery/loader.js'],
			rules: {
				'no-restricted-imports': [
					'error',
					{
						paths: ['gallery-shared'],
						patterns: [
							{
								group: [
									'gallery-shared/**',
									'!gallery-shared/loader',
								],
								message:
									'The detector must use gallery-shared/loader; load the mounting runtime through the asynchronous bootstrap.',
							},
						],
					},
				],
			},
		},
		{
			// ADR 0046: the two design systems never import each other.
			files: [
				'apps/admin-ui/**/*.{js,jsx}',
				'apps/admin-ui-demo/**/*.{js,jsx}',
			],
			rules: {
				'no-restricted-imports': [
					'error',
					{
						patterns: [
							{
								group: ['shared-ui', 'shared-ui/**'],
								message:
									'admin-ui is separate from Shared UI (ADR 0046). Add the control to admin-ui instead.',
							},
						],
					},
				],
			},
		},
		{
			files: ['apps/shared-ui/**/*.{js,jsx}'],
			rules: {
				'no-restricted-imports': [
					'error',
					{
						patterns: [
							{
								group: ['admin-ui', 'admin-ui/**'],
								message:
									'Shared UI is separate from admin-ui (ADR 0046).',
							},
						],
					},
				],
			},
		},
	],
};
