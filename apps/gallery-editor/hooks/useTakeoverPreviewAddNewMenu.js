import { useMemo } from '@wordpress/element';
import {
	buildNewContentBlockRow,
	previewCoreItemsToSaveMergedPayload,
	reanchorEmbeddedRowsInMergedList,
} from '../utils/embeddedGalleryItems';
import { applyCoreItemsToPreviewStore } from '../utils/previewItemsCommit';
import { getGalleryPreviewReduxStore } from '../utils/previewReduxStoreRef';
import { stripEditorPageBreaks } from 'gallery-shared/utils/editorPreviewPageBreaks';
import { saveMergedGalleryItems } from '../api/galleryUploadApi';
import {
	getAddNewMenuDefinition,
	getTakeoverAddNewMenuDefinition,
	getTakeoverVideoGalleryAddNewMenuDefinition,
	triggerAddNewRow,
} from '../utils/takeoverAddNewMenuModel';
import { getTakeoverPreviewLibraryAttachmentIds } from '../utils/getTakeoverPreviewLibraryAttachmentIds';
import { openTakeoverMediaLibrary } from '../utils/openTakeoverMediaLibrary';
import { openTakeoverVideoMediaLibrary } from '../utils/openTakeoverVideoMediaLibrary';

const PREVIEW_IMPORT_REACT_FLOWS = new Set([
	'folder',
	'zip',
	'content-galleries',
	'instagram',
	'video',
	'video-playlist',
]);

/**
 * Add New split-menu model + action handlers (takeover/classic paths).
 *
 * @param {{
 *   editor: Record<string, unknown>,
 *   galleryId: number,
 *   uploadPosition: 'start' | 'end',
 *   onOpenPreviewImport?: (reactFlow: 'folder' | 'zip' | 'content-galleries' | 'instagram' | 'video' | 'video-playlist') => void,
 *   onTakeoverOpenUpload?: () => void,
 *   onLibraryAdded?: () => void,
 *   onLibraryError?: (msg: string) => void,
 *   runPersistTask?: (fn: () => void | Promise<void>) => Promise<void>,
 *   closeMenu: () => void,
 *   galleryType?: string,
 * }} args
 */
export function useTakeoverPreviewAddNewMenu({
	editor,
	galleryId,
	uploadPosition,
	onOpenPreviewImport,
	onTakeoverOpenUpload,
	onLibraryAdded,
	onLibraryError,
	runPersistTask,
	closeMenu,
	galleryType = '',
}) {
	const isVideoGallery = galleryType === 'video';

	const rows = useMemo(() => {
		if (!editor.takeover) {
			return getAddNewMenuDefinition().filter(
				(row) => row.reactFlow !== 'content-block' || editor.takeover
			);
		}
		return isVideoGallery
			? getTakeoverVideoGalleryAddNewMenuDefinition()
			: getTakeoverAddNewMenuDefinition();
	}, [editor, isVideoGallery]);

	const openVideoLibraryPicker = () => {
		if (!galleryId) {
			return;
		}
		openTakeoverVideoMediaLibrary({
			galleryId,
			uploadPosition,
			runPersistTask,
			onSuccess: () => onLibraryAdded?.(),
			onError: (msg) => onLibraryError?.(msg),
		});
	};

	const handleRowAction = (row) => {
		if (editor.takeover && isVideoGallery && row.id === 'library') {
			closeMenu();
			openVideoLibraryPicker();
			return;
		}
		if (
			editor.takeover &&
			row.reactFlow &&
			PREVIEW_IMPORT_REACT_FLOWS.has(row.reactFlow)
		) {
			onOpenPreviewImport?.(
				/** @type {'folder' | 'zip' | 'content-galleries' | 'instagram' | 'video' | 'video-playlist'} */ (
					row.reactFlow
				)
			);
			closeMenu();
			return;
		}
		if (
			editor.takeover &&
			row.id === 'upload' &&
			galleryId &&
			typeof onTakeoverOpenUpload === 'function'
		) {
			closeMenu();
			onTakeoverOpenUpload();
			return;
		}
		if (editor.takeover && row.id === 'library' && galleryId) {
			closeMenu();
			openTakeoverMediaLibrary({
				galleryId,
				uploadPosition,
				runPersistTask,
				existingAttachmentIds: getTakeoverPreviewLibraryAttachmentIds(),
				onSuccess: () => onLibraryAdded?.(),
				onError: (msg) => onLibraryError?.(msg),
			});
			return;
		}
		if (editor.takeover && row.reactFlow === 'content-block' && galleryId) {
			closeMenu();
			const st = getGalleryPreviewReduxStore();
			if (!st) {
				return;
			}
			const core = stripEditorPageBreaks(st.getState().items.items);
			const insertStart = uploadPosition === 'start';
			const newRow = buildNewContentBlockRow(core, {
				position: insertStart ? 'start' : 'end',
			});
			const next = insertStart ? [newRow, ...core] : [...core, newRow];
			const reanchored = reanchorEmbeddedRowsInMergedList(next);
			void runPersistTask(async () => {
				return saveMergedGalleryItems(
					galleryId,
					previewCoreItemsToSaveMergedPayload(reanchored)
				);
			})
				.then(() => {
					applyCoreItemsToPreviewStore(st, reanchored);
					onLibraryAdded?.();
				})
				.catch((err) => {
					const msg =
						err?.message || err?.data?.message || String(err);
					onLibraryError?.(msg);
				});
			return;
		}
		if (!editor.takeover) {
			triggerAddNewRow(row);
		}
		closeMenu();
	};

	return {
		rows,
		handleRowAction,
	};
}
