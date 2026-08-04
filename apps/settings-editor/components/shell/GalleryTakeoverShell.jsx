/**
 * Full-screen shell: top bar + sidebar + preview + notices below preview.
 */
import {
	useCallback,
	useLayoutEffect,
	useMemo,
	useState,
} from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { GalleryPreviewCustomGridScaleProvider } from 'gallery-shared/context/GalleryPreviewCustomGridScaleContext';
import { SETTINGS_EDITOR_CATEGORIES } from '../../constants/editorStructure';
import { useModulaSettingsEditorConfig } from '../../hooks/useModulaSettingsEditorConfig';
import { getTakeoverStateFromLocationHash } from '../../logic/settingsEditorHash';
import GallerySidebar from '../sidebar/GallerySidebar';
import GalleryTakeoverLivePreviewLazy from '../preview/GalleryTakeoverLivePreviewLazy';
import GalleryTakeoverTopBar from './GalleryTakeoverTopBar';
import SettingsUndoRedoControls from './SettingsUndoRedoControls';
import TakeoverSettingsAutosave from './TakeoverSettingsAutosave';
import { useTakeoverAuxiliaryPanel } from '../../context/TakeoverAuxiliaryPanelContext';
import { HoverEffectBuilderProvider } from '../../context/HoverEffectBuilderContext';
import { useTakeoverSidebarStack } from '../../context/TakeoverSidebarStackContext';
import { useTakeoverSaveStatus } from '../../context/TakeoverSaveStatusContext';
import TakeoverAuxiliaryPanelHost from './TakeoverAuxiliaryPanelHost';
import SettingsCommandPaletteLazy from '../schema/SettingsCommandPaletteLazy';
import { isModulaSettingsCommandPaletteKeyScope } from '../../utils/isModulaSettingsCommandPaletteKeyScope';
import { applyCommandPaletteHubNavigation } from '../../utils/commandPaletteHubNavigation';
import { scrollSettingsEditorTargetIntoView } from '../../utils/scrollSettingsEditorTargetIntoView';
import { useCommandPaletteHotkey } from '../../hooks/useCommandPaletteHotkey';
import { useTakeoverPostMeta } from '../../hooks/useTakeoverPostMeta';
import { resolveGalleryAdminPostId } from '../../utils/resolveGalleryAdminPostId';
import { useTakeoverSidebarStateSync } from '../../hooks/useTakeoverSidebarStateSync';
import { useTakeoverAuxiliarySync } from '../../hooks/useTakeoverAuxiliarySync';
import { BulkEditProvider } from '../../context/BulkEditContext';
import BulkEditModalLazy from '../bulk-edit/BulkEditModalLazy';
import { getGalleryListUrl } from '../../utils/galleryAdminUrls';
import { isPaginationSettingsPreviewActive } from '../../utils/isPaginationSettingsPreviewActive';

const initialTakeoverUi = getTakeoverStateFromLocationHash(
	SETTINGS_EDITOR_CATEGORIES
);

