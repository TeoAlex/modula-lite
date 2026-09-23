/**
 * Seam: create vs existing default + runtime coercion for theme-inherited visitor controls.
 *
 * @jest-environment node
 */

import fs from 'fs';
import path from 'path';
import {
	THEME_INHERIT_CONTROLS_CREATE_DEFAULT,
	THEME_INHERIT_CONTROLS_ROOT_CLASS,
	isThemeInheritControlsOn,
} from './themeInheritControls';

describe('theme-inherited visitor controls — create vs existing', () => {
	it('create default is ON for new Beta galleries', () => {
		expect(THEME_INHERIT_CONTROLS_CREATE_DEFAULT).toBe(true);
	});

	it('treats missing/unspecified as OFF so existing galleries keep plugin paint', () => {
		expect(isThemeInheritControlsOn(undefined)).toBe(false);
		expect(isThemeInheritControlsOn(null)).toBe(false);
		expect(isThemeInheritControlsOn('')).toBe(false);
		expect(isThemeInheritControlsOn(false)).toBe(false);
		expect(isThemeInheritControlsOn(0)).toBe(false);
		expect(isThemeInheritControlsOn('0')).toBe(false);
	});

	it('turns on only for an explicit on value', () => {
		expect(isThemeInheritControlsOn(true)).toBe(true);
		expect(isThemeInheritControlsOn(1)).toBe(true);
		expect(isThemeInheritControlsOn('1')).toBe(true);
		expect(isThemeInheritControlsOn('true')).toBe(true);
	});

	it('exposes the root modifier class used to gate opinionated control paint', () => {
		expect(THEME_INHERIT_CONTROLS_ROOT_CLASS).toBe(
			'modula--theme-inherit-controls'
		);
	});

	it('schema default for pagination.themeInheritControls is false (hydrate must not flip existing)', () => {
		const documentSrc = fs.readFileSync(
			path.join(
				__dirname,
				'../../../includes/v2/settings/data/settings-v2-document.php'
			),
			'utf8'
		);
		expect(documentSrc).toMatch(
			/'themeInheritControls'\s*=>\s*array\s*\([\s\S]*?'default'\s*=>\s*false/
		);
	});
});
