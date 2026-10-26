/*
 * Seam: the settings-editor tile chrome on a slider slide. A slide whose
 * caption sits on the image, or that has none, draws no chrome in the
 * gallery editor (Lite ticket 92). A host that edits its slides (Pro's Albums
 * editor: a click opens the member's panel, the trash removes it) asks for
 * the chrome on every slide (`slideChrome`); the gallery's slides do not
 * change.
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import { Provider } from 'react-redux';
import { createGalleryStore } from '../store';
import { buildPreloadedState } from '../utils/preloadState';
import { SETTINGS_EDITOR_PREVIEW } from '../utils/displayContext';
import { GalleryPreviewAdminActionsContext } from '../context/GalleryPreviewAdminActionsContext';
import SliderItem from './SliderItem';

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

const item = {
	id: 5,
	title: 'Sea',
	src: 'https://example.test/sea-300x200.jpg',
	url: 'https://example.test/sea.jpg',
	imgAttributes: { width: 300, height: 200 },
};

/**
 * @param {Object} slider `slider.*` settings.
 * @return {Object} Preloaded state of a slider in the settings-editor preview.
 */
function previewState(slider) {
	return buildPreloadedState(
		{
			settings: { general: { type: 'slider' }, slider },
			items: [item],
			metadata: {
				galleryId: 'slide-chrome-test',
				displayContext: SETTINGS_EDITOR_PREVIEW,
			},
		},
		null
	);
}

describe('SliderItem settings-editor chrome', () => {
	let mount;
	let root;

	/**
	 * @param {Object} slider  `slider.*` settings.
	 * @param {Object} actions Host admin actions.
	 */
	async function renderSlide(slider, actions) {
		const state = previewState(slider);
		await act(async () => {
			root.render(
				createElement(
					Provider,
					{ store: createGalleryStore(state) },
					createElement(
						GalleryPreviewAdminActionsContext.Provider,
						{ value: actions },
						createElement(SliderItem, {
							itemData: item,
							config: state.gallery.config,
						})
					)
				)
			);
		});
		// The toolbar is a lazy chunk.
		await act(async () => {
			await new Promise((resolve) => setTimeout(resolve, 0));
		});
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

	const noCaption = { imageInfo: false };
	const captionOnImage = { imageInfo: true, imageInfoPosition: 'bot_inside' };

	it.each([
		['without a caption', noCaption],
		['with its caption on the image', captionOnImage],
	])(
		"draws a host's chrome on a slide %s, inside its image wrapper",
		async (label, slider) => {
			await renderSlide(slider, {
				selectItem: jest.fn(),
				removeItem: jest.fn(),
				slideChrome: true,
			});
			expect(
				mount.querySelector(
					'.modula-slider-image-wrapper .modula-gallery-preview-item-admin__select-hit'
				)
			).not.toBeNull();
		}
	);

	it.each([
		['without a caption', noCaption],
		['with its caption on the image', captionOnImage],
	])('keeps a gallery slide %s without chrome', async (label, slider) => {
		await renderSlide(slider, {
			selectItem: jest.fn(),
			removeItem: jest.fn(),
		});
		expect(
			mount.querySelector('.modula-item-preview-admin-mount')
		).toBeNull();
	});

	it('keeps the chrome of a slide with its caption outside, as before', async () => {
		await renderSlide(
			{ imageInfo: true, imageInfoPosition: 'bot_outside' },
			{ selectItem: jest.fn(), removeItem: jest.fn() }
		);
		expect(
			mount.querySelectorAll('.modula-item-preview-admin-mount')
		).toHaveLength(1);
	});
});
