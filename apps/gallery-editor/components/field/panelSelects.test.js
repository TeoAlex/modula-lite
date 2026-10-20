/**
 * Every select in the settings panel is the menu select (SelectMenuControl),
 * so they share one height, font, caret and spacing (ticket 21). Jest here
 * cannot import the JSX modules, so the sources of the field renderer and
 * the panel are read: none may render admin-ui's native Select or a bare
 * `<select>`.
 */
import { readdirSync, readFileSync } from 'fs';
import { join, relative, resolve } from 'path';

/**
 * Source files under a folder, tests excluded.
 *
 * @param {string} folder
 * @return {string[]} Paths.
 */
function sourceFiles(folder) {
	return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
		const path = join(folder, entry.name);
		if (entry.isDirectory()) {
			return sourceFiles(path);
		}

		return /\.jsx?$/.test(entry.name) && !/\.test\.js$/.test(entry.name)
			? [path]
			: [];
	});
}

const PANEL_SOURCES = [
	...sourceFiles(__dirname),
	...sourceFiles(resolve(__dirname, '../sidebar/settings-panel')),
	...sourceFiles(resolve(__dirname, '../schema')),
	// The Motion hub's preset row; the rest of the builder is its own panel.
	resolve(__dirname, '../hover-effect-builder/HoverEffectPresetRow.jsx'),
];

const sources = PANEL_SOURCES.map((path) => ({
	file: relative(resolve(__dirname, '..'), path),
	code: readFileSync(path, 'utf8'),
}));

// `Select` in an import list from admin-ui (not `SelectMenu…` or similar).
const ADMIN_UI_SELECT_IMPORT =
	/import\s*\{[^}]*\bSelect\b[^}]*\}\s*from\s*'admin-ui'/;

describe('settings panel selects', () => {
	test('the sources were found', () => {
		expect(sources.map((source) => source.file)).toEqual(
			expect.arrayContaining([
				'field/kinds/selectKind.jsx',
				'sidebar/settings-panel/SettingsPanel.jsx',
				'schema/schemaRowKinds.jsx',
				'hover-effect-builder/HoverEffectPresetRow.jsx',
			])
		);
	});

	test('no panel source imports admin-ui’s native Select', () => {
		const offenders = sources
			.filter(({ code }) => ADMIN_UI_SELECT_IMPORT.test(code))
			.map(({ file }) => file);

		expect(offenders).toEqual([]);
	});

	test('no panel source renders a bare <select>', () => {
		const offenders = sources
			.filter(({ code }) => /<select\b/.test(code))
			.map(({ file }) => file);

		expect(offenders).toEqual([]);
	});
});
