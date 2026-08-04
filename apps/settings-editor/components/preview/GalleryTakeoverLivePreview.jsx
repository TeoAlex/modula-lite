/**
 * Live gallery preview: items from React Query bootstrap; settings from TanStack Form (reactive).
 */
import { lazy } from '@wordpress/element';
import '../../styles/takeover/preview/_hover-effect-builder.scss';
import { __ } from '@wordpress/i18n';
import { Notice, Spinner } from '@wordpress/components';
import { Provider } from 'react-redux';
import Gallery from 'gallery-shared/components/Gallery';
import { GalleryPreviewEagerLayoutsContext } from 'gallery-shared/context/GalleryPreviewEagerLayoutsContext';
import { GalleryPreviewAdminActionsContext } from 'gallery-shared/context/GalleryPreviewAdminActionsContext';
import { useGallerySettingsFormBundle } from '../../form/GallerySettingsFormContext';
import { useGalleryBootstrapQuery } from '../../query/useGalleryBootstrapQuery';
import GalleryTakeoverPreviewChrome from './GalleryTakeoverPreviewChrome';
import GalleryTakeoverPreviewEmptyState from './GalleryTakeoverPreviewEmptyState';
import GalleryTakeoverPreviewUploadDropZone from './GalleryTakeoverPreviewUploadDropZone';
import DeleteGalleryImageConfirmModal from '../modals/DeleteGalleryImageConfirmModal';
import { useGalleryTakeoverLivePreviewController } from '../../hooks/useGalleryTakeoverLivePreviewController';
import { PreviewItemPersistProvider } from '../../context/PreviewItemPersistContext';
import HoverEffectBuilderCard from '../hover-effect-builder/HoverEffectBuilderCard';
import HoverBuilderBelowImageNotice from '../hover-effect-builder/HoverBuilderBelowImageNotice';
import LightboxPreviewPanelLazy from '../lightbox-preview/LightboxPreviewPanelLazy';
import { normalizeLightboxClickMode } from '../lightbox-preview/SimpleLinkLightboxPreviewNotice';
import LazySettingsEditorBoundary from '../shell/LazySettingsEditorBoundary';
import { usePaginationRegistration } from '../../hooks/usePaginationRegistration';
import { useProCoreRegistration } from '../../hooks/useProCoreRegistration';
import { isEmbeddedGalleryItemRow } from 'gallery-shared/utils/embeddedGalleryItemKinds';
import { isVideoGalleryItem } from 'gallery-shared/video/videoGalleryModel';
import { captionToPlainString } from '../../utils/captionToPlainString';
import { PREVIEW_EAGER_GALLERY_LAYOUTS } from '../../utils/previewEagerGalleryLayouts';

const ImageMetadataModal = lazy(
	() => import('../image-metadata-modal/ImageMetadataModal')
);
const FocusPointModal = lazy(() => import('../modals/FocusPointModal'));

function PreviewModalFallback() {
	return (
		<div
			className="modula-gallery-takeover__preview-modal-loading"
			role="status"
			aria-live="polite"
			aria-busy="true"
		>
			<Spinner />
		</div>
	);
}

/**
 * @param {{
 *   galleryId: number,
 *   previewViewport?: 'desktop'|'tablet'|'mobile',
 *   activeCategory?: string,
 *   hoverEffectBuilderActive?: boolean,
 *   lightboxPreviewActive?: boolean,
 *   filtersPreviewActive?: boolean,
 *   paginationPreviewActive?: boolean,
 *   postTitle?: string,
 * }} props
 */
export default function GalleryTakeoverLivePreview({
	galleryId,
	previewViewport = 'desktop',
	activeCategory = '',
	hoverEffectBuilderActive = false,
	lightboxPreviewActive = false,
	filtersPreviewActive = false,
	paginationPreviewActive = false,
	postTitle = '',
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
					activeCategory={activeCategory}
					hoverEffectBuilderActive={hoverEffectBuilderActive}
					lightboxPreviewActive={lightboxPreviewActive}
					filtersPreviewActive={filtersPreviewActive}
					paginationPreviewActive={paginationPreviewActive}
					postTitle={postTitle}
				/>
			)}
		</form.Subscribe>
	);
}

/**
 * @param {{
 *   galleryId: number,
 *   bootstrap: object,
 *   groupedSettings: object,
 *   previewViewport: 'desktop'|'tablet'|'mobile',
 *   activeCategory: string,
 *   hoverEffectBuilderActive: boolean,
 *   lightboxPreviewActive: boolean,
 *   filtersPreviewActive: boolean,
 *   paginationPreviewActive: boolean,
 *   postTitle: string,
 * }} props
 */
