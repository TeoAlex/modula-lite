import { useCallback, useEffect, useMemo, useState } from '@wordpress/element';
import { isImageFocusSupportedForGalleryType } from 'gallery-shared/utils/imageFocusLayoutSupport';
import { useFocusReturn } from '../useFocusReturn';
import { getFocusModalCropHints } from '../../utils/getFocusModalCropHints';
import { previewGalleryWidthCss } from '../../utils/takeoverLivePreviewBootstrap';

/**
 * Modal indices and derived preview shell styles for the live preview.
 *
 * @param {{ galleryType: string, groupedSettings: object }} args
 */
export function usePreviewItemModals({ galleryType, groupedSettings }) {
	const [metaModalStoreIndex, setMetaModalStoreIndex] = useState(null);
	const { saveReturnFocus, restoreReturnFocus } = useFocusReturn();

	const closeMetaModal = useCallback(() => {
		restoreReturnFocus();
		setMetaModalStoreIndex(null);
	}, [restoreReturnFocus]);

	const [focusModalStoreIndex, setFocusModalStoreIndex] = useState(null);
	const [contentBlockEdit, setContentBlockEdit] = useState(
		/** @type {{ storeIndex: number, row: Record<string, unknown> } | null} */ (
			null
		)
	);

	useEffect(() => {
		if (!isImageFocusSupportedForGalleryType(galleryType)) {
			setFocusModalStoreIndex(null);
		}
	}, [galleryType]);

	const previewGalleryShellStyle = useMemo(() => {
		if (galleryType === 'custom-grid') {
			return undefined;
		}
		return {
			width: previewGalleryWidthCss(
				groupedSettings?.general?.width,
				galleryType
			),
			maxWidth: '100%',
			boxSizing: 'border-box',
		};
	}, [galleryType, groupedSettings?.general?.width]);

	const focusCropHints = useMemo(
		() => getFocusModalCropHints(groupedSettings),
		[groupedSettings]
	);

	return {
		metaModalStoreIndex,
		setMetaModalStoreIndex,
		saveMetaModalReturnFocus: saveReturnFocus,
		closeMetaModal,
		focusModalStoreIndex,
		setFocusModalStoreIndex,
		contentBlockEdit,
		setContentBlockEdit,
		previewGalleryShellStyle,
		focusCropHints,
	};
}
