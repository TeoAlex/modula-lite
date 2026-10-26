/*
 * Seam: the settings-editor tile chrome on a slider slide. Every slide draws
 * it (select hit, selection outline, trash), whatever its caption: the
 * gallery editor opens the slide in the Image panel and trashes it from the
 * canvas, Pro's Albums editor opens and removes the member (Lite ticket 92).
 * The visitor's slides draw none.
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

const MOUNT_SELECTOR = '.modula-item-preview-admin-mount';

/**
 * @param {Object} slider         `slider.*` settings.
 * @param {string} displayContext The gallery's display context; '' for the visitor.
 * @return {Object} Preloaded state of a one-slide slider.
 */
function sliderState(slider, displayContext) {
	return buildPreloadedState(
		{
			settings: { general: { type: 'slider' }, slider },
			items: [item],
			metadata: { galleryId: 'slide-chrome-test', displayContext },
		},
		null
	);
}

describe('SliderItem settings-editor chrome', () => {
	let mount;
	let root;

	/**
	 * @param {Object} slider                                   `slider.*` settings.
	 * @param {string} [displayContext=SETTINGS_EDITOR_PREVIEW] The gallery's display context; '' for the visitor.
	 */
	async function renderSlide(
		slider,
		displayContext = SETTINGS_EDITOR_PREVIEW
	) {
		const state = sliderState(slider, displayContext);
		await act(async () => {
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
	const captionOutside = {
		imageInfo: true,
		imageInfoPosition: 'bot_outside',
	};

	it.each([
		['without a caption', noCaption],
		['with its caption on the image', captionOnImage],
		['with its caption outside the image', captionOutside],
	])(
		'draws one chrome on a slide %s, inside its image wrapper',
		async (label, slider) => {
			await renderSlide(slider);
			expect(mount.querySelectorAll(MOUNT_SELECTOR)).toHaveLength(1);
			const wrapper = mount.querySelector('.modula-slider-image-wrapper');
			expect(
				wrapper.querySelector(
					'.modula-gallery-preview-item-admin__select-hit'
				)
			).not.toBeNull();
			expect(
				wrapper.querySelector(
					'.modula-gallery-preview-item-admin__trash'
				)
			).not.toBeNull();
		}
	);

	it('draws the chrome above a caption on the image', async () => {
		await renderSlide(captionOnImage);
		// Document order: the later of the two paints on top.
		const layers = mount.querySelectorAll(`figcaption, ${MOUNT_SELECTOR}`);
		expect(layers).toHaveLength(2);
		expect(layers[0].tagName).toBe('FIGCAPTION');
		expect(layers[1].matches(MOUNT_SELECTOR)).toBe(true);
	});

	it('keeps an outside caption out of the chrome, on the slide media', async () => {
		await renderSlide(captionOutside);
		expect(
			mount.querySelector(
				`.modula-slider-slide-media > ${MOUNT_SELECTOR}`
			)
		).not.toBeNull();
		expect(mount.querySelector(`${MOUNT_SELECTOR} figcaption`)).toBeNull();
	});

	it('draws no chrome on the visitor slide', async () => {
		await renderSlide(noCaption, '');
		expect(mount.querySelector(MOUNT_SELECTOR)).toBeNull();
	});
});
