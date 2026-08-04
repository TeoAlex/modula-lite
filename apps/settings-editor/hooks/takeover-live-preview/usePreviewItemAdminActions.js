import { useCallback, useMemo, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import {
	modulaImagesRowIndexForPreviewWrite,
	normalizeGalleryItemLookupString,
	storeIndexToCoreIndex,
	stripEditorPageBreaks,
} from 'gallery-shared/utils/editorPreviewPageBreaks';
import { isImageFocusSupportedForGalleryType } from 'gallery-shared/utils/imageFocusLayoutSupport';
import {
	galleryRemoveImageByIndex,
	galleryReplaceImageByIndex,
	saveMergedGalleryItems,
} from '../../api/galleryUploadApi';
import { captionToPlainString } from '../../utils/captionToPlainString';
import { isGridItemLocked } from 'gallery-shared/utils/customGridLayout';
import { movePreviewItemToAdjacentPage } from 'gallery-shared/utils/customGridEditorPagedLayout';
import {
	applyCoreItemsToPreviewStore,
	mergeModulaRowIntoPreviewItem,
	removePreviewItemAtStoreIndex,
	syncPreviewCoreToStoreAndBootstrap,
} from '../../utils/previewItemsCommit';
import {
	isContentBlockGalleryItemRow,
	isEmbeddedGalleryItemRow,
	previewCoreItemsToSaveMergedPayload,
	mergeContentBlockSaveFieldsIntoRow,
	reanchorEmbeddedRowsInMergedList,
} from '../../utils/embeddedGalleryItems';
import { isGalleryPreviewVideoItem } from 'gallery-shared/video/videoGalleryModel';

/**
 * Preview item admin actions (remove, replace, content blocks) and context value.
 *
 * @param {{
 *   galleryId: number,
 *   galleryType: string,
 *   queryClient: import('@tanstack/react-query').QueryClient,
 *   storeRef: import('react').MutableRefObject<import('@reduxjs/toolkit').Store|null>,
 *   runPreviewItemMutation: (task: () => Promise<unknown>) => Promise<unknown>,
 *   contentBlockEdit: { storeIndex: number, row: Record<string, unknown> } | null,
 *   setContentBlockEdit: (value: { storeIndex: number, row: Record<string, unknown> } | null) => void,
 *   saveMetaModalReturnFocus: () => void,
 *   setMetaModalStoreIndex: (idx: number | null) => void,
 *   setFocusModalStoreIndex: (idx: number | null) => void,
 *   schedulePersistPreviewItems: () => void,
 * }} args
 */
export function usePreviewItemAdminActions({
	galleryId,
	galleryType,
	queryClient,
	storeRef,
	runPreviewItemMutation,
	contentBlockEdit,
	setContentBlockEdit,
	saveMetaModalReturnFocus,
	setMetaModalStoreIndex,
	setFocusModalStoreIndex,
	schedulePersistPreviewItems,
}) {
	const [deleteConfirmStoreIndex, setDeleteConfirmStoreIndex] = useState(
		/** @type {number | null} */ (null)
	);
	const [deleteConfirmBusy, setDeleteConfirmBusy] = useState(false);

	const performRemoveItem = useCallback(
		async (storeIndex) => {
			const st = storeRef.current;
			if (!st || !galleryId) {
				return;
			}
			const itemsSnap = st.getState().items.items;
			const row = itemsSnap[storeIndex];
			if (row && isEmbeddedGalleryItemRow(row)) {
				const coreIndex = storeIndexToCoreIndex(itemsSnap, storeIndex);
				if (coreIndex < 0) {
					return;
				}
				const core = stripEditorPageBreaks(itemsSnap);
				core.splice(coreIndex, 1);
				try {
					await runPreviewItemMutation(async () => {
						await saveMergedGalleryItems(
							galleryId,
							previewCoreItemsToSaveMergedPayload(core)
						);
					});
					applyCoreItemsToPreviewStore(st, core);
				} catch (e) {
					// eslint-disable-next-line no-console
					console.error(e);
				}
				return;
			}
			const restRowIndex = modulaImagesRowIndexForPreviewWrite(
				itemsSnap,
				storeIndex
			);
			if (restRowIndex < 0) {
				return;
			}
			try {
				await runPreviewItemMutation(async () => {
					await galleryRemoveImageByIndex(galleryId, restRowIndex);
					// Update Redux before deferred bootstrap patch (runPersistTaskWithDeferredRefresh).
					removePreviewItemAtStoreIndex(st, storeIndex);
				});
			} catch (e) {
				// eslint-disable-next-line no-console
				console.error(e);
			}
		},
		[galleryId, runPreviewItemMutation, storeRef]
	);

	const requestRemoveItem = useCallback((storeIndex) => {
		setDeleteConfirmStoreIndex(storeIndex);
	}, []);

	const cancelDeleteConfirm = useCallback(() => {
		if (!deleteConfirmBusy) {
			setDeleteConfirmStoreIndex(null);
		}
	}, [deleteConfirmBusy]);

	const confirmDeleteConfirm = useCallback(async () => {
		if (deleteConfirmStoreIndex === null || deleteConfirmBusy) {
			return;
		}
		const storeIndex = deleteConfirmStoreIndex;
		setDeleteConfirmBusy(true);
		try {
			await performRemoveItem(storeIndex);
			setDeleteConfirmStoreIndex(null);
		} finally {
			setDeleteConfirmBusy(false);
		}
	}, [deleteConfirmBusy, deleteConfirmStoreIndex, performRemoveItem]);

	const openReplaceMedia = useCallback(
		(storeIndex) => {
			const st = storeRef.current;
			if (!st || !galleryId || typeof window === 'undefined') {
				return;
			}
			const wp = window.wp;
			if (!wp?.media) {
				return;
			}
			const frame = wp.media({
				library: { type: 'image' },
				multiple: false,
				title: __('Replace image', 'modula-best-grid-gallery'),
			});
			frame.on('select', async () => {
				const sel = frame.state().get('selection').first()?.toJSON();
				const newId = sel?.id ? Number(sel.id) : 0;
				if (!newId) {
					return;
				}
				try {
					await runPreviewItemMutation(async () => {
						const itemsSnap = st.getState().items.items;
						const restRowIndex =
							modulaImagesRowIndexForPreviewWrite(
								itemsSnap,
								storeIndex
							);
						const displayCoreIndex = storeIndexToCoreIndex(
							itemsSnap,
							storeIndex
						);
						if (restRowIndex < 0 || displayCoreIndex < 0) {
							return;
						}
						const res = await galleryReplaceImageByIndex(
							galleryId,
							restRowIndex,
							newId
						);
						const row = res?.image;
						const prev = itemsSnap[storeIndex];
						const merged = row
							? mergeModulaRowIntoPreviewItem(prev, row)
							: mergeModulaRowIntoPreviewItem(prev, {
									id: newId,
									url: sel.url,
									title: captionToPlainString(sel.title),
									alt: sel.alt || '',
									description:
										captionToPlainString(sel.caption) || '',
								});
						const core = stripEditorPageBreaks(itemsSnap);
						if (displayCoreIndex < core.length) {
							core[displayCoreIndex] = merged;
							syncPreviewCoreToStoreAndBootstrap(
								st,
								queryClient,
								galleryId,
								core
							);
						}
					});
				} catch (e) {
					// eslint-disable-next-line no-console
					console.error(e);
				}
			});
			frame.open();
		},
		[galleryId, queryClient, runPreviewItemMutation, storeRef]
	);

	const toggleGridItemLock = useCallback(
		(storeIndex) => {
			const st = storeRef.current;
			if (!st) {
				return;
			}
			const itemsSnap = st.getState().items.items;
			const coreIndex = storeIndexToCoreIndex(itemsSnap, storeIndex);
			if (coreIndex < 0) {
				return;
			}
			const core = stripEditorPageBreaks(itemsSnap);
			const prev = core[coreIndex];
			if (!prev || prev.editorPageBreak) {
				return;
			}
			const nextLocked = !isGridItemLocked(prev);
			core[coreIndex] = {
				...prev,
				gridLocked: nextLocked ? 1 : 0,
			};
			applyCoreItemsToPreviewStore(st, core);
			schedulePersistPreviewItems();
		},
		[schedulePersistPreviewItems, storeRef]
	);

	const openEditContentBlock = useCallback(
		(storeIndex) => {
			const st = storeRef.current;
			const row = st?.getState().items.items[storeIndex];
			if (!row || !isContentBlockGalleryItemRow(row)) {
				return;
			}
			saveMetaModalReturnFocus();
			setMetaModalStoreIndex(storeIndex);
		},
		[saveMetaModalReturnFocus, setMetaModalStoreIndex, storeRef]
	);

	const handleSaveContentBlock = useCallback(
		async (fields) => {
			if (!contentBlockEdit || !galleryId) {
				return;
			}
			const st = storeRef.current;
			if (!st) {
				return;
			}
			const eidNorm = normalizeGalleryItemLookupString(
				contentBlockEdit.row.embeddedId || contentBlockEdit.row.id
			);
			if (!eidNorm) {
				return;
			}
			const core = stripEditorPageBreaks(st.getState().items.items);
			const next = core.map((r) =>
				normalizeGalleryItemLookupString(r.embeddedId || r.id) ===
				eidNorm
					? mergeContentBlockSaveFieldsIntoRow(r, fields)
					: { ...r }
			);
			const reanchored = reanchorEmbeddedRowsInMergedList(next);
			await runPreviewItemMutation(async () => {
				await saveMergedGalleryItems(
					galleryId,
					previewCoreItemsToSaveMergedPayload(reanchored)
				);
			});
			applyCoreItemsToPreviewStore(st, reanchored);
			setContentBlockEdit(null);
		},
		[
			contentBlockEdit,
			galleryId,
			runPreviewItemMutation,
			setContentBlockEdit,
			storeRef,
		]
	);

	const moveItemToPreviousPage = useCallback(
		(storeIndex) => {
			const st = storeRef.current;
			if (!st) {
				return;
			}
			const moved = movePreviewItemToAdjacentPage(
				st,
				storeIndex,
				'previous'
			);
			if (moved) {
				schedulePersistPreviewItems();
			}
		},
		[schedulePersistPreviewItems, storeRef]
	);

	const moveItemToNextPage = useCallback(
		(storeIndex) => {
			const st = storeRef.current;
			if (!st) {
				return;
			}
			const moved = movePreviewItemToAdjacentPage(st, storeIndex, 'next');
			if (moved) {
				schedulePersistPreviewItems();
			}
		},
		[schedulePersistPreviewItems, storeRef]
	);

	const previewAdminValue = useMemo(
		() => ({
			openEditMetadata: (idx) => {
				saveMetaModalReturnFocus();
				setMetaModalStoreIndex(idx);
			},
			openFocusPoint: (idx) => {
				if (!isImageFocusSupportedForGalleryType(galleryType)) {
					return;
				}
				setFocusModalStoreIndex(idx);
			},
			openReplaceMedia,
			removeItem: requestRemoveItem,
			toggleGridItemLock:
				galleryType === 'custom-grid' ? toggleGridItemLock : undefined,
			openEditContentBlock,
			moveItemToPreviousPage,
			moveItemToNextPage,
			schedulePersistPreviewItems,
		}),
		[
			galleryType,
			openReplaceMedia,
			requestRemoveItem,
			toggleGridItemLock,
			openEditContentBlock,
			moveItemToPreviousPage,
			moveItemToNextPage,
			schedulePersistPreviewItems,
			saveMetaModalReturnFocus,
			setMetaModalStoreIndex,
			setFocusModalStoreIndex,
		]
	);

	return {
		handleSaveContentBlock,
		previewAdminValue,
		deleteImageConfirm: {
			isOpen: deleteConfirmStoreIndex !== null,
			isBusy: deleteConfirmBusy,
			isVideoItem: isGalleryPreviewVideoItem(
				deleteConfirmStoreIndex !== null
					? storeRef.current?.getState().items.items[
							deleteConfirmStoreIndex
						]
					: null,
				galleryType
			),
			onCancel: cancelDeleteConfirm,
			onConfirm: confirmDeleteConfirm,
		},
	};
}
