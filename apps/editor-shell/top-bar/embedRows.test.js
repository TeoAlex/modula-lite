/**
 * Seam: the Embed popover rows both editors build (Shortcode, PHP, then the
 * extra rows PHP sends).
 *
 * @jest-environment node
 */

import { buildEmbedRows, isPhpEmbedRow } from './embedRows';

const PERMALINK_ROW = {
	id: 'standalone_permalink',
	label: 'Permalink',
	code: 'https://example.test/albums/summer/',
};

describe('buildEmbedRows', () => {
	it('returns no rows without a shortcode', () => {
		expect(
			buildEmbedRows({
				shortcode: '',
				copyShortcodeLabel: 'Copy album shortcode',
			})
		).toEqual([]);
	});

	it('copies the shortcode, then the PHP call around it', () => {
		expect(
			buildEmbedRows({
				shortcode: '[modula-album id="7"]',
				copyShortcodeLabel: 'Copy album shortcode',
			})
		).toEqual([
			{
				id: 'shortcode',
				label: 'Shortcode',
				code: '[modula-album id="7"]',
				copyLabel: 'Copy album shortcode',
			},
			{
				id: 'php',
				label: 'PHP (theme templates)',
				code: `<?php echo do_shortcode( '[modula-album id="7"]' ); ?>`,
				copyLabel: 'Copy PHP code',
			},
		]);
	});

	it('escapes quotes in the PHP call', () => {
		const [, php] = buildEmbedRows({
			shortcode: "[modula id='89']",
			copyShortcodeLabel: 'Copy gallery shortcode',
		});

		expect(php.code).toBe(
			"<?php echo do_shortcode( '[modula id=\\'89\\']' ); ?>"
		);
	});

	it('adds the standalone permalink after PHP, with Copy URL', () => {
		const rows = buildEmbedRows({
			shortcode: '[modula-album id="7"]',
			copyShortcodeLabel: 'Copy album shortcode',
			extraRows: [PERMALINK_ROW],
		});

		expect(rows.map((row) => row.id)).toEqual([
			'shortcode',
			'php',
			'standalone_permalink',
		]);
		expect(rows[2]).toEqual({
			id: 'standalone_permalink',
			label: 'Permalink',
			code: 'https://example.test/albums/summer/',
			copyLabel: 'Copy URL',
		});
	});

	it("takes the editor's copy for its own extra rows, else Copy <label>", () => {
		const rows = buildEmbedRows({
			shortcode: '[modula id="89"]',
			copyShortcodeLabel: 'Copy gallery shortcode',
			extraRows: [
				{ id: 'modula_link', label: 'Link', code: '[modula-link]' },
				{ id: 'modula_download', label: 'Download', code: '[dl]' },
			],
			extraRowCopy: {
				modula_link: { label: 'Modula Link', copyLabel: 'Copy link' },
			},
		});

		expect(rows.slice(2)).toEqual([
			{
				id: 'modula_link',
				label: 'Modula Link',
				code: '[modula-link]',
				copyLabel: 'Copy link',
			},
			{
				id: 'modula_download',
				label: 'Download',
				code: '[dl]',
				copyLabel: 'Copy Download',
			},
		]);
	});

	it('skips malformed extra rows', () => {
		const rows = buildEmbedRows({
			shortcode: '[modula-album id="7"]',
			copyShortcodeLabel: 'Copy album shortcode',
			extraRows: [null, { id: 'standalone_permalink' }, PERMALINK_ROW],
		});

		expect(rows.map((row) => row.id)).toEqual([
			'shortcode',
			'php',
			'standalone_permalink',
		]);
	});

	it('ignores extra rows that are not a list', () => {
		const rows = buildEmbedRows({
			shortcode: '[modula-album id="7"]',
			copyShortcodeLabel: 'Copy album shortcode',
			extraRows: { standalone_permalink: PERMALINK_ROW },
		});

		expect(rows.map((row) => row.id)).toEqual(['shortcode', 'php']);
	});
});

describe('isPhpEmbedRow', () => {
	it('needs a non-empty id and code', () => {
		expect(isPhpEmbedRow(PERMALINK_ROW)).toBe(true);
		expect(isPhpEmbedRow({ id: '', code: 'x' })).toBe(false);
		expect(isPhpEmbedRow({ id: 'x', code: '' })).toBe(false);
		expect(isPhpEmbedRow(undefined)).toBe(false);
	});
});
