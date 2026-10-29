/*
 * Seam: the hover and text of a Showcase slide. The settings-editor canvas
 * plays the live hover tile (`GalleryPreviewHoverTileContext`) as grid tiles
 * do, so the slide shows the hover and the text the visitor sees; a gallery
 * without a hover effect shows neither, as on grid tiles.
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import { Provider } from 'react-redux';
import { createGalleryStore } from '../../store';
import { buildPreloadedState } from '../../utils/preloadState';
import { SETTINGS_EDITOR_PREVIEW } from '../../utils/displayContext';
import { GalleryPreviewAdminActionsContext } from '../../context/GalleryPreviewAdminActionsContext';
import { GalleryPreviewHoverTileContext } from '../../context/GalleryPreviewHoverTileContext';
import ShowcaseSlide from './ShowcaseSlide';

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

const item = {
	id: 5,
	title: 'Sea',
	description: 'Morning tide',
	src: 'https://example.test/sea-300x200.jpg',
	url: 'https://example.test/sea.jpg',
	imgAttributes: { width: 300, height: 200 },
};

const LIVE_HOVER_TILE = {
	className: 'modula-hover-v2 modula-hover-card--zoom',
	style: { '--modula-hover-dim-color': 'rgba(0, 0, 0, 0.5)' },
};

/**
 * @param {string} displayContext The gallery's display context; '' for the visitor.
 * @return {Object} Preloaded state of a one-slide Showcase.
 */
function showcaseState(displayContext) {
	return buildPreloadedState(
		{
			settings: { general: { type: 'showcase' } },
			items: [item],
			metadata: { galleryId: 'showcase-hover-test', displayContext },
		},
		null
	);
}

describe('ShowcaseSlide hover and text', () => {
	let mount;
	let root;

	/**
	 * @param {string}      displayContext The gallery's display context.
	 * @param {Object|null} hoverTile      The live hover tile the editor provides.
	 * @return {HTMLElement|null} The slide root.
	 */
	function renderSlide(displayContext, hoverTile) {
		const state = showcaseState(displayContext);
		act(() => {
			root.render(
				createElement(
					Provider,
					{ store: createGalleryStore(state) },
					createElement(
						GalleryPreviewAdminActionsContext.Provider,
						{
							value: {
								selectItem: jest.fn(),
								removeItem: jest.fn(),
							},
						},
						createElement(
							GalleryPreviewHoverTileContext.Provider,
							{ value: hoverTile },
							createElement(ShowcaseSlide, {
								itemKey: '5',
								itemData: item,
								config: state.gallery.config,
								width: 300,
								height: 200,
								isActive: true,
								lazy: false,
							})
						)
					)
				)
			);
		});
		return mount.querySelector('.modula-showcase__slide');
	}

	beforeEach(() => {
		mount = document.createElement('div');
		document.body.appendChild(mount);
		root = createRoot(mount);
	});

	afterEach(() => {
		act(() => root.unmount());
		mount.remove();
	});

	it('plays the live hover on the canvas, with the text it shows', () => {
		const slide = renderSlide(SETTINGS_EDITOR_PREVIEW, LIVE_HOVER_TILE);

		expect(slide.classList.contains('modula-hover-v2')).toBe(true);
		expect(slide.classList.contains('modula-hover-card--zoom')).toBe(true);
		expect(slide.style.getPropertyValue('--modula-hover-dim-color')).toBe(
			'rgba(0, 0, 0, 0.5)'
		);
		expect(slide.querySelector('.modula-item-overlay')).not.toBeNull();
		expect(slide.querySelector('.figc')?.textContent).toContain('Sea');
		expect(slide.querySelector('.figc')?.textContent).toContain(
			'Morning tide'
		);
	});

	it('shows no hover text on the canvas when the gallery has no hover effect', () => {
		const slide = renderSlide(SETTINGS_EDITOR_PREVIEW, null);

		expect(slide.querySelector('.figc')).toBeNull();
	});

	it('shows the text on the visitor slide', () => {
		const slide = renderSlide('', null);

		expect(slide.querySelector('.figc')?.textContent).toContain('Sea');
	});
});