export default function GalleryTakeoverShell() {
	const { auxiliary, isAuxiliaryOpen, openFromCategory, closePanel } =
		useTakeoverAuxiliaryPanel();

	const config = useModulaSettingsEditorConfig();
	const galleryId = useMemo(
		() => resolveGalleryAdminPostId(config),
		[config]
	);

	const showAuxColumn =
		isAuxiliaryOpen &&
		(auxiliary?.descriptor?.kind !== 'galleryReorder' ||
			Boolean(galleryId));

	const [previewViewport, setPreviewViewport] = useState(
		/** @type {'desktop' | 'tablet' | 'mobile'} */ ('desktop')
	);
	const [activeCategory, setActiveCategory] = useState(
		initialTakeoverUi.activeCategory
	);

	const hoverEffectBuilderActive =
		activeCategory === 'hover' ||
		auxiliary?.descriptor?.kind === 'hoverEffectBuilder';
	const lightboxPreviewActive = activeCategory === 'lightbox';
	const filtersPreviewActive = activeCategory === 'filters';
	const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
	const { runPersistTask, registerPostStatusSync } = useTakeoverSaveStatus();
	const {
		clearStack: clearSidebarNestedStack,
		pushFrame,
		stack,
		stackDepth,
		popFrame,
	} = useTakeoverSidebarStack();
	const paginationPreviewActive = isPaginationSettingsPreviewActive(
		activeCategory,
		stack
	);
	const adminUrl = getGalleryListUrl(config);
	const postTypeSingular =
		config.postTypeSingular || __('Gallery', 'modula-best-grid-gallery');
	const postStatusChoices = Array.isArray(config.postStatusChoices)
		? config.postStatusChoices
		: [];
	const canEditGalleryStatus = Boolean(config.canEditGalleryStatus);
	const {
		liveTitle,
		setLiveTitle,
		commitPostTitle,
		livePostStatus,
		livePostStatusLabel,
		handlePostStatusChange,
		statusBusy,
		applyPostStatusFromServer,
	} = useTakeoverPostMeta({
		galleryId,
		initialTitle: config.postTitle || '',
		initialStatus: config.postStatus || '',
		initialStatusLabel: config.postStatusLabel || '',
		runPersistTask,
	});

	useLayoutEffect(() => {
		registerPostStatusSync(applyPostStatusFromServer);
		return () => registerPostStatusSync(null);
	}, [applyPostStatusFromServer, registerPostStatusSync]);

	const activeCategoryTitle = useMemo(() => {
		const cat = SETTINGS_EDITOR_CATEGORIES.find(
			(c) => c.name === activeCategory
		);
		return cat?.title ?? activeCategory;
	}, [activeCategory]);
	const nestedFrameTitle = stack[stack.length - 1]?.title ?? '';
	const docsUrl = config.modulaDocsBaseUrl || '';

	const handleCommandPaletteNavigate = useCallback(
		(target, values) => {
			setActiveCategory(target.categoryName);
			const openedHubDrill = applyCommandPaletteHubNavigation(
				target,
				values,
				{
					clearStack: clearSidebarNestedStack,
					pushFrame,
				}
			);
			scrollSettingsEditorTargetIntoView(target, {
				settleMs: openedHubDrill ? 450 : 320,
			});
		},
		[clearSidebarNestedStack, pushFrame]
	);

	const openCommandPalette = useCallback(() => {
		setCommandPaletteOpen(true);
	}, []);

	const closeCommandPalette = useCallback(() => {
		setCommandPaletteOpen(false);
	}, []);

	useCommandPaletteHotkey({
		isOpen: commandPaletteOpen,
		setOpen: setCommandPaletteOpen,
		isInScope: isModulaSettingsCommandPaletteKeyScope,
	});

	useTakeoverSidebarStateSync({
		categories: SETTINGS_EDITOR_CATEGORIES,
		activeCategory,
		setActiveCategory,
	});

	useTakeoverAuxiliarySync({
		categories: SETTINGS_EDITOR_CATEGORIES,
		activeCategory,
		stack,
		auxiliary,
		openFromCategory,
		closePanel,
	});

	let previewWrapExtra = '';
	if (previewViewport === 'mobile') {
		previewWrapExtra = ' modula-gallery-takeover__preview-wrap--mobile';
	} else if (previewViewport === 'tablet') {
		previewWrapExtra = ' modula-gallery-takeover__preview-wrap--tablet';
	}

	return (
		<GalleryPreviewCustomGridScaleProvider>
			<BulkEditProvider>
				<HoverEffectBuilderProvider
					activeCategory={activeCategory}
					hoverEffectBuilderActive={hoverEffectBuilderActive}
				>
					<div
						className={`modula-gallery-takeover__shell${
							showAuxColumn
								? ' modula-gallery-takeover__shell--aux-panel-open'
								: ''
						}`}
					>
						<TakeoverSettingsAutosave />
						<a
							href="#modula-gallery-takeover-main"
							className="modula-gallery-takeover__skip-link"
						>
							{__('Skip to preview', 'modula-best-grid-gallery')}
						</a>
						<GalleryTakeoverTopBar
							galleryId={galleryId}
							postTitle={liveTitle}
							onPostTitleChange={setLiveTitle}
							onPostTitleCommit={commitPostTitle}
							postTypeSingular={postTypeSingular}
							postStatus={livePostStatus}
							postStatusLabel={livePostStatusLabel}
							postStatusChoices={postStatusChoices}
							canEditGalleryStatus={canEditGalleryStatus}
							onPostStatusChange={handlePostStatusChange}
							statusBusy={statusBusy}
							adminUrl={adminUrl}
							onOpenCommandPalette={openCommandPalette}
							undoRedoControls={
								<SettingsUndoRedoControls variant="topbar" />
							}
						/>
						<SettingsCommandPaletteLazy
							isOpen={commandPaletteOpen}
							onClose={closeCommandPalette}
							onNavigate={handleCommandPaletteNavigate}
						/>
						<div className="modula-gallery-takeover__workspace">
							<GallerySidebar
								activeCategory={activeCategory}
								setActiveCategory={setActiveCategory}
								activeCategoryTitle={activeCategoryTitle}
								nestedFrameTitle={nestedFrameTitle}
								stackDepth={stackDepth}
								popFrame={popFrame}
								clearSidebarNestedStack={
									clearSidebarNestedStack
								}
								docsUrl={docsUrl}
								previewViewport={previewViewport}
								onPreviewViewportChange={setPreviewViewport}
							/>

							<div className="modula-gallery-takeover__canvas">
								{showAuxColumn ? (
									<div
										className="modula-gallery-takeover__aux-panel"
										aria-label={__(
											'Additional tools',
											'modula-best-grid-gallery'
										)}
									>
										<TakeoverAuxiliaryPanelHost
											galleryId={galleryId}
										/>
									</div>
								) : null}
								<div className="modula-gallery-takeover__preview-column">
									<main
										id="modula-gallery-takeover-main"
										className="modula-gallery-takeover__main"
										tabIndex={-1}
										aria-labelledby="modula-takeover-topbar-title"
									>
										<div className="modula-gallery-takeover__preview-card">
											<div
												className={`modula-gallery-takeover__preview-wrap${previewWrapExtra}`}
											>
												<GalleryTakeoverLivePreviewLazy
													galleryId={galleryId}
													postTitle={liveTitle}
													previewViewport={
														previewViewport
													}
													activeCategory={
														activeCategory
													}
													hoverEffectBuilderActive={
														hoverEffectBuilderActive
													}
													lightboxPreviewActive={
														lightboxPreviewActive
													}
													filtersPreviewActive={
														filtersPreviewActive
													}
													paginationPreviewActive={
														paginationPreviewActive
													}
												/>
											</div>
										</div>
									</main>
								</div>
							</div>
						</div>
					</div>
					<BulkEditModalLazy />
				</HoverEffectBuilderProvider>
			</BulkEditProvider>
		</GalleryPreviewCustomGridScaleProvider>
	);
}