function GalleryTakeoverLivePreviewMounted({
	galleryId,
	bootstrap,
	groupedSettings,
	previewViewport,
	activeCategory,
	hoverEffectBuilderActive,
	lightboxPreviewActive,
	filtersPreviewActive,
	paginationPreviewActive,
	postTitle,
}) {
	const paginationRegistration = usePaginationRegistration();
	const PaginationPreviewPanel = paginationRegistration?.PreviewPanel;
	const proCoreRegistration = useProCoreRegistration();
	const FiltersPreviewPanel = proCoreRegistration?.FiltersPreviewPanel;
	const {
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
		previewAdminValue,
		deleteImageConfirm,
		dropZoneError,
		dismissDropZoneError,
		startZoneDisplay,
		endZoneDisplay,
		dropZoneInteractive,
		handleDropZoneFiles,
		runPreviewItemMutation,
	} = useGalleryTakeoverLivePreviewController({
		galleryId,
		bootstrap,
		groupedSettings,
		previewViewport,
		galleryTitle: postTitle,
	});

	const isHoverBuilderPreview =
		hoverEffectBuilderActive || activeCategory === 'hover';
	const isLightboxPreview = lightboxPreviewActive;
	const isFiltersPreview = filtersPreviewActive;
	const isPaginationPreview = paginationPreviewActive;
	const lightboxClickMode = normalizeLightboxClickMode(
		groupedSettings?.lightbox?.lightbox
	);
	const useFancyboxLightboxPreview =
		isLightboxPreview && lightboxClickMode === 'fancybox';
	const isVideoGallery = galleryType === 'video';
	const hasGalleryImages = hasGalleryPreviewImageRows(bootstrap?.items);
	const hasGalleryVideos = hasGalleryPreviewVideoRows(bootstrap?.items);
	const hasPreviewContent = isVideoGallery
		? hasGalleryVideos
		: hasGalleryImages;
	const hoverSampleRow = pickFirstGalleryRowForHoverPreview(bootstrap?.items);

	return (
		<div className="modula-gallery-takeover__live-preview modula modula-gallery modula-gallery-modern modula-gallery-initialized modula-gallery-chrome-ready">
			<GalleryTakeoverPreviewChrome
				galleryType={galleryType}
				galleryId={galleryId}
				previewViewport={previewViewport}
				runPreviewItemMutation={runPreviewItemMutation}
			/>
			<GalleryPreviewAdminActionsContext.Provider
				value={previewAdminValue}
			>
				<div
					className={`modula-gallery-takeover__live-preview-body${
						isHoverBuilderPreview
							? ' modula-gallery-takeover__live-preview-body--hover-builder'
							: ''
					}${
						useFancyboxLightboxPreview
							? ' modula-gallery-takeover__live-preview-body--lightbox-preview'
							: ''
					}${
						isFiltersPreview
							? ' modula-gallery-takeover__live-preview-body--filters-preview'
							: ''
					}${
						isPaginationPreview
							? ' modula-gallery-takeover__live-preview-body--pagination-preview'
							: ''
					}`}
				>
					{dropZoneError ? (
						<Notice
							className="modula-gallery-takeover__live-preview-dropzone-notice"
							status="error"
							isDismissible
							onRemove={dismissDropZoneError}
						>
							{dropZoneError}
						</Notice>
					) : null}
					{isHoverBuilderPreview ? (
						<>
							<HoverBuilderBelowImageNotice
								captions={groupedSettings?.captions}
								galleryType={groupedSettings?.general?.type}
							/>
							<div className="modula modula-gallery-takeover__hover-builder-preview">
								<div className="modula-items">
									<HoverEffectBuilderCard
										sampleImageSrc={hoverSampleRow.src}
										sampleImageAlt={hoverSampleRow.alt}
										previewItemTitle={hoverSampleRow.title}
										previewItemDescription={
											hoverSampleRow.description
										}
									/>
								</div>
							</div>
						</>
					) : useFancyboxLightboxPreview ? (
						<LightboxPreviewPanelLazy
							items={bootstrap?.items}
							groupedSettings={groupedSettings}
							galleryId={galleryId}
							previewViewport={previewViewport}
						/>
					) : isFiltersPreview && FiltersPreviewPanel ? (
						<FiltersPreviewPanel
							galleryId={galleryId}
							groupedSettings={groupedSettings}
							previewViewport={previewViewport}
						/>
					) : isPaginationPreview && PaginationPreviewPanel ? (
						<PaginationPreviewPanel
							galleryId={galleryId}
							groupedSettings={groupedSettings}
							previewViewport={previewViewport}
						/>
					) : !hasPreviewContent ? (
						<GalleryTakeoverPreviewEmptyState
							galleryType={galleryType}
							status={startZoneDisplay.status}
							uploadCurrent={startZoneDisplay.current}
							uploadTotal={startZoneDisplay.total}
							interactive={dropZoneInteractive}
							onFilesSelected={(files) =>
								void handleDropZoneFiles('start', files)
							}
						/>
					) : (
						<>
							<GalleryTakeoverPreviewUploadDropZone
								placement="start"
								status={startZoneDisplay.status}
								uploadCurrent={startZoneDisplay.current}
								uploadTotal={startZoneDisplay.total}
								interactive={dropZoneInteractive}
								onFilesSelected={(files) =>
									void handleDropZoneFiles('start', files)
								}
							/>
							<div className="modula-gallery-takeover__live-preview-gallery-scroll">
								<PreviewItemPersistProvider
									value={previewItemPersistApi}
								>
									<Provider store={store}>
										<GalleryPreviewEagerLayoutsContext.Provider
											value={
												PREVIEW_EAGER_GALLERY_LAYOUTS
											}
										>
											<div
												id={`modula-${galleryId}`}
												className="modula modula-gallery-takeover__live-preview-gallery-shell"
												style={previewGalleryShellStyle}
											>
												<Gallery />
											</div>
										</GalleryPreviewEagerLayoutsContext.Provider>
										{metaModalStoreIndex !== null ? (
											<LazySettingsEditorBoundary
												fallback={
													<PreviewModalFallback />
												}
											>
												<ImageMetadataModal
													key={`${galleryId}-${metaModalStoreIndex}`}
													isOpen
													onClose={closeMetaModal}
													galleryId={galleryId}
													storeIndex={
														metaModalStoreIndex
													}
													onNavigate={(idx) =>
														setMetaModalStoreIndex(
															idx
														)
													}
													queryClient={queryClient}
													bootstrapQueryKey={
														bootstrapQueryKey
													}
												/>
											</LazySettingsEditorBoundary>
										) : null}
										{focusModalStoreIndex !== null ? (
											<LazySettingsEditorBoundary
												fallback={
													<PreviewModalFallback />
												}
											>
												<FocusPointModal
													key={`${galleryId}-${focusModalStoreIndex}`}
													isOpen
													onClose={() =>
														setFocusModalStoreIndex(
															null
														)
													}
													galleryId={galleryId}
													storeIndex={
														focusModalStoreIndex
													}
													queryClient={queryClient}
													bootstrapQueryKey={
														bootstrapQueryKey
													}
													focusCropHints={
														focusCropHints
													}
												/>
											</LazySettingsEditorBoundary>
										) : null}
									</Provider>
								</PreviewItemPersistProvider>
							</div>
							<GalleryTakeoverPreviewUploadDropZone
								placement="end"
								status={endZoneDisplay.status}
								uploadCurrent={endZoneDisplay.current}
								uploadTotal={endZoneDisplay.total}
								interactive={dropZoneInteractive}
								onFilesSelected={(files) =>
									void handleDropZoneFiles('end', files)
								}
							/>
						</>
					)}
				</div>
			</GalleryPreviewAdminActionsContext.Provider>
			<DeleteGalleryImageConfirmModal
				isOpen={deleteImageConfirm.isOpen}
				isBusy={deleteImageConfirm.isBusy}
				isVideoItem={deleteImageConfirm.isVideoItem}
				onCancel={deleteImageConfirm.onCancel}
				onConfirm={deleteImageConfirm.onConfirm}
			/>
		</div>
	);
}

