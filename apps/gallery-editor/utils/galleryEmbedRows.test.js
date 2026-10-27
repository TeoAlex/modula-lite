/**
 * Seam: the gallery's Embed popover rows.
 *
 * @jest-environment node
 */

import { buildGalleryEmbedRows } from './galleryEmbedRows';

const PHP_ROWS = [
	{ id: 'modula', label: 'Embed gallery', code: '[modula id="89"]' },
	{
		id: 'modula_link',
		label: 'Link or image trigger',
		code: '[modula-link id="89"]Click here[/modula-link]',
	},
	{
		id: 'modula_download',
		label: 'Download button',
		code: '[modula-download id="89"]Download[/modula-download]',
	},
];

describe('buildGalleryEmbedRows', () => {
	it('returns no rows before the gallery exists', () => {
		expect(buildGalleryEmbedRows(0, PHP_ROWS)).toEqual([]);
	});

	it('copies the primary shortcode PHP sends, then the PHP call around it', () => {
		const [shortcode, php] = buildGalleryEmbedRows(89, PHP_ROWS);

		expect(shortcode).toMatchObject({
			id: 'shortcode',
			code: '[modula id="89"]',
			copyLabel: 'Copy gallery shortcode',
		});
		expect(php).toMatchObject({
			id: 'php',
			code: `<?php echo do_shortcode( '[modula id="89"]' ); ?>`,
		});
	});

	it('falls back to [modula id] when PHP sends no rows', () => {
		const rows = buildGalleryEmbedRows(12, undefined);

		expect(rows.map((row) => row.code)).toEqual([
			'[modula id="12"]',
			`<?php echo do_shortcode( '[modula id="12"]' ); ?>`,
		]);
	});

	it('skips malformed PHP rows', () => {
		const rows = buildGalleryEmbedRows(89, [
			PHP_ROWS[0],
			null,
			{ id: 'modula_download', label: 'Download button' },
			PHP_ROWS[1],
		]);

		expect(rows.map((row) => row.id)).toEqual([
			'shortcode',
			'php',
			'modula_link',
		]);
	});

	it('escapes quotes in the PHP call', () => {
		const [, php] = buildGalleryEmbedRows(89, [
			{ id: 'modula', label: 'Embed', code: "[modula id='89']" },
		]);

		expect(php.code).toBe(
			"<?php echo do_shortcode( '[modula id=\\'89\\']' ); ?>"
		);
	});

	it('keeps the extra rows and their codes, with editor copy for Modula Link', () => {
		const rows = buildGalleryEmbedRows(89, PHP_ROWS);

		expect(rows.map((row) => row.id)).toEqual([
			'shortcode',
			'php',
			'modula_link',
			'modula_download',
		]);
		expect(rows[2]).toEqual({
			id: 'modula_link',
			label: 'Modula Link (opens the gallery in a lightbox)',
			code: '[modula-link id="89"]Click here[/modula-link]',
			copyLabel: 'Copy Modula Link',
		});
		expect(rows[3]).toMatchObject({
			label: 'Download button',
			copyLabel: 'Copy Download button',
		});
	});

	it('copies the standalone permalink with Copy URL', () => {
		const rows = buildGalleryEmbedRows(89, [
			PHP_ROWS[0],
			{
				id: 'standalone_permalink',
				label: 'Permalink',
				code: 'https://example.test/gallery/summer/',
			},
		]);

		expect(rows[2]).toEqual({
			id: 'standalone_permalink',
			label: 'Permalink',
			code: 'https://example.test/gallery/summer/',
			copyLabel: 'Copy URL',
		});
	});
});
