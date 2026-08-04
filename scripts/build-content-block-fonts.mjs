/**
 * Copy latin woff2 subsets + generate @font-face CSS for content block presets.
 * Run after changing `content_block_google_font_registry()` weights or families.
 *
 * Output:
 * - assets/fonts/content-blocks/{preset}/*.woff2
 * - assets/css/front/content-block-fonts/{preset}.css
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const fontsOutRoot = path.join(root, 'assets/fonts/content-blocks');
const cssOutRoot = path.join(root, 'assets/css/front/content-block-fonts');

/** @type {Record<string, { pkg: string, family: string, filePrefix: string, weights: number[] }>} */
const PRESETS = {
	'gf-inter': {
		pkg: '@fontsource/inter',
		family: 'Inter',
		filePrefix: 'inter',
		weights: [400, 500, 600, 700, 800],
	},
	'gf-roboto': {
		pkg: '@fontsource/roboto',
		family: 'Roboto',
		filePrefix: 'roboto',
		weights: [400, 500, 700, 900],
	},
	'gf-open-sans': {
		pkg: '@fontsource/open-sans',
		family: 'Open Sans',
		filePrefix: 'open-sans',
		weights: [400, 600, 700, 800],
	},
	'gf-montserrat': {
		pkg: '@fontsource/montserrat',
		family: 'Montserrat',
		filePrefix: 'montserrat',
		weights: [400, 600, 700, 800],
	},
	'gf-raleway': {
		pkg: '@fontsource/raleway',
		family: 'Raleway',
		filePrefix: 'raleway',
		weights: [500, 600, 700, 800],
	},
	'gf-dm-sans': {
		pkg: '@fontsource/dm-sans',
		family: 'DM Sans',
		filePrefix: 'dm-sans',
		weights: [400, 500, 700],
	},
	'gf-oswald': {
		pkg: '@fontsource/oswald',
		family: 'Oswald',
		filePrefix: 'oswald',
		weights: [400, 600, 700],
	},
	'gf-playfair-display': {
		pkg: '@fontsource/playfair-display',
		family: 'Playfair Display',
		filePrefix: 'playfair-display',
		weights: [400, 600, 700],
	},
	'gf-merriweather': {
		pkg: '@fontsource/merriweather',
		family: 'Merriweather',
		filePrefix: 'merriweather',
		weights: [400, 700, 900],
	},
};

function ensureDir(dir) {
	fs.mkdirSync(dir, { recursive: true });
}

function buildPreset(presetKey, def) {
	const pkgDir = path.join(root, 'node_modules', def.pkg);
	const filesDir = path.join(pkgDir, 'files');
	if (!fs.existsSync(filesDir)) {
		throw new Error(`Missing fontsource package files: ${def.pkg}`);
	}

	const outFontDir = path.join(fontsOutRoot, presetKey);
	ensureDir(outFontDir);

	const cssChunks = [
		`/* Self-hosted ${def.family} for Modula content blocks (${presetKey}). */`,
	];

	for (const weight of def.weights) {
		const fileName = `${def.filePrefix}-latin-${weight}-normal.woff2`;
		const srcPath = path.join(filesDir, fileName);
		if (!fs.existsSync(srcPath)) {
			throw new Error(`Missing weight file: ${srcPath}`);
		}
		const destPath = path.join(outFontDir, fileName);
		fs.copyFileSync(srcPath, destPath);

		const url = `../../../fonts/content-blocks/${presetKey}/${fileName}`;
		cssChunks.push(`@font-face {
  font-family: '${def.family}';
  font-style: normal;
  font-display: swap;
  font-weight: ${weight};
  src: url('${url}') format('woff2');
}`);
	}

	ensureDir(cssOutRoot);
	fs.writeFileSync(
		path.join(cssOutRoot, `${presetKey}.css`),
		`${cssChunks.join('\n\n')}\n`
	);
}

ensureDir(fontsOutRoot);
ensureDir(cssOutRoot);

for (const [presetKey, def] of Object.entries(PRESETS)) {
	buildPreset(presetKey, def);
}

const licenseSrc = path.join(
	root,
	'node_modules',
	'@fontsource/inter',
	'OFL.txt'
);
if (fs.existsSync(licenseSrc)) {
	fs.copyFileSync(
		licenseSrc,
		path.join(fontsOutRoot, 'OFL.txt')
	);
}

console.log(
	`Built ${Object.keys(PRESETS).length} content block font presets into assets/fonts/content-blocks and assets/css/front/content-block-fonts`
);
