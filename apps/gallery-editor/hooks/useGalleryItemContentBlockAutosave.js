/**
 * Debounced autosave for content-block tiles in the settings-column panel.
 */
import { useCallback, useEffect, useRef } from '@wordpress/element';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
	normalizeGalleryItemLookupString,
	stripEditorPageBreaks,
} from 'gallery-shared/utils/editorPreviewPageBreaks';
import { saveMergedGalleryItems } from '../api/galleryUploadApi';
import { syncPreviewCoreToStoreAndBootstrap } from '../utils/previewItemsCommit';
import {
	mergeContentBlockSaveFieldsIntoRow,
	previewCoreItemsToSaveMergedPayload,
	reanchorEmbeddedRowsInMergedList,
} from '../utils/embeddedGalleryItems';
import { contentBlockStateToSaveFields } from '../utils/contentBlockEditState';
import { isContentBlockEditDirty } from '../utils/galleryItemEditDirtyState';
import { useTakeoverSaveStatus } from '../context/TakeoverSaveStatusContext';
import { getGalleryPreviewReduxStore } from '../utils/previewReduxStoreRef';
import { getGalleryBootstrapQueryKey } from '../query/useGalleryBootstrapQuery';

const AUTOSAVE_MS = 450;

/**
 * @param {{
 *   galleryId: number,
 *   storeIndex: number,
 *   item: Object|null,
 *   getSavePayload: () => Object|null|undefined,
 *   editSessionTick: number,
 *   enabled?: boolean,
 * }} args
 */
export function useGalleryItemContentBlockAutosave({
	galleryId,
	storeIndex: _storeIndex,
	item,
	getSavePayload,
	editSessionTick,
	enabled = true,
}) {
	const queryClient = useQueryClient();
	const { runPersistTask } = useTakeoverSaveStatus();
	const timerRef = useRef(
		/** @type {ReturnType<typeof setTimeout>|null} */ (null)
	);
	const savingRef = useRef(false);
	const getSavePayloadRef = useRef(getSavePayload);
	getSavePayloadRef.current = getSavePayload;

	const saveMutation = useMutation({
		mutationFn: async () => {
			const store = getGalleryPreviewReduxStore();
			if (!galleryId || !item || !store) {
				return null;
			}
			const payload = getSavePayloadRef.current?.();
			if (!payload) {
				return null;
			}
			if (!isContentBlockEditDirty(item, () => payload)) {
				return null;
			}
			const eidNorm = normalizeGalleryItemLookupString(
				item.embeddedId || item.id
			);
			if (!eidNorm) {
				return null;
			}
			const fields = contentBlockStateToSaveFields(payload);
			await runPersistTask(async () => {
				const core = stripEditorPageBreaks(
					store.getState().items.items
				);
				const next = core.map((r) =>
					normalizeGalleryItemLookupString(r.embeddedId || r.id) ===
					eidNorm
						? mergeContentBlockSaveFieldsIntoRow(r, fields)
						: r
				);
				const reanchored = reanchorEmbeddedRowsInMergedList(next);
				await saveMergedGalleryItems(
					galleryId,
					previewCoreItemsToSaveMergedPayload(reanchored)
				);
				syncPreviewCoreToStoreAndBootstrap(
					store,
					queryClient,
					galleryId,
					reanchored
				);
			});
			return fields;
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({
				queryKey: getGalleryBootstrapQueryKey(galleryId),
			});
		},
		onError: (e) => {
			// eslint-disable-next-line no-console
			console.error(e);
		},
	});

	const { mutate, mutateAsync, isPending } = saveMutation;

	const scheduleSave = useCallback(() => {
		if (!enabled) {
			return;
		}
		if (timerRef.current) {
			clearTimeout(timerRef.current);
		}
		timerRef.current = setTimeout(() => {
			timerRef.current = null;
			if (savingRef.current || isPending) {
				return;
			}
			savingRef.current = true;
			mutate(undefined, {
				onSettled: () => {
					savingRef.current = false;
				},
			});
		}, AUTOSAVE_MS);
	}, [enabled, isPending, mutate]);

	useEffect(() => {
		if (!enabled || editSessionTick === 0) {
			return;
		}
		scheduleSave();
	}, [editSessionTick, enabled, scheduleSave]);

	useEffect(() => {
		return () => {
			if (timerRef.current) {
				clearTimeout(timerRef.current);
			}
		};
	}, []);

	const flush = useCallback(async () => {
		if (timerRef.current) {
			clearTimeout(timerRef.current);
			timerRef.current = null;
		}
		if (!enabled || !item) {
			return;
		}
		if (
			!isContentBlockEditDirty(item, () => getSavePayloadRef.current?.())
		) {
			return;
		}
		await mutateAsync();
	}, [enabled, item, mutateAsync]);

	return { flush };
}
