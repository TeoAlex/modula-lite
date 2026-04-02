import { useCallback, useRef, useState } from '@wordpress/element';
import { useQueryClient } from '@tanstack/react-query';
import {
	cloneGroupedSettings,
	normalizeGroupedDefaults,
} from '../form/useGallerySettingsForm';
import { useGallerySettingsFormBundle } from '../form/GallerySettingsFormContext';
import { useTakeoverSaveStatus } from '../context/TakeoverSaveStatusContext';
import { buildPatchPayload } from '../logic/buildPatchPayload';
import { collectPatchValidationErrors } from '../logic/collectPatchValidationErrors';
import { getGalleryBootstrapQueryKey } from '../query/useGalleryBootstrapQuery';
import { clearAllGalleryImageFocus } from '../utils/clearAllGalleryImageFocus';
import { itemHasImageFocusData } from '../utils/itemHasImageFocus';
import { getGalleryPreviewReduxStore } from '../utils/previewReduxStoreRef';
import { stripEditorPageBreaks } from 'gallery-shared/utils/editorPreviewPageBreaks';
import { getModulaSettingsEditorConfig } from '../config/modulaSettingsEditorConfig';

/**
 * Modal + PATCH flow when changing `general.type` while slide/image focus data exists.
 *
 * @param {string} groupedPath Field `groupedPath` from schema (e.g. `layout.gutter`).
 * @return {Object} `makeOnChange`, modal open/busy flags, cancel/confirm handlers, and `isGalleryTypeField`.
 */
export function useGalleryTypeChangeConfirm(groupedPath) {
	const {
		form,
		patchMutation,
		baselineRef,
		lastServerSerializedRef,
		setClientError,
	} = useGallerySettingsFormBundle();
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
		setGalleryTypeConfirmOpen(false);
		pendingGalleryTypeRef.current = null;
	}, [galleryTypeConfirmBusy]);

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
			setGalleryTypeConfirmOpen(false);
			pendingGalleryTypeRef.current = null;
			return;
		}
		setGalleryTypeConfirmBusy(true);
		try {
			await runPersistTask(async () => {
				await clearAllGalleryImageFocus({
					galleryId: gid,
					store: previewStore,
				});
				fieldApi.handleChange(nextValue);
				const v = cloneGroupedSettings(form.state.values);
				if (!v.general || typeof v.general !== 'object') {
					v.general = {};
				}
				v.general = { ...v.general, type: nextValue };
				const patch = buildPatchPayload(v, baselineRef.current);
				if (Object.keys(patch).length > 0) {
					const errs = collectPatchValidationErrors(patch, v);
					if (errs.length > 0) {
						setClientError(errs.join('\n'));
						throw new Error(errs[0]);
					}
					setClientError('');
					const serverData = await patchMutation.mutateAsync(patch);
					const normalized = cloneGroupedSettings(serverData);
					normalizeGroupedDefaults(normalized);
					baselineRef.current = normalized;
					lastServerSerializedRef.current =
						JSON.stringify(normalized);
					const snapshot = cloneGroupedSettings(v);
					const current = form.state.values;
					const snapshotMatch =
						JSON.stringify(snapshot) === JSON.stringify(current);
					if (snapshotMatch) {
						form.reset(normalized);
					} else {
						form.reset(cloneGroupedSettings(current));
					}
				}
			});
			await queryClient.refetchQueries({
				queryKey: getGalleryBootstrapQueryKey(gid),
			});
			setGalleryTypeConfirmOpen(false);
			pendingGalleryTypeRef.current = null;
		} catch (e) {
			// eslint-disable-next-line no-console
			console.error(e);
		} finally {
			setGalleryTypeConfirmBusy(false);
		}
	}, [
		runPersistTask,
		queryClient,
		form,
		patchMutation,
		baselineRef,
		lastServerSerializedRef,
		setClientError,
	]);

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
					stripEditorPageBreaks(items).some((row) =>
						itemHasImageFocusData(row)
					);
				if (!hasFocus) {
					fieldApi.handleChange(v);
					return;
				}
				pendingGalleryTypeRef.current = { fieldApi, nextValue: v };
				setGalleryTypeConfirmOpen(true);
			};
		},
		[isGalleryTypeField]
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
