/**
 * Seam: Fancybox vendor defaults must land on the lightbox CSS host
 * (`.modula-best-grid-gallery`), not under an impossible
 * `.modula-best-grid-gallery :root` descendant. Document-level `html` /
 * `body` scroll-lock selectors stay unscoped.
 *
 * @jest-environment node
 */

const fs = require('fs');
const path = require('path');
const sass = require('sass');
const postcss = require('postcss');
const {
	transformFancyboxVendorSelector,
	createFancyboxVendorPrefixPlugin,
} = require('./prefixFancyboxVendorCss');

const vendorScopedScss = path.join(
	__dirname,
	'_fancybox-v6-vendor-scoped.scss'
);

describe('transformFancyboxVendorSelector', () => {
	const prefix = '.modula-best-grid-gallery';

	it('maps :root defaults onto the lightbox CSS host', () => {
		expect(
			transformFancyboxVendorSelector(
				prefix,
				':root',
				`${prefix} :root`
			)
		).toBe(prefix);
	});

	it('leaves html and body document selectors unscoped', () => {
		expect(
			transformFancyboxVendorSelector(
				prefix,
				'html.with-fancybox',
				`${prefix} html.with-fancybox`
			)
		).toBe('html.with-fancybox');
		expect(
			transformFancyboxVendorSelector(
				prefix,
				'html.with-fancybox body.hide-scrollbar',
				`${prefix} html.with-fancybox body.hide-scrollbar`
			)
		).toBe('html.with-fancybox body.hide-scrollbar');
	});

	it('prefixes ordinary Fancybox selectors under the host', () => {
		expect(
			transformFancyboxVendorSelector(
				prefix,
				'.fancybox__thumbs',
				`${prefix} .fancybox__thumbs`
			)
		).toBe(`${prefix} .fancybox__thumbs`);
	});
});

describe('scoped Fancybox vendor CSS', () => {
	async function compileScopedVendorCss() {
		const css = sass.compile(vendorScopedScss, {
			style: 'compressed',
			loadPaths: [path.join(__dirname, '../../..')],
		}).css;
		const result = await postcss([
			createFancyboxVendorPrefixPlugin(),
		]).process(css, { from: vendorScopedScss });
		return result.css;
	}

	it('applies thumbnail geometry defaults on the host, not under :root', async () => {
		const css = await compileScopedVendorCss();
		expect(css).not.toMatch(/\.modula-best-grid-gallery\s+:root\b/);
		expect(css).toMatch(
			/\.modula-best-grid-gallery\{[^}]*--f-thumb-clip-width:\s*46px/
		);
		expect(css).toMatch(
			/\.modula-best-grid-gallery\{[^}]*--f-thumb-width:\s*94px/
		);
	});

	it('keeps Fancybox html scroll-lock selectors at document level', async () => {
		const css = await compileScopedVendorCss();
		expect(css).not.toMatch(/\.modula-best-grid-gallery\s+html\b/);
		expect(css).toMatch(/html\.with-fancybox\{/);
		expect(css).toMatch(
			/html\.with-fancybox\s+body\.hide-scrollbar\{/
		);
	});

	it('still scopes ordinary Fancybox rules under the host', async () => {
		const css = await compileScopedVendorCss();
		expect(css).toMatch(/\.modula-best-grid-gallery\s+\.fancybox__thumbs\b/);
		expect(fs.existsSync(vendorScopedScss)).toBe(true);
	});
});
