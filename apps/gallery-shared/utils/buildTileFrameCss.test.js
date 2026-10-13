/**
 * Seam: Style frame CSS (border, radius, shadow) on gallery tile shells.
 *
 * @jest-environment node
 */

import { buildTileFrameCss } from './buildTileFrameCss';

const root = '#modula-7';

/**
 * @param {string} css
 * @param {string} declaration
 * @return {string[]} Selector lists of every rule containing the declaration.
 */
function selectorsWith(css, declaration) {
	return [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)]
		.filter(([, , body]) => body.includes(declaration))
		.map(([, selectors]) => selectors);
}

const styledFrame = {
	borderSizePx: 2,
	borderRadiusPx: 12,
	shadowSize: 8,
	borderColor: '#ff0000',
	shadowColor: '#333333',
};

const emptyFrame = {
	borderSizePx: 0,
	borderRadiusPx: 0,
	shadowSize: 0,
	borderColor: '#000000',
	shadowColor: '#000000',
};

describe('buildTileFrameCss', () => {
	it('draws the Freeform frame on the tile shell', () => {
		const css = buildTileFrameCss(root, {
			...styledFrame,
			galleryType: 'freeform',
		});
		const tile = `${root} .modula-freeform__tile`;

		expect(selectorsWith(css, 'border:2px solid #ff0000')[0]).toContain(
			tile
		);
		expect(selectorsWith(css, 'border-radius:12px')[0]).toContain(tile);
		expect(selectorsWith(css, 'box-shadow:#333333 0 0 8px')[0]).toContain(
			tile
		);
	});

	it('draws the Freeform frame once: the nested item is reset', () => {
		const css = buildTileFrameCss(root, {
			...styledFrame,
			galleryType: 'freeform',
		});

		expect(
			selectorsWith(css, 'border:none;box-shadow:none;border-radius:0')[0]
		).toContain(`${root} .modula-item-tiled > .modula-item`);
	});

	it('emits no frame rules when every frame value is empty', () => {
		expect(
			buildTileFrameCss(root, { ...emptyFrame, galleryType: 'freeform' })
		).toBe('');
	});

	it('keeps Custom Grid on its shell selector and inner reset', () => {
		const css = buildTileFrameCss(root, {
			...styledFrame,
			galleryType: 'custom-grid',
		});

		expect(selectorsWith(css, 'border:2px solid #ff0000')[0]).toContain(
			`${root} .modula-item,`
		);
		expect(
			selectorsWith(css, 'border:none;box-shadow:none;border-radius:0')[0]
		).toContain(`${root} .modula-item-tiled > .modula-item`);
	});

	it('leaves Polaroid shadow to its own frame', () => {
		const css = buildTileFrameCss(root, {
			...emptyFrame,
			shadowSize: 8,
			galleryType: 'polaroid',
		});

		expect(selectorsWith(css, 'box-shadow:#000000 0 0 8px')).toEqual([]);
		expect(css).toContain(
			`${root} .modula-polaroid-slot{box-shadow:none !important;`
		);
	});
});
