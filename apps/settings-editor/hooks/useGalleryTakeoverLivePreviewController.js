/**
 * State, effects, and admin callbacks for the takeover live preview mounted body.
 */
import {
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { useQueryClient } from '@tanstack/react-query';
import {
	modulaImagesRowIndex,
	normalizeGalleryItemLookupString,
	storeIndexToCoreIndex,
	stripEditorPageBreaks,
} from 'gallery-shared/utils/editorPreviewPageBreaks';
import { useTakeoverSaveStatus } from '../context/TakeoverSaveStatusContext';
import { getGalleryBootstrapQueryKey } from '../query/useGalleryBootstrapQuery';
import {
	galleryRemoveImageByIndex,
	galleryReplaceImageByIndex,
	saveMergedGalleryItems,
	uploadBrowserImageFilesToGallery,
} from '../api/galleryUploadApi';
import {
	applyCoreItemsToPreviewStore,
	mergeModulaRowIntoPreviewItem,
	removePreviewItemAtStoreIndex,
} from '../utils/previewItemsCommit';
import {
	isContentBlockGalleryItemRow,
	isEmbeddedGalleryItemRow,
	previewCoreItemsToSaveMergedPayload,
	reanchorEmbeddedRowsInMergedList,
} from '../utils/embeddedGalleryItems';
import { getFocusModalCropHints } from '../utils/getFocusModalCropHints';
import { setGalleryPreviewReduxStore } from '../utils/previewReduxStoreRef';
import { isImageFocusSupportedForGalleryType } from 'gallery-shared/utils/imageFocusLayoutSupport';
import {
	createTakeoverLivePreviewReduxStore,
	previewGalleryWidthCss,
} from '../utils/takeoverLivePreviewBootstrap';

/**
 * @param {{ galleryId: number, bootstrap: object, groupedSettings: object, previewViewport: 'desktop'|'tablet'|'mobile' }} args
 */
export function useGalleryTakeoverLivePreviewController({
	galleryId,
	bootstrap,
	groupedSettings,
	previewViewport,
}) {
	const { runPersistTask } = useTakeoverSaveStatus();
	const queryClient = useQueryClient();
	const storeRef = useRef(null);
	const [metaModalStoreIndex, setMetaModalStoreIndex] = useState(null);
	const [focusModalStoreIndex, setFocusModalStoreIndex] = useState(null);
	const [contentBlockEdit, setContentBlockEdit] = useState(
		/** @type {{ storeIndex: number, row: Record<string, unknown> } | null} */ (
			null
		)
	);
	const [startLiveUi, setStartLiveUi] = useState({
		status: /** @type {'idle' | 'loading' | 'complete'} */ ('idle'),
		current: 1,
		total: 1,
	});
	const [endLiveUi, setEndLiveUi] = useState({
		status: /** @type {'idle' | 'loading' | 'complete'} */ ('idle'),
		current: 1,
		total: 1,
	});
	const [dropZoneError, setDropZoneError] = useState('');
	const completeTimerStartRef = useRef(null);
	const completeTimerEndRef = useRef(null);

	useEffect(() => {
		return () => {
			// eslint-disable-next-line react-hooks/exhaustive-deps -- read timeout id at unmount only
			const startTimerId = completeTimerStartRef.current;
			// eslint-disable-next-line react-hooks/exhaustive-deps
			const endTimerId = completeTimerEndRef.current;
			if (startTimerId) {
				window.clearTimeout(startTimerId);
			}
			if (endTimerId) {
				window.clearTimeout(endTimerId);
			}
		};
	}, []);

	const store = useMemo(
		() =>
			createTakeoverLivePreviewReduxStore({
				bootstrap,
				groupedSettings,
				previewViewport,
			}),
		[bootstrap, groupedSettings, previewViewport]
	);

	storeRef.current = store;

	useEffect(() => {
		setGalleryPreviewReduxStore(store);
		return () => {
			setGalleryPreviewReduxStore(null);
		};
	}, [store]);

	const bootstrapQueryKey = useMemo(
		() => getGalleryBootstrapQueryKey(galleryId),
		[galleryId]
	);

	const handleDropZoneFiles = useCallback(
		async (placement, fileList) => {
			if (!galleryId || !fileList?.length) {
				return;
			}
			const setUi = placement === 'start' ? setStartLiveUi : setEndLiveUi;
			const timerRef =
				placement === 'start'
					? completeTimerStartRef
					: completeTimerEndRef;
			const pos = placement === 'start' ? 'start' : 'end';
			if (timerRef.current) {
				window.clearTimeout(timerRef.current);
				timerRef.current = null;
			}
			setDropZoneError('');
			const list = Array.from(fileList).filter(
				(f) =>
					f instanceof File &&
					(f.type.startsWith('image/') ||
						/\.(jpe?g|png|gif|webp|avif|bmp|svg)$/i.test(f.name))
			);
			if (!list.length) {
				return;
			}
			setUi({
				status: 'loading',
				current: 1,
				total: list.length,
			});
			try {
				const { ids } = await uploadBrowserImageFilesToGallery(
					galleryId,
					list,
					{
						uploadPosition: pos,
						onProgress: (c, t) => {
							setUi({
								status: 'loading',
								current: c,
								total: t,
							});
						},
					},
					runPersistTask
				);
				if (!ids.length) {
					setUi({ status: 'idle', current: 1, total: 1 });
					setDropZoneError(
						__(
							'No images could be uploaded.',
							'modula-best-grid-gallery'
						)
					);
					return;
				}
				await queryClient.invalidateQueries({
					queryKey: bootstrapQueryKey,
				});
				setUi({ status: 'complete', current: 1, total: 1 });
				timerRef.current = window.setTimeout(() => {
					timerRef.current = null;
					setUi({ status: 'idle', current: 1, total: 1 });
				}, 2200);
			} catch (e) {
				const msg =
					e?.message ||
					e?.data?.message ||
					__(
						'Could not add images to the gallery.',
						'modula-best-grid-gallery'
					);
				setDropZoneError(typeof msg === 'string' ? msg : String(msg));
				setUi({ status: 'idle', current: 1, total: 1 });
			}
		},
		[galleryId, runPersistTask, queryClient, bootstrapQueryKey]
	);

	const removeItem = useCallback(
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
					await runPersistTask(async () => {
						await saveMergedGalleryItems(
							galleryId,
							previewCoreItemsToSaveMergedPayload(core)
						);
					});
					applyCoreItemsToPreviewStore(st, core);
					await queryClient.invalidateQueries({
						queryKey: bootstrapQueryKey,
					});
				} catch (e) {
					// eslint-disable-next-line no-console
					console.error(e);
				}
				return;
			}
			const restRowIndex = modulaImagesRowIndex(itemsSnap, storeIndex);
			if (restRowIndex < 0) {
				return;
			}
			try {
				await runPersistTask(async () => {
					await galleryRemoveImageByIndex(galleryId, restRowIndex);
				});
				removePreviewItemAtStoreIndex(st, storeIndex);
				await queryClient.invalidateQueries({
					queryKey: bootstrapQueryKey,
				});
			} catch (e) {
				// eslint-disable-next-line no-console
				console.error(e);
			}
		},
		[galleryId, queryClient, bootstrapQueryKey, runPersistTask]
	);

	const openReplaceMedia = useCallback(
		(storeIndex) => {
			const st = storeRef.current;
			if (!st || !galleryId || typeof window === 'undefined') {
				return;
			}
			const itemsOpen = st.getState().items.items;
			const restRowIndex = modulaImagesRowIndex(itemsOpen, storeIndex);
			const displayCoreIndex = storeIndexToCoreIndex(
				itemsOpen,
				storeIndex
			);
			if (restRowIndex < 0 || displayCoreIndex < 0) {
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
					await runPersistTask(async () => {
						const res = await galleryReplaceImageByIndex(
							galleryId,
							restRowIndex,
							newId
						);
						const row = res?.image;
						const itemsSnap = st.getState().items.items;
						const prev = itemsSnap[storeIndex];
						const merged = row
							? mergeModulaRowIntoPreviewItem(prev, row)
							: mergeModulaRowIntoPreviewItem(prev, {
									id: newId,
									url: sel.url,
									title: sel.title,
									alt: sel.alt || '',
									description: sel.caption || '',
								});
						const core = stripEditorPageBreaks(itemsSnap);
						if (
							displayCoreIndex >= 0 &&
							displayCoreIndex < core.length
						) {
							core[displayCoreIndex] = merged;
							applyCoreItemsToPreviewStore(st, core);
						}
					});
					await queryClient.invalidateQueries({
						queryKey: bootstrapQueryKey,
					});
				} catch (e) {
					// eslint-disable-next-line no-console
					console.error(e);
				}
			});
			frame.open();
		},
		[galleryId, queryClient, bootstrapQueryKey, runPersistTask]
	);

	const galleryType =
		groupedSettings?.general?.type &&
		typeof groupedSettings.general.type === 'string'
			? groupedSettings.general.type
			: '';

	const previewGalleryShellStyle = useMemo(() => {
		if (galleryType === 'custom-grid') {
			return undefined;
		}
		return {
			width: previewGalleryWidthCss(groupedSettings?.general?.width),
			maxWidth: '100%',
			boxSizing: 'border-box',
		};
	}, [galleryType, groupedSettings?.general?.width]);

	const focusCropHints = useMemo(
		() => getFocusModalCropHints(groupedSettings),
		[groupedSettings]
	);

	const [prevGalleryType, setPrevGalleryType] = useState(galleryType);
	if (galleryType !== prevGalleryType) {
		setPrevGalleryType(galleryType);
		if (!isImageFocusSupportedForGalleryType(galleryType)) {
			setFocusModalStoreIndex(null);
		}
	}

	const openEditContentBlock = useCallback((storeIndex) => {
		const st = storeRef.current;
		const row = st?.getState().items.items[storeIndex];
		if (!row || !isContentBlockGalleryItemRow(row)) {
			return;
		}
		setContentBlockEdit({
			storeIndex,
			row: {
				...row,
				itemKind: 'content_block',
			},
		});
	}, []);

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
					? { ...r, ...fields }
					: { ...r }
			);
			const reanchored = reanchorEmbeddedRowsInMergedList(next);
			await runPersistTask(async () => {
				await saveMergedGalleryItems(
					galleryId,
					previewCoreItemsToSaveMergedPayload(reanchored)
				);
			});
			applyCoreItemsToPreviewStore(st, reanchored);
			await queryClient.invalidateQueries({
				queryKey: bootstrapQueryKey,
			});
			setContentBlockEdit(null);
		},
		[
			contentBlockEdit,
			galleryId,
			runPersistTask,
			queryClient,
			bootstrapQueryKey,
		]
	);

	const previewAdminValue = useMemo(
		() => ({
			openEditMetadata: (idx) => setMetaModalStoreIndex(idx),
			openFocusPoint: (idx) => {
				if (!isImageFocusSupportedForGalleryType(galleryType)) {
					return;
				}
				setFocusModalStoreIndex(idx);
			},
			openReplaceMedia,
			removeItem,
			openEditContentBlock,
		}),
		[galleryType, openReplaceMedia, removeItem, openEditContentBlock]
	);

	const startZoneDisplay = {
		status: startLiveUi.status,
		current: startLiveUi.current,
		total: startLiveUi.total,
	};
	const endZoneDisplay = {
		status: endLiveUi.status,
		current: endLiveUi.current,
		total: endLiveUi.total,
	};
	const dropZoneInteractive = true;

	return {
		store,
		galleryType,
		previewGalleryShellStyle,
		focusCropHints,
		queryClient,
		bootstrapQueryKey,
		metaModalStoreIndex,
		setMetaModalStoreIndex,
		focusModalStoreIndex,
		setFocusModalStoreIndex,
		contentBlockEdit,
		setContentBlockEdit,
		handleSaveContentBlock,
		previewAdminValue,
		dropZoneError,
		dismissDropZoneError: () => setDropZoneError(''),
		startZoneDisplay,
		endZoneDisplay,
		dropZoneInteractive,
		handleDropZoneFiles,
	};
}
