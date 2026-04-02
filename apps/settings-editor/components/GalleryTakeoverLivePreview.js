/**
 * Live gallery preview: items from React Query bootstrap; settings from TanStack Form (reactive).
 */
import {
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Notice, Spinner } from '@wordpress/components';
import { useQueryClient } from '@tanstack/react-query';
import { Provider } from 'react-redux';
import Gallery from 'gallery-shared/components/Gallery';
import { GalleryPreviewAdminActionsContext } from 'gallery-shared/context/GalleryPreviewAdminActionsContext';
import { createGalleryStore } from 'gallery-shared/store';
import { buildPreloadedState } from 'gallery-shared/utils/preloadState';
import {
	modulaImagesRowIndex,
	storeIndexToCoreIndex,
	stripEditorPageBreaks,
} from 'gallery-shared/utils/editorPreviewPageBreaks';
import { useGallerySettingsFormBundle } from '../form/GallerySettingsFormContext';
import { useTakeoverSaveStatus } from '../context/TakeoverSaveStatusContext';
import {
	getGalleryBootstrapQueryKey,
	useGalleryBootstrapQuery,
} from '../query/useGalleryBootstrapQuery';
import {
	galleryRemoveImageByIndex,
	galleryReplaceImageByIndex,
} from '../api/galleryUploadApi';
import {
	applyCoreItemsToPreviewStore,
	mergeModulaRowIntoPreviewItem,
	removePreviewItemAtStoreIndex,
} from '../utils/previewItemsCommit';
import { getFocusModalCropHints } from '../utils/getFocusModalCropHints';
import { setGalleryPreviewReduxStore } from '../utils/previewReduxStoreRef';
import { isImageFocusSupportedForGalleryType } from 'gallery-shared/utils/imageFocusLayoutSupport';
import GalleryTakeoverPreviewChrome from './GalleryTakeoverPreviewChrome';
import ImageMetadataModal from './ImageMetadataModal';
import FocusPointModal from './FocusPointModal';

/**
 * CSS width for #modula-{id} from grouped general.width (v2 string or number).
 *
 * @param {unknown} raw
 * @return {string}
 */
function previewGalleryWidthCss(raw) {
	if (raw === undefined || raw === null) {
		return '100%';
	}
	const s =
		typeof raw === 'number' && Number.isFinite(raw)
			? `${Math.round(raw)}px`
			: String(raw).trim();
	if (!s) {
		return '100%';
	}
	if (/^\d+(\.\d+)?$/.test(s)) {
		return `${s}px`;
	}
	if (s.length > 64) {
		return '100%';
	}
	return s;
}

/**
 * Responsive gallery min-height (creative / uniform fixed) for editor preview segments.
 *
 * @param {unknown} heightRaw general.height
 * @param {'desktop'|'tablet'|'mobile'} viewport
 * @return {number}
 */
function previewGalleryHeightPx(heightRaw, viewport) {
	const fallback = 800;
	const arr = Array.isArray(heightRaw)
		? heightRaw
		: [fallback, fallback, fallback];
	const idx =
		viewport === 'mobile' ? 2 : viewport === 'tablet' ? 1 : 0;
	const n = parseInt(arr[idx] ?? arr[0] ?? fallback, 10);
	return Number.isFinite(n) && n > 0 ? n : fallback;
}

/**
 * Avoid sharing object refs between React Query cache and Redux preloaded items
 * (buildPreloadedState only shallow-copies the items array).
 *
 * @param {unknown[]} items Raw bootstrap item rows.
 * @return {unknown[]} Shallow-cloned rows with cloned img attribute objects.
 */
function cloneBootstrapItemsForPreviewStore(items) {
	if (!Array.isArray(items)) {
		return items;
	}
	return items.map((row) => {
		if (!row || typeof row !== 'object') {
			return row;
		}
		const next = { ...row };
		if (next.imgAttributes && typeof next.imgAttributes === 'object') {
			next.imgAttributes = { ...next.imgAttributes };
		}
		if (next.img_attributes && typeof next.img_attributes === 'object') {
			next.img_attributes = { ...next.img_attributes };
		}
		return next;
	});
}

/**
 * @param {{ galleryId: number, previewViewport?: 'desktop'|'tablet'|'mobile' }} props
 */