/**
 * Whether bootstrap rows contain at least one video entry (URL or template row).
 *
 * @param {unknown[]} items
 * @returns {boolean}
 */
function hasGalleryPreviewVideoRows(items) {
	if (!Array.isArray(items)) {
		return false;
	}
	return items.some((row) => isVideoGalleryItem(row));
}

/**
 * Whether bootstrap rows currently contain at least one real image entry.
 *
 * @param {unknown[]} items
 * @returns {boolean}
 */
function hasGalleryPreviewImageRows(items) {
	if (!Array.isArray(items)) {
		return false;
	}
	return items.some((row) => {
		if (!row || typeof row !== 'object') {
			return false;
		}
		if (row.editorPageBreak || isEmbeddedGalleryItemRow(row)) {
			return false;
		}
		return Boolean(
			(typeof row.src === 'string' && row.src) ||
				(typeof row.thumbnail === 'string' && row.thumbnail) ||
				(typeof row.url === 'string' && row.url)
		);
	});
}

/**
 * First non-embedded image row for the Hover builder preview tile (same row as image metadata).
 *
 * @param {unknown[]} items Bootstrap gallery rows.
 * @returns {{ src: string, alt: string, title: string, description: string }}
 */
function pickFirstGalleryRowForHoverPreview(items) {
	const empty = { src: '', alt: '', title: '', description: '' };
	if (!Array.isArray(items)) {
		return empty;
	}
	for (const row of items) {
		if (!row || typeof row !== 'object') {
			continue;
		}
		if (row.editorPageBreak) {
			continue;
		}
		if (isEmbeddedGalleryItemRow(row)) {
			continue;
		}
		const src =
			(typeof row.src === 'string' && row.src) ||
			(typeof row.thumbnail === 'string' && row.thumbnail) ||
			(typeof row.url === 'string' && row.url) ||
			'';
		if (src) {
			let alt = '';
			if (typeof row.alt === 'string') {
				alt = row.alt;
			} else if (typeof row.title === 'string') {
				alt = row.title;
			}
			const title = captionToPlainString(row.title).trim();
			const description = (
				captionToPlainString(row.description) ||
				captionToPlainString(row.caption)
			).trim();
			return {
				src,
				alt: alt || title,
				title,
				description,
			};
		}
	}
	return empty;
}
