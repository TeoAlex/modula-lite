import {
	asGalleryItemList,
	markCustomGridRepackAfterGalleryTypeChange,
} from 'gallery-shared/preview';
import { useCallback, useRef, useState } from '@wordpress/element';
import { useQueryClient } from '@tanstack/react-query';
import { useTakeoverSaveStatus } from 'editor-shell';
import { useGallerySettingsFormBundle } from '../form/GallerySettingsFormContext';
import { getGalleryBootstrapQueryKey } from '../query/useGalleryBootstrapQuery';
import { clearAllGalleryImageFocus } from '../utils/clearAllGalleryImageFocus';
import { itemHasImageFocusData } from '../utils/itemHasImageFocus';
import { getGalleryPreviewReduxStore } from '../utils/previewReduxStoreRef';
import { getModulaSettingsEditorConfig } from '../config/modulaSettingsEditorConfig';
import { applyGalleryTypeSideEffects } from '../logic/applyGalleryTypeSideEffects';
import { dropGalleryEditorLayoutStepsIfNeeded } from '../utils/galleryEditorLayoutHistoryHygiene';
import { GALLERY_SAVE_OWNERS } from '../constants/gallerySaveOwners';

/**
 * Confirmation flow when changing `general.type` while slide/image focus data
 * exists: confirming clears the focus, then changes the type in the form.
 *
 * @param {string} groupedPath Field `groupedPath` from schema (e.g. `layout.gutter`).
 * @return {Object} `makeOnChange`, modal open/busy flags, cancel/confirm handlers, and `isGalleryTypeField`.
 */
export function useGalleryTypeChangeConfirm(groupedPath) {
	const { form, undoRedo } = useGallerySettingsFormBundle();
	const { runPersistTask } = useTakeoverSaveStatus();
	const queryClient = useQueryClient();

	const isGalleryTypeField = groupedPath === 'general.type';

	const pendingGalleryTypeRef = useRef(null);
	const [galleryTypeConfirmOpen, setGalleryTypeConfirmOpen] = useState(false);
	const [galleryTypeConfirmBusy, setGalleryTypeConfirmBusy] = useState(false);

	const handleGalleryTypeConfirmCancel = useCallback(() => {
		if (galleryTypeConfirmBusy) {
			return;
		}
		const pending = pendingGalleryTypeRef.current;
		if (pending?.fieldApi && pending.prevValue !== undefined) {
			form.setFieldValue('general.type', pending.prevValue);
		}
		setGalleryTypeConfirmOpen(false);
		pendingGalleryTypeRef.current = null;
	}, [galleryTypeConfirmBusy, form]);

	const handleGalleryTypeConfirm = useCallback(async () => {
		const pending = pendingGalleryTypeRef.current;
		if (!pending) {
			return;
		}
		const { fieldApi, nextValue } = pending;
		const gid = getModulaSettingsEditorConfig().galleryId;
		const previewStore = getGalleryPreviewReduxStore();
		if (!gid || !previewStore) {
			fieldApi.handleChange(nextValue);
			dropGalleryEditorLayoutStepsIfNeeded(undoRedo.dropLayoutSteps, {
				prevType: pending.prevValue,
				nextType: nextValue,
			});
			setGalleryTypeConfirmOpen(false);
			pendingGalleryTypeRef.current = null;
			return;
		}
		setGalleryTypeConfirmBusy(true);
		try {
			// Clearing the focus still writes the items at once; the type
			// change itself is an unsaved setting until the editor save.
			await runPersistTask(async () => {
				await clearAllGalleryImageFocus({
					galleryId: gid,
					store: previewStore,
				});
				fieldApi.handleChange(nextValue);
				applyGalleryTypeSideEffects(form, pending.prevValue, nextValue);
				markCustomGridRepackAfterGalleryTypeChange(
					pending.prevValue,
					nextValue,
					previewStore.getState()?.items?.items
				);
			}, GALLERY_SAVE_OWNERS.clearFocus);
			await queryClient.refetchQueries({
				queryKey: getGalleryBootstrapQueryKey(gid),
			});
			dropGalleryEditorLayoutStepsIfNeeded(undoRedo.dropLayoutSteps, {
				prevType: pending.prevValue,
				nextType: nextValue,
			});
			setGalleryTypeConfirmOpen(false);
			pendingGalleryTypeRef.current = null;
		} catch (e) {
			const pendingErr = pendingGalleryTypeRef.current;
			if (pendingErr?.fieldApi && pendingErr.prevValue !== undefined) {
				form.setFieldValue('general.type', pendingErr.prevValue);
			}
			// eslint-disable-next-line no-console
			console.error(e);
		} finally {
			setGalleryTypeConfirmBusy(false);
		}
	}, [runPersistTask, queryClient, form, undoRedo]);

	const makeOnChange = useCallback(
		(fieldApi) => {
			return (v) => {
				if (!isGalleryTypeField) {
					fieldApi.handleChange(v);
					return;
				}
				const prev = fieldApi.state.value;
				if (String(v ?? '') === String(prev ?? '')) {
					return;
				}
				const previewStore = getGalleryPreviewReduxStore();
				const items = previewStore?.getState()?.items?.items;
				const hasFocus =
					Array.isArray(items) &&
					asGalleryItemList(items).some((row) =>
						itemHasImageFocusData(row)
					);
				if (!hasFocus) {
					form.setFieldValue('general.type', v);
					applyGalleryTypeSideEffects(form, prev, v);
					markCustomGridRepackAfterGalleryTypeChange(prev, v, items);
					dropGalleryEditorLayoutStepsIfNeeded(
						undoRedo.dropLayoutSteps,
						{
							prevType: prev,
							nextType: v,
						}
					);
					return;
				}
				pendingGalleryTypeRef.current = {
					fieldApi,
					nextValue: v,
					prevValue: prev,
				};
				form.setFieldValue('general.type', v);
				setGalleryTypeConfirmOpen(true);
			};
		},
		[isGalleryTypeField, form, undoRedo]
	);

	return {
		makeOnChange,
		galleryTypeConfirmOpen,
		galleryTypeConfirmBusy,
		handleGalleryTypeConfirmCancel,
		handleGalleryTypeConfirm,
		isGalleryTypeField,
	};
}
