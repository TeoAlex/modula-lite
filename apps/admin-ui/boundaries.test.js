/**
 * admin-ui serves every redesigned screen (ADR 0046): it imports nothing
 * from a screen's app or from Shared UI, and reads no screen's globals; the
 * page passes what it needs. Jest here cannot import the JSX modules, so
 * the sources are read.
 */
import { readdirSync, readFileSync } from 'fs';
import { join, relative, resolve, sep } from 'path';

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

const sources = sourceFiles(__dirname).map((path) => ({
	path,
	code: readFileSync(path, 'utf8'),
}));

// The folders under apps/; their webpack aliases share these names.
const APPS = readdirSync(resolve(__dirname, '..'), {
	withFileTypes: true,
})
	.filter((entry) => entry.isDirectory())
	.map((entry) => entry.name);

// The module of an import, a re-export or a side-effect import
// (`import './x.scss'`), as a top-level statement.
const MODULE_SPECIFIER = /^(?:import|export) (?:[^;]*?from )?'([^']+)';/gm;

/**
 * Whether an import specifier reaches outside admin-ui: a relative path
 * that leaves its folder, or an app alias (admin-ui itself included).
 *
 * @param {string} specifier
 * @param {string} importer  Path of the importing file.
 * @return {boolean} Whether it does.
 */
function leavesAdminUi(specifier, importer) {
	if (specifier.startsWith('.')) {
		return !resolve(importer, '..', specifier).startsWith(__dirname + sep);
	}

	return APPS.includes(specifier.split('/')[0]);
}

describe('admin-ui boundaries', () => {
	it('imports from no app and not from itself by alias', () => {
		const crossings = sources.flatMap(({ path, code }) =>
			[...code.matchAll(MODULE_SPECIFIER)]
				.map((match) => match[1])
				.filter((specifier) => leavesAdminUi(specifier, path))
				.map(
					(specifier) => `${relative(__dirname, path)}: ${specifier}`
				)
		);

		expect(crossings).toEqual([]);
	});

	it('reads no Modula screen global', () => {
		const readers = sources
			.filter(({ code }) => /window\.modula/.test(code))
			.map(({ path }) => relative(__dirname, path));

		expect(readers).toEqual([]);
	});
});
