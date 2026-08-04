/**
 * State, effects, and admin callbacks for the takeover live preview mounted body.
 */
import { useCallback, useRef } from '@wordpress/element';
import { useInvalidateGalleryBootstrap } from './useInvalidateGalleryBootstrap';
import { useTakeoverPreviewStore } from './takeover-live-preview/useTakeoverPreviewStore';
import { usePreviewPersistCoordinator } from './takeover-live-preview/usePreviewPersistCoordinator';
import { usePreviewUploadDropZones } from './takeover-live-preview/usePreviewUploadDropZones';
import { usePreviewItemModals } from './takeover-live-preview/usePreviewItemModals';
import { usePreviewItemAdminActions } from './takeover-live-preview/usePreviewItemAdminActions';
import { useCustomGridPaginationLayoutEffect } from './takeover-live-preview/useCustomGridPaginationLayoutEffect';
import { useFitGridClearImageFocus } from './useFitGridClearImageFocus';
import { runCustomGridPreviewItemMutation } from '../utils/customGridPreviewItemMutation';

/**
 * @param {{ galleryId: number, bootstrap: object, groupedSettings: object, previewViewport: 'desktop'|'tablet'|'mobile', galleryTitle?: string }} args
 */
export function useGalleryTakeoverLivePreviewController({
	galleryId,
	bootstrap,
	groupedSettings,
	previewViewport,
	galleryTitle,
}) {
	const galleryType =
		groupedSettings?.general?.type &&
		typeof groupedSettings.general.type === 'string'
			? groupedSettings.general.type
			: '';
	const preservePreviewItemsRef = useRef(() => false);

	const { store, storeRef } = useTakeoverPreviewStore({
		galleryId,
		bootstrap,
		groupedSettings,
		previewViewport,
		galleryTitle,
		shouldPreservePreviewItemsRef: preservePreviewItemsRef,
	});

	const {
		queryClient,
		bootstrapQueryKey,
		runPersistTaskWithDeferredRefresh,
		schedulePersistPreviewItems,
		flushPreviewItemsPersistNow,
		resetPreviewPersistDirty,
		isPreviewItemsPersistPending,
	} = usePreviewPersistCoordinator({
		galleryId,
		storeRef,
		preservePreviewItemsRef,
	});

	useCustomGridPaginationLayoutEffect({
		store,
		galleryType,
		enablePagination: groupedSettings?.pagination?.enablePagination,
		schedulePersistPreviewItems,
	});

	const runPreviewItemMutation = useCallback(
		(task) =>
			runCustomGridPreviewItemMutation({
				isPersistPending: isPreviewItemsPersistPending,
				flushPersist: flushPreviewItemsPersistNow,
				runMutation: runPersistTaskWithDeferredRefresh,
				task,
			}),
		[
			isPreviewItemsPersistPending,
			flushPreviewItemsPersistNow,
			runPersistTaskWithDeferredRefresh,
		]
	);

	const {
		metaModalStoreIndex,
		setMetaModalStoreIndex,
		saveMetaModalReturnFocus,
		closeMetaModal,
		focusModalStoreIndex,
		setFocusModalStoreIndex,
		contentBlockEdit,
		setContentBlockEdit,
		previewGalleryShellStyle,
		focusCropHints,
	} = usePreviewItemModals({ galleryType, groupedSettings });

	useFitGridClearImageFocus({
		galleryId,
		galleryType,
		storeRef,
		runPersistTask: runPersistTaskWithDeferredRefresh,
	});

	const { handleSaveContentBlock, previewAdminValue, deleteImageConfirm } =
		usePreviewItemAdminActions({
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
		});

	const invalidateBootstrap = useInvalidateGalleryBootstrap(galleryId);

	const {
		dropZoneError,
		dismissDropZoneError,
		startZoneDisplay,
		endZoneDisplay,
		dropZoneInteractive,
		handleDropZoneFiles,
	} = usePreviewUploadDropZones({
		galleryId,
		runPreviewItemMutation,
		invalidateBootstrap,
	});

	const previewItemPersistApi = {
		runPersistTaskWithDeferredRefresh,
		flushPreviewItemsPersistNow,
		resetPreviewPersistDirty,
	};

	return {
		store,
		galleryType,
		previewGalleryShellStyle,
		focusCropHints,
		queryClient,
		bootstrapQueryKey,
		previewItemPersistApi,
		metaModalStoreIndex,
		setMetaModalStoreIndex,
		closeMetaModal,
		focusModalStoreIndex,
		setFocusModalStoreIndex,
		contentBlockEdit,
		setContentBlockEdit,
		handleSaveContentBlock,
		previewAdminValue,
		deleteImageConfirm,
		runPreviewItemMutation,
		dropZoneError,
		dismissDropZoneError,
		startZoneDisplay,
		endZoneDisplay,
		dropZoneInteractive,
		handleDropZoneFiles,
	};
}