export default function GalleryTakeoverLivePreview({
	galleryId,
	previewViewport = 'desktop',
}) {
	const {
		data: bootstrap,
		isPending,
		isError,
		error,
	} = useGalleryBootstrapQuery(galleryId);
	const { form } = useGallerySettingsFormBundle();

	if (!galleryId) {
		return (
			<div className="modula-gallery-takeover__preview-error">
				<Notice status="warning" isDismissible={false}>
					{__(
						'Save the gallery first to load the preview.',
						'modula-best-grid-gallery'
					)}
				</Notice>
			</div>
		);
	}

	if (isPending) {
		return (
			<div
				className="modula-gallery-takeover__preview-loading"
				role="status"
				aria-live="polite"
				aria-busy="true"
			>
				<Spinner />
				<span>
					{__('Loading preview…', 'modula-best-grid-gallery')}
				</span>
			</div>
		);
	}

	if (isError) {
		const msg =
			error?.message ||
			error?.data?.message ||
			__('Could not load gallery preview.', 'modula-best-grid-gallery');
		return (
			<div className="modula-gallery-takeover__preview-error">
				<Notice status="error" isDismissible={false}>
					{msg}
				</Notice>
			</div>
		);
	}

	return (
		<form.Subscribe selector={(s) => s.values}>
			{(groupedSettings) => (
				<GalleryTakeoverLivePreviewMounted
					galleryId={galleryId}
					bootstrap={bootstrap}
					groupedSettings={groupedSettings}
					previewViewport={previewViewport}
				/>
			)}
		</form.Subscribe>
	);
}

/**
 * @param {{ galleryId: number, bootstrap: object, groupedSettings: object, previewViewport: 'desktop'|'tablet'|'mobile' }} props
 */
function GalleryTakeoverLivePreviewMounted({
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

	useEffect(() => {
		storeRef.current = null;
	}, [galleryId]);

	const store = useMemo(() => {
		const bootstrapType = String(bootstrap?.settings?.general?.type ?? '');
		const formType = String(groupedSettings?.general?.type ?? '');
		const layoutAligned = bootstrapType === formType;

		if (!layoutAligned && storeRef.current) {
			return storeRef.current;
		}

		const merged = {
			...bootstrap,
			settings: groupedSettings,
			items: Array.isArray(bootstrap?.items)
				? cloneBootstrapItemsForPreviewStore(bootstrap.items)
				: bootstrap?.items,
		};
		const preloaded = buildPreloadedState(merged, null);
		const previewH = previewGalleryHeightPx(
			groupedSettings?.general?.height,
			previewViewport
		);
		preloaded.gallery = {
			...preloaded.gallery,
			config: {
				...preloaded.gallery.config,
				height: previewH,
				desktopHeight: previewH,
			},
		};
		const s = createGalleryStore(preloaded);
		storeRef.current = s;
		return s;
	}, [bootstrap, groupedSettings, previewViewport]);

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

	const removeItem = useCallback(
		async (storeIndex) => {
			const st = storeRef.current;
			if (!st || !galleryId) {
				return;
			}
			const itemsSnap = st.getState().items.items;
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
		/* Legacy shortcode skips width rules for custom-grid */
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

	useEffect(() => {
		if (!isImageFocusSupportedForGalleryType(galleryType)) {
			setFocusModalStoreIndex(null);
		}
	}, [galleryType]);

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
		}),
		[galleryType, openReplaceMedia, removeItem]
	);

	return (
		<div
			className="modula-gallery-takeover__live-preview modula modula-gallery modula-gallery-modern modula-gallery-initialized"
		>
			<GalleryTakeoverPreviewChrome
				galleryType={galleryType}
				galleryId={galleryId}
			/>
			<GalleryPreviewAdminActionsContext.Provider
				value={previewAdminValue}
			>
				<div className="modula-gallery-takeover__live-preview-body">
					<Provider store={store}>
						<div
							id={`modula-${galleryId}`}
							className="modula modula-gallery-takeover__live-preview-gallery-shell"
							style={previewGalleryShellStyle}
						>
							<Gallery />
						</div>
						<ImageMetadataModal
							isOpen={metaModalStoreIndex !== null}
							onClose={() => setMetaModalStoreIndex(null)}
							galleryId={galleryId}
							storeIndex={metaModalStoreIndex}
							onNavigate={(idx) => setMetaModalStoreIndex(idx)}
							queryClient={queryClient}
							bootstrapQueryKey={bootstrapQueryKey}
						/>
						<FocusPointModal
							isOpen={focusModalStoreIndex !== null}
							onClose={() => setFocusModalStoreIndex(null)}
							galleryId={galleryId}
							storeIndex={focusModalStoreIndex}
							queryClient={queryClient}
							bootstrapQueryKey={bootstrapQueryKey}
							focusCropHints={focusCropHints}
						/>
					</Provider>
				</div>
			</GalleryPreviewAdminActionsContext.Provider>
		</div>
	);
}
