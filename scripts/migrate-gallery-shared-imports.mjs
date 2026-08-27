#!/usr/bin/env node
/**
 * One-shot codemod: rewrite gallery-shared deep imports to runtime/preview entry points.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const APPS = ['gallery-editor', 'frontend-gallery', 'albums-editor'].map((d) =>
	path.join(ROOT, 'apps', d)
);

const RUNTIME_PREFIXES = new Set([
	'components/Gallery',
	'components/GalleryErrorBoundary',
	'store',
	'utils/data-loader',
	'utils/preloadState',
	'utils/fetchGalleryBootstrap',
	'utils/galleryBootstrapContext',
	'lightbox/lightboxOpenFacade.session',
	'lightbox/modulaDeeplinkFromHash',
]);

const IMPORT_RE =
	/import\s+(type\s+)?(?:(\*\s+as\s+\w+)|(\{[^}]+\})|(\w+))\s+from\s+(['"])gallery-shared\/([^'"]+)\5/g;

const RELATIVE_IMPORT_RE =
	/import\s+(?:(\{[^}]+\})|(\w+))\s+from\s+(['"])(\.\.\/)+gallery-shared\/([^'"]+)\3/g;

function entryForSubpath(subpath) {
	return RUNTIME_PREFIXES.has(subpath) ? 'runtime' : 'preview';
}

function walk(dir, out = []) {
	for (const name of fs.readdirSync(dir)) {
		const full = path.join(dir, name);
		const stat = fs.statSync(full);
		if (stat.isDirectory()) {
			walk(full, out);
		} else if (/\.(jsx?|tsx?)$/.test(name)) {
			out.push(full);
		}
	}
	return out;
}

function mergeImports(existing, entry, clause) {
	if (!existing.has(entry)) {
		existing.set(entry, new Set());
	}
	const trimmed = clause.replace(/\s+/g, ' ').trim();
	for (const part of trimmed.split(',')) {
		const piece = part.trim();
		if (piece) {
			existing.get(entry).add(piece);
		}
	}
}

function formatImport(entry, clauses) {
	const sorted = [...clauses].sort();
	return `import {\n\t${sorted.join(',\n\t')},\n} from 'gallery-shared/${entry}';`;
}

function transformSource(source, filePath) {
	const importsByEntry = new Map();
	let changed = false;

	const withoutAlias = source.replace(
		IMPORT_RE,
		(match, typeKw, ns, named, def, quote, subpath) => {
			changed = true;
			const entry = entryForSubpath(subpath);
			if (ns) {
				mergeImports(
					importsByEntry,
					entry,
					`* as ${ns.trim().replace(/^\*\s+as\s+/, '')}`
				);
			} else if (named) {
				mergeImports(
					importsByEntry,
					entry,
					named.replace(/^\{|\}$/g, '')
				);
			} else if (def) {
				mergeImports(importsByEntry, entry, def);
			}
			return '';
		}
	);

	const withoutRelative = withoutAlias.replace(
		RELATIVE_IMPORT_RE,
		(match, named, def, quote, subpath) => {
			changed = true;
			const entry = entryForSubpath(subpath);
			if (named) {
				mergeImports(
					importsByEntry,
					entry,
					named.replace(/^\{|\}$/g, '')
				);
			} else if (def) {
				mergeImports(importsByEntry, entry, def);
			}
			return '';
		}
	);

	if (!changed) {
		return source;
	}

	const importBlocks = [];
	for (const [entry, clauses] of [...importsByEntry.entries()].sort(
		([a], [b]) => a.localeCompare(b)
	)) {
		const hasDefaultOnly =
			clauses.size === 1 &&
			![...clauses][0].startsWith('{') &&
			![...clauses][0].includes(' as ');
		const list = [...clauses];
		if (hasDefaultOnly && list[0] === 'Gallery') {
			importBlocks.push(
				`import { Gallery } from 'gallery-shared/${entry}';`
			);
		} else if (list.some((c) => c.startsWith('* as '))) {
			for (const c of list) {
				importBlocks.push(
					`import ${c} from 'gallery-shared/${entry}';`
				);
			}
		} else {
			importBlocks.push(formatImport(entry, list));
		}
	}

	const cleaned = withoutRelative
		.replace(/\n{3,}/g, '\n\n')
		.replace(/^\n+/, '');

	const firstImport = cleaned.search(/^import\s/m);
	if (firstImport === -1) {
		return `${importBlocks.join('\n')}\n${cleaned}`;
	}

	return `${cleaned.slice(0, firstImport)}${importBlocks.join('\n')}\n${cleaned.slice(firstImport)}`;
}

let filesChanged = 0;
for (const appDir of APPS) {
	for (const file of walk(appDir)) {
		const before = fs.readFileSync(file, 'utf8');
		const after = transformSource(before, file);
		if (after !== before) {
			fs.writeFileSync(file, after);
			filesChanged += 1;
			console.log('updated', path.relative(ROOT, file));
		}
	}
}

console.log(`Done. ${filesChanged} files updated.`);
