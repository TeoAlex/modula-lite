/*
 * Seam: the settings-editor tile chrome on a Story slide. Every image slide
 * on the editor's static Story stack draws it (select hit, selection outline,
 * trash), with or without its caption, inside its image wrapper, as a Slider
 * slide does (Lite tickets 92, 102). A video slide keeps its own chrome; the
 * visitor's slides draw none.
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
import StoryItem from './StoryItem';

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

const imageItem = {
	id: 5,
	title: 'Sea',
	src: 'https://example.test/sea-300x200.jpg',
	url: 'https://example.test/sea.jpg',
	imgAttributes: { width: 300, height: 200 },
};

const MOUNT_SELECTOR = '.modula-item-preview-admin-mount';

/**
 * @param {Object} item           The slide's item.
 * @param {string} displayContext The gallery's display context; '' for the visitor.
 * @return {Object} Preloaded state of a one-slide Story.
 */
function storyState(item, displayContext) {
	return buildPreloadedState(
		{
			settings: { general: { type: 'story' } },
			items: [item],
			metadata: { galleryId: 'story-chrome-test', displayContext },
		},
		null
	);
}

describe('StoryItem settings-editor chrome', () => {
	let mount;
	let root;

	/**
	 * @param {Object} item                                     The slide's item.
	 * @param {string} [displayContext=SETTINGS_EDITOR_PREVIEW] The gallery's display context; '' for the visitor.
	 */
	async function renderSlide(item, displayContext = SETTINGS_EDITOR_PREVIEW) {
		const state = storyState(item, displayContext);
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
						createElement(StoryItem, {
							itemData: item,
							config: state.gallery.config,
							isEditorStack: displayContext !== '',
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
		jest.restoreAllMocks();
	});

	it.each([
		['with its caption', imageItem],
		['without a caption', { ...imageItem, title: '', hideTitle: true }],
	])(
		'draws one chrome on an image slide %s, inside its image wrapper',
		async (label, item) => {
			await renderSlide(item);
			expect(mount.querySelectorAll(MOUNT_SELECTOR)).toHaveLength(1);
			const wrapper = mount.querySelector('.modula-story-image-wrapper');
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

	// The caption follows the chrome in the wrapper; the chrome's z-index
	// (editor-shell `_preview-tile-admin.scss`) keeps it on top, which jsdom
	// cannot compute.
	it('keeps the caption out of the chrome', async () => {
		await renderSlide(imageItem);
		expect(
			mount.querySelector(
				'.modula-story-image-wrapper .modula-story-caption'
			)
		).not.toBeNull();
		expect(
			mount.querySelector(`${MOUNT_SELECTOR} .modula-story-caption`)
		).toBeNull();
	});

	it('keeps one chrome on a video slide, beside its media', async () => {
		// jsdom does not implement media playback; an inactive slide pauses.
		jest.spyOn(
			window.HTMLMediaElement.prototype,
			'pause'
		).mockImplementation(() => {});
		await renderSlide({
			...imageItem,
			videoUrl: 'https://example.test/sea.mp4',
		});
		expect(mount.querySelectorAll(MOUNT_SELECTOR)).toHaveLength(1);
		expect(
			mount.querySelector(`.modula-story-video-wrapper ${MOUNT_SELECTOR}`)
		).toBeNull();
	});

	it('draws no chrome on the visitor slide', async () => {
		await renderSlide(imageItem, '');
		expect(mount.querySelector(MOUNT_SELECTOR)).toBeNull();
	});
});
