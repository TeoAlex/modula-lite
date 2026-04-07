/**
 * Live gallery preview: items from React Query bootstrap; settings from TanStack Form (reactive).
 */
import { __ } from '@wordpress/i18n';
import { Notice, Spinner } from '@wordpress/components';
import { Provider } from 'react-redux';
import Gallery from 'gallery-shared/components/Gallery';
import { GalleryPreviewAdminActionsContext } from 'gallery-shared/context/GalleryPreviewAdminActionsContext';
import { useGallerySettingsFormBundle } from '../form/GallerySettingsFormContext';
import { useGalleryBootstrapQuery } from '../query/useGalleryBootstrapQuery';
import ContentBlockEditModal from './ContentBlockEditModal';
import GalleryTakeoverPreviewChrome from './GalleryTakeoverPreviewChrome';
import GalleryTakeoverPreviewUploadDropZone from './GalleryTakeoverPreviewUploadDropZone';
import ImageMetadataModal from './ImageMetadataModal';
import FocusPointModal from './FocusPointModal';
import { useGalleryTakeoverLivePreviewController } from '../hooks/useGalleryTakeoverLivePreviewController';

/**
 * @param {{
 *   galleryId: number,
 *   previewViewport?: 'desktop'|'tablet'|'mobile',
 *   onPreviewViewportChange?: (v: 'desktop'|'tablet'|'mobile') => void,
 * }} props
 */
export default function GalleryTakeoverLivePreview({
	galleryId,
	previewViewport = 'desktop',
	onPreviewViewportChange,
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
					onPreviewViewportChange={onPreviewViewportChange}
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
 *   onPreviewViewportChange?: (v: 'desktop'|'tablet'|'mobile') => void,
 * }} props
 */
function GalleryTakeoverLivePreviewMounted({
	galleryId,
	bootstrap,
	groupedSettings,
	previewViewport,
	onPreviewViewportChange,
}) {
	const {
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
		dismissDropZoneError,
		startZoneDisplay,
		endZoneDisplay,
		dropZoneInteractive,
		handleDropZoneFiles,
	} = useGalleryTakeoverLivePreviewController({
		galleryId,
		bootstrap,
		groupedSettings,
		previewViewport,
	});

	return (
		<div className="modula-gallery-takeover__live-preview modula modula-gallery modula-gallery-modern modula-gallery-initialized">
			<GalleryTakeoverPreviewChrome
				galleryType={galleryType}
				galleryId={galleryId}
				previewViewport={previewViewport}
				onPreviewViewportChange={onPreviewViewportChange}
			/>
			<GalleryPreviewAdminActionsContext.Provider
				value={previewAdminValue}
			>
				<ContentBlockEditModal
					isOpen={contentBlockEdit !== null}
					onClose={() => setContentBlockEdit(null)}
					initialRow={contentBlockEdit?.row ?? null}
					onSave={handleSaveContentBlock}
				/>
				<div className="modula-gallery-takeover__live-preview-body">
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
								onNavigate={(idx) =>
									setMetaModalStoreIndex(idx)
								}
								queryClient={queryClient}
								bootstrapQueryKey={bootstrapQueryKey}
							/>
							{focusModalStoreIndex !== null ? (
								<FocusPointModal
									key={`${galleryId}-${focusModalStoreIndex}`}
									isOpen
									onClose={() =>
										setFocusModalStoreIndex(null)
									}
									galleryId={galleryId}
									storeIndex={focusModalStoreIndex}
									queryClient={queryClient}
									bootstrapQueryKey={bootstrapQueryKey}
									focusCropHints={focusCropHints}
								/>
							) : null}
						</Provider>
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
				</div>
			</GalleryPreviewAdminActionsContext.Provider>
		</div>
	);
}
