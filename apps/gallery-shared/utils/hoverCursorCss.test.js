/**
 * Hover cursor CSS: visitor tile links and the settings-editor preview tile.
 *
 * @jest-environment node
 */

import {
	buildHoverCursorCss,
	buildPreviewTileCursorCss,
} from './hoverCursorCss';

describe('buildPreviewTileCursorCss', () => {
	it('puts the visitor link cursor on the preview tile variable', () => {
		const args = { cursor: 'crosshair', lightbox: 'fancybox' };

		expect(buildHoverCursorCss('#modula-7', args)).toContain(
			'cursor:crosshair;'
		);
		expect(buildPreviewTileCursorCss('#modula-7', args)).toBe(
			'#modula-7 .modula-item{--modula-preview-tile-cursor:crosshair;}'
		);
	});

	it('leaves the variable unset when the tiles have no link', () => {
		expect(
			buildPreviewTileCursorCss('#modula-7', {
				cursor: 'crosshair',
				lightbox: 'no-link',
			})
		).toBe('');
	});

	it('uses the pointer when Change cursor is off', () => {
		expect(
			buildPreviewTileCursorCss('#modula-7', {
				cursor: 'crosshair',
				changeCursor: false,
			})
		).toBe('#modula-7 .modula-item{--modula-preview-tile-cursor:pointer;}');
	});
});
