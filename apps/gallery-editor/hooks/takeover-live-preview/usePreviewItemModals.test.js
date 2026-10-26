/*
 * Seam: the canvas shell takes the gallery width on every gallery type,
 * Custom grid included (ticket 100), the way the visitor's root does.
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import { usePreviewItemModals } from './usePreviewItemModals';

// The public preview entry also exports React components; these are its width helpers.
jest.mock('gallery-shared/preview', () => ({
	...jest.requireActual('gallery-shared/utils/getLayoutPolicy'),
	...jest.requireActual('gallery-shared/utils/resolveGalleryWidthCss'),
}));
// The width helper's module also hydrates the settings form, which loads the editor shell.
jest.mock('../../form/useGallerySettingsForm', () => ({}));
window.IS_REACT_ACT_ENVIRONMENT = true;

/**
 * @param {Parameters<typeof usePreviewItemModals>[0]} args
 * @return {ReturnType<typeof usePreviewItemModals>} The hook's first render.
 */
function renderModals(args) {
	let out = null;
	function Probe() {
		out = usePreviewItemModals(args);
		return null;
	}
	const root = createRoot(document.createElement('div'));
	act(() => {
		root.render(createElement(Probe));
	});
	act(() => {
		root.unmount();
	});
	return out;
}

describe('canvas gallery width', () => {
	it.each(['grid', 'custom-grid', 'slider'])(
		'gives the %s shell its gallery width',
		(galleryType) => {
			const { previewGalleryShellStyle } = renderModals({
				galleryType,
				groupedSettings: {
					general: { type: galleryType, width: '60%' },
				},
				artboardInnerWidth: 1000,
			});

			expect(previewGalleryShellStyle).toEqual({
				width: '60%',
				boxSizing: 'border-box',
				maxWidth: '100%',
			});
		}
	);

	it('lets a Custom grid wider than the artboard overflow, with the notice', () => {
		const { previewGalleryShellStyle, galleryWidthOverflow } = renderModals(
			{
				galleryType: 'custom-grid',
				groupedSettings: {
					general: { type: 'custom-grid', width: '1400px' },
				},
				artboardInnerWidth: 1000,
			}
		);

		expect(galleryWidthOverflow).toEqual({
			galleryPx: 1400,
			artboardPx: 1000,
		});
		expect(previewGalleryShellStyle).toEqual({
			width: '1400px',
			boxSizing: 'border-box',
			maxWidth: 'none',
		});
	});
});
