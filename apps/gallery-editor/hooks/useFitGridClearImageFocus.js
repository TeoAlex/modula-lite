/**
 * Fit grid always shows the full image — clear stored focal crop/point when active.
 *
 * @package
 */

import { useEffect, useRef } from '@wordpress/element';
import { stripEditorPageBreaks } from 'gallery-shared/utils/editorPreviewPageBreaks';
import { clearAllGalleryImageFocus } from '../utils/clearAllGalleryImageFocus';
import { itemHasImageFocusData } from '../utils/itemHasImageFocus';

/**
 * @param {{
 *   galleryId: number,
 *   galleryType: string,
 *   storeRef: import('react').MutableRefObject<import('@reduxjs/toolkit').Store|null>,
 *   runPersistTask?: (task: () => Promise<unknown>) => Promise<unknown>,
 * }} args
 */
export function useFitGridClearImageFocus({
	galleryId,
	galleryType,
	storeRef,
	runPersistTask,
}) {
	const clearingRef = useRef(false);
	const wasFitGridRef = useRef(false);

	useEffect(() => {
		const isFitGrid = galleryType === 'fit-grid';
		const wasFitGrid = wasFitGridRef.current;
		wasFitGridRef.current = isFitGrid;

		if (!isFitGrid || !galleryId || !storeRef.current) {
			return;
		}

		if (wasFitGrid) {
			return;
		}

		const items = storeRef.current.getState()?.items?.items;
		const hasFocus =
			Array.isArray(items) &&
			stripEditorPageBreaks(items).some((row) =>
				itemHasImageFocusData(row)
			);

		if (!hasFocus || clearingRef.current) {
			return;
		}

		clearingRef.current = true;
		const clearTask = () =>
			clearAllGalleryImageFocus({
				galleryId,
				store: storeRef.current,
			});

		(async () => {
			try {
				if (typeof runPersistTask === 'function') {
					await runPersistTask(clearTask);
				} else {
					await clearTask();
				}
			} catch (e) {
				// eslint-disable-next-line no-console
				console.error(e);
			} finally {
				clearingRef.current = false;
			}
		})();
	}, [galleryId, galleryType, runPersistTask, storeRef]);
}
