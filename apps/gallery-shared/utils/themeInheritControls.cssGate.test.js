/**
 * Seam: chrome CSS gating when themeInheritControls is on vs off.
 *
 * @jest-environment node
 */

import fs from 'fs';
import path from 'path';
import { THEME_INHERIT_CONTROLS_ROOT_CLASS } from './themeInheritControls';

const chromeScss = fs.readFileSync(
	path.join(__dirname, '../../frontend-gallery/_gallery-chrome.scss'),
	'utf8'
);
const modernGalleryPhp = fs.readFileSync(
	path.join(__dirname, '../../../includes/v2/class-modern-gallery.php'),
	'utf8'
);
const rootClassesSrc = fs.readFileSync(
	path.join(__dirname, '../hooks/useGalleryRootClasses.js'),
	'utf8'
);

describe('theme-inherited visitor controls — CSS gating', () => {
	it('gates opinionated pagination control paint behind the root modifier', () => {
		expect(chromeScss).toMatch(
			new RegExp(
				`\\.modula:not\\(\\.${THEME_INHERIT_CONTROLS_ROOT_CLASS}\\)[\\s\\S]*\\.modula-pagination button`
			)
		);
		expect(chromeScss).toMatch(
			new RegExp(
				`\\.modula:not\\(\\.${THEME_INHERIT_CONTROLS_ROOT_CLASS}\\)[\\s\\S]*\\.modula-pagination__load-more`
			)
		);
		expect(modernGalleryPhp).toMatch(
			new RegExp(
				`\\.modula:not\\(\\.${THEME_INHERIT_CONTROLS_ROOT_CLASS}\\)[\\s\\S]*\\.modula-pagination button`
			)
		);
	});

	it('gates opinionated filter select/button paint behind the root modifier', () => {
		expect(chromeScss).toMatch(
			new RegExp(
				`\\.modula:not\\(\\.${THEME_INHERIT_CONTROLS_ROOT_CLASS}\\)[\\s\\S]*\\.filters__select`
			)
		);
		expect(chromeScss).toMatch(
			new RegExp(
				`\\.modula:not\\(\\.${THEME_INHERIT_CONTROLS_ROOT_CLASS}\\)[\\s\\S]*\\.filters button`
			)
		);
		expect(chromeScss).toMatch(
			new RegExp(
				`\\.modula:not\\(\\.${THEME_INHERIT_CONTROLS_ROOT_CLASS}\\)[\\s\\S]*\\.modula_menu__link`
			)
		);
		expect(modernGalleryPhp).toMatch(
			new RegExp(
				`\\.modula:not\\(\\.${THEME_INHERIT_CONTROLS_ROOT_CLASS}\\)[\\s\\S]*\\.filters button`
			)
		);
		expect(modernGalleryPhp).toMatch(
			new RegExp(
				`\\.modula:not\\(\\.${THEME_INHERIT_CONTROLS_ROOT_CLASS}\\)[\\s\\S]*\\.filters__select`
			)
		);
	});

	it('keeps layout/position chrome ungated (no root modifier required)', () => {
		expect(chromeScss).toMatch(
			/\.modula \.modula-pagination\.modula-pagination--left/
		);
		expect(chromeScss).toMatch(/\.modula \.filters--dropdown/);
		expect(modernGalleryPhp).toMatch(
			/\.modula \.modula-pagination\.modula-pagination--left/
		);
	});

	it('wires useGalleryRootClasses to toggle the modifier from config', () => {
		expect(rootClassesSrc).toMatch(/THEME_INHERIT_CONTROLS_ROOT_CLASS/);
		expect(rootClassesSrc).toMatch(/themeInheritControls/);
	});
});
