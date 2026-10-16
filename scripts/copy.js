const fs = require('fs-extra');
const path = require('path');

const srcDir = path.join(__dirname, '..');
const buildDir = path.join(__dirname, '../build');

// Define directories and files to copy
const dirsToCopy = ['includes', 'assets', 'languages', 'wpchill-folders'];
const filesToCopy = [
	'Modula.php',
	'readme.md',
	'changelog.txt',
	'license.txt',
	'SECURITY.md',
	'readme.txt',
];

// Ensure build directory exists
fs.ensureDirSync(buildDir);

function isReleaseExcluded(rel) {
	const base = path.basename(rel);

	// Coding-agent instructions are development-only and must never ship.
	if (
		base === 'CLAUDE.md' ||
		base === 'AGENTS.md' ||
		rel.split(path.sep).includes('.claude')
	) {
		return true;
	}

	// Unit/integration tests (ours and bundled libraries') are development-only.
	if (rel.split(path.sep).includes('tests') || base.endsWith('.test.js')) {
		return true;
	}

	if (base === 'package-lock.json') {
		return true;
	}

	if (base.endsWith('.map')) {
		return true;
	}

	return false;
}

function shouldCopyPath(src) {
	const rel = path.relative(srcDir, src);
	if (!rel || rel.startsWith('..')) {
		return true;
	}

	// Exclude the dependency tree only — not webpack chunks named e.g.
	// node_modules_wordpress_icons_….modula-gallery.js under assets/js/front.
	if (rel.split(path.sep).includes('node_modules')) {
		return false;
	}

	// Local webpack output that must never ship: the Albums editor leftover
	// (moved to Pro) and the SCRIPT_DEBUG-only admin-ui demo page.
	const devOnlyAssetDirs = ['albums-editor', 'admin-ui-demo'].map((dir) =>
		path.join('assets', 'js', 'admin', dir)
	);
	if (
		devOnlyAssetDirs.some(
			(dir) => rel === dir || rel.startsWith(dir + path.sep)
		)
	) {
		return false;
	}

	const foldersSrc = path.join('wpchill-folders', 'src');
	const foldersTests = path.join('wpchill-folders', 'tests');
	const foldersWebpack = path.join('wpchill-folders', 'webpack.config.js');
	if (
		rel === foldersSrc ||
		rel.startsWith(foldersSrc + path.sep) ||
		rel === foldersTests ||
		rel.startsWith(foldersTests + path.sep) ||
		rel === foldersWebpack
	) {
		return false;
	}

	return !isReleaseExcluded(rel);
}

// Copy directories
dirsToCopy.forEach((dir) => {
	fs.copySync(path.join(srcDir, dir), path.join(buildDir, dir), {
		filter: shouldCopyPath,
	});
});

// Copy files
filesToCopy.forEach((file) => {
	fs.copySync(path.join(srcDir, file), path.join(buildDir, file));
});

console.log('Files copied to build directory');
