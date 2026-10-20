/**
 * The license card serves every screen that manages the license (ADR 0049):
 * it builds on admin-ui only, imports nothing from a screen's app, and reads
 * no screen's globals; the screen decides whether to render it. Jest here
 * cannot import the JSX modules, so the sources are read.
 */
import { readdirSync, readFileSync } from 'fs';
import { join, relative, resolve, sep } from 'path';

const sources = readdirSync(__dirname)
	.filter((name) => /\.jsx?$/.test(name) && !/\.test\.js$/.test(name))
	.map((name) => ({
		path: join(__dirname, name),
		code: readFileSync(join(__dirname, name), 'utf8'),
	}));

// The folders under apps/; their webpack aliases share these names.
const APPS = readdirSync(resolve(__dirname, '..'), { withFileTypes: true })
	.filter((entry) => entry.isDirectory())
	.map((entry) => entry.name);

// The module of an import, a re-export or a side-effect import.
const MODULE_SPECIFIER = /^(?:import|export) (?:[^;]*?from )?'([^']+)';/gm;

/**
 * Whether an import reaches into another app: a relative path that leaves
 * this folder, or an app alias other than admin-ui.
 *
 * @param {string} specifier
 * @return {boolean} Whether it does.
 */
function reachesIntoApp(specifier) {
	if (specifier.startsWith('.')) {
		return !resolve(__dirname, specifier).startsWith(__dirname + sep);
	}
	const alias = specifier.split('/')[0];

	return 'admin-ui' !== alias && APPS.includes(alias);
}

describe('license card boundaries', () => {
	it('has sources to check', () => {
		expect(sources.length).toBeGreaterThan(0);
	});

	it('imports from no app but admin-ui', () => {
		const crossings = sources.flatMap(({ path, code }) =>
			[...code.matchAll(MODULE_SPECIFIER)]
				.map((match) => match[1])
				.filter(reachesIntoApp)
				.map(
					(specifier) => `${relative(__dirname, path)}: ${specifier}`
				)
		);

		expect(crossings).toEqual([]);
	});

	it('reads no page global', () => {
		const readers = sources
			.filter(({ code }) => /window\./.test(code))
			.map(({ path }) => relative(__dirname, path));

		expect(readers).toEqual([]);
	});
});
