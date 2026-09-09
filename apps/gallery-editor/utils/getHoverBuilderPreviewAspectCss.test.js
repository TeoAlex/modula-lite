/**
 * Seam: hover-builder preview aspect and captions-below follow layout policy.
 *
 * @package
 */

jest.mock('gallery-shared/preview', () => {
	/**
	 * Test stand-in: known tile-aspect and captions-below literals.
	 *
	 * @param {Record<string, unknown>|null|undefined} grouped
	 */
	function getLayoutPolicy(grouped) {
		const type = grouped?.general?.type || '';
		const square =
			type === 'uniform-grid' &&
			grouped?.layout?.uniformGridTileAspect === 'square';
		let tileAspectCss = '4 / 3';
		if (type === 'story') {
			tileAspectCss = '9 / 16';
		} else if (square) {
			tileAspectCss = '1 / 1';
		}
		return {
			derived: {
				tileAspectCss,
			},
			capabilities: {
				captionsBelow: type !== 'story',
			},
		};
	}
	return { getLayoutPolicy };
});

import { shouldShowHoverBuilderBelowImageNotice } from './editorCaptionsAreBelowImage';
import { getHoverBuilderPreviewAspectCss } from './getHoverBuilderPreviewAspectCss';

describe('getHoverBuilderPreviewAspectCss', () => {
	it('uses layout policy tile aspect for story, uniform-grid, and masonry', () => {
		expect(
			getHoverBuilderPreviewAspectCss({ general: { type: 'story' } })
		).toBe('9 / 16');
		expect(
			getHoverBuilderPreviewAspectCss({
				general: { type: 'uniform-grid' },
				layout: { uniformGridTileAspect: 'square' },
			})
		).toBe('1 / 1');
		expect(
			getHoverBuilderPreviewAspectCss({ general: { type: 'grid' } })
		).toBe('4 / 3');
	});
});

describe('shouldShowHoverBuilderBelowImageNotice', () => {
	it('hides when layout policy does not support captions below the image', () => {
		expect(
			shouldShowHoverBuilderBelowImageNotice(
				{ contentPlacement: 'below-image' },
				'story'
			)
		).toBe(false);
	});

	it('shows when captions sit below the image on a type that supports it', () => {
		expect(
			shouldShowHoverBuilderBelowImageNotice(
				{ contentPlacement: 'below-image' },
				'grid'
			)
		).toBe(true);
	});
});
