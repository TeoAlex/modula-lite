/**
 * Seam: gallery alignment → root margin CSS; block/shortcode align wins.
 * Margins use !important so they beat block-theme
 * `.is-layout-constrained > * { margin-left/right: auto !important }`.
 *
 * @jest-environment node
 */

import { resolveGalleryAlignmentCss } from './resolveGalleryAlignmentCss';

describe('resolveGalleryAlignmentCss', () => {
	it('defaults missing or invalid alignment to center margins', () => {
		expect(resolveGalleryAlignmentCss(undefined)).toBe(
			'margin-left:auto!important;margin-right:auto!important;'
		);
		expect(resolveGalleryAlignmentCss('')).toBe(
			'margin-left:auto!important;margin-right:auto!important;'
		);
		expect(resolveGalleryAlignmentCss('nope')).toBe(
			'margin-left:auto!important;margin-right:auto!important;'
		);
	});

	it('maps Left / Center / Right to horizontal margins', () => {
		expect(resolveGalleryAlignmentCss('left')).toBe(
			'margin-left:0!important;margin-right:auto!important;'
		);
		expect(resolveGalleryAlignmentCss('center')).toBe(
			'margin-left:auto!important;margin-right:auto!important;'
		);
		expect(resolveGalleryAlignmentCss('right')).toBe(
			'margin-left:auto!important;margin-right:0!important;'
		);
	});

	it('skips gallery margins when block/shortcode align is set', () => {
		expect(
			resolveGalleryAlignmentCss('right', { blockAlign: 'center' })
		).toBe('');
		expect(resolveGalleryAlignmentCss('left', { blockAlign: 'left' })).toBe(
			''
		);
		expect(
			resolveGalleryAlignmentCss('center', { blockAlign: 'wide' })
		).toBe('');
		expect(
			resolveGalleryAlignmentCss('center', { blockAlign: 'full' })
		).toBe('');
	});

	it('treats blank or none blockAlign as unset so gallery alignment applies', () => {
		expect(resolveGalleryAlignmentCss('right', { blockAlign: '' })).toBe(
			'margin-left:auto!important;margin-right:0!important;'
		);
		expect(resolveGalleryAlignmentCss('left', { blockAlign: '   ' })).toBe(
			'margin-left:0!important;margin-right:auto!important;'
		);
		expect(
			resolveGalleryAlignmentCss('center', { blockAlign: 'none' })
		).toBe('margin-left:auto!important;margin-right:auto!important;');
	});
});
