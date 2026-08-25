/**
 * Sync Redux `items` + `originalItems` after core list changes (editor preview + page breaks).
 *
 * @package
 */

import { setItems, setOriginalItems } from '../store/slices/itemsSlice';
import { insertEditorPreviewPageBreaks } from './editorPreviewPageBreaks';
import { DEFAULT_GALLERY_TYPE } from '../constants/galleryLayoutDefaults';
import { editorPreviewPageBreakStep } from './paginationFromSettings';
import { getForcedPreviewViewport } from './resolvePreviewViewport';
import { applyVideoPosterFieldsToPreviewItem } from '../video/videoGalleryModel';

const SKIP_EDITOR_PAGE_BREAK_LAYOUTS = new Set([
	'slider',
	'story',
	'bnb',
	'parallax-masonry',
	'template',
]);

/**
 * @param {import('@reduxjs/toolkit').Store} store
 * @param {Object[]}                         coreItems Rows without editorPageBreak synthetic items.
 */
export function applyCoreItemsToPreviewStore(store, coreItems) {
	const state = store.getState();
	const layoutType = state.gallery.config?.type || DEFAULT_GALLERY_TYPE;
	const metadata = state.gallery.metadata;
	const isEditorPreview =
		metadata?.displayContext === 'settings-editor-preview';
	const settings = state.gallery.settings || {};
	const previewViewport = getForcedPreviewViewport(state.gallery.config);
	const normalizedCore = (Array.isArray(coreItems) ? coreItems : []).map(
		(row) => applyVideoPosterFieldsToPreviewItem(row)
	);
	let display = [...normalizedCore];
	if (isEditorPreview && !SKIP_EDITOR_PAGE_BREAK_LAYOUTS.has(layoutType)) {
		const step = editorPreviewPageBreakStep(
			settings,
			previewViewport ? { previewViewport } : {}
		);
		if (step !== null) {
			display = insertEditorPreviewPageBreaks([...normalizedCore], step);
		}
	}
	store.dispatch(setItems(display));
	store.dispatch(setOriginalItems([...normalizedCore]));
}
