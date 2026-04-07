/**
 * Full-screen shell: top bar + sidebar + preview + notices below preview.
 */
import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from '@wordpress/element';
import { patchModulaGalleryPost } from '../api/wpRestGalleryPostApi';
import { __, sprintf } from '@wordpress/i18n';
import { Button } from '@wordpress/components';
import { Icon, chevronLeft, chevronRight } from '@wordpress/icons';
import { SETTINGS_EDITOR_CATEGORIES } from '../constants/editorStructure';
import { useModulaSettingsEditorConfig } from '../hooks/useModulaSettingsEditorConfig';
import {
	clearSettingsEditorHash,
	getTakeoverStateFromLocationHash,
	replaceSettingsEditorHash,
} from '../logic/settingsEditorHash';
import CategoryPanelContent from './CategoryPanelContent';
import GalleryTakeoverLivePreview from './GalleryTakeoverLivePreview';
import GalleryTakeoverTopBar from './GalleryTakeoverTopBar';
import TakeoverSettingsAutosave from './TakeoverSettingsAutosave';
import TakeoverSidebarSaveFooter from './TakeoverSidebarSaveFooter';
import TakeoverSidebarNav from './TakeoverSidebarNav';
import { useTakeoverAuxiliaryPanel } from '../context/TakeoverAuxiliaryPanelContext';
import { useTakeoverSidebarStack } from '../context/TakeoverSidebarStackContext';
import { useTakeoverSaveStatus } from '../context/TakeoverSaveStatusContext';
import TakeoverAuxiliaryPanelHost from './TakeoverAuxiliaryPanelHost';
import SettingsCommandPalette from './SettingsCommandPalette';
import { isModulaSettingsCommandPaletteKeyScope } from '../utils/isModulaSettingsCommandPaletteKeyScope';
import { scrollSettingsEditorTargetIntoView } from '../utils/scrollSettingsEditorTargetIntoView';

const initialTakeoverUi = getTakeoverStateFromLocationHash(
	SETTINGS_EDITOR_CATEGORIES
);

export default function GalleryTakeoverShell() {
	const { auxiliary, isAuxiliaryOpen, openFromCategory, closePanel } =
		useTakeoverAuxiliaryPanel();
	const auxiliaryRef = useRef(auxiliary);
	auxiliaryRef.current = auxiliary;

	const config = useModulaSettingsEditorConfig();
	const galleryId = config.galleryId ? Number(config.galleryId) : 0;

	const showAuxColumn =
		isAuxiliaryOpen &&
		(auxiliary?.descriptor?.kind !== 'galleryReorder' ||
			Boolean(galleryId));
	const [sidebarMode, setSidebarMode] = useState(
		/** @type {'menu' | 'settings'} */ (initialTakeoverUi.sidebarMode)
	);
	const [previewViewport, setPreviewViewport] = useState(
		/** @type {'desktop' | 'tablet' | 'mobile'} */ ('desktop')
	);
	const [activeCategory, setActiveCategory] = useState(
		initialTakeoverUi.activeCategory
	);
	const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
	const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
	const commandPaletteOpenRef = useRef(false);
	const { runPersistTask } = useTakeoverSaveStatus();
	const { clearStack: clearSidebarNestedStack } = useTakeoverSidebarStack();
	const adminUrl = config.adminUrl || '/wp-admin/index.php';
	const postTypeSingular =
		config.postTypeSingular || __('Gallery', 'modula-best-grid-gallery');
	const postStatusChoices = Array.isArray(config.postStatusChoices)
		? config.postStatusChoices
		: [];
	const canEditGalleryStatus = Boolean(config.canEditGalleryStatus);

	const [liveTitle, setLiveTitle] = useState(() => config.postTitle || '');
	const [livePostStatus, setLivePostStatus] = useState(
		() => config.postStatus || ''
	);
	const [livePostStatusLabel, setLivePostStatusLabel] = useState(
		() => config.postStatusLabel || ''
	);
	const [statusBusy, setStatusBusy] = useState(false);
	const savedTitleRef = useRef(String(config.postTitle || ''));
	const liveTitleRef = useRef(String(config.postTitle || ''));
	const titleSaveInFlightRef = useRef(false);

	useLayoutEffect(() => {
		liveTitleRef.current = liveTitle;
	}, [liveTitle]);

	/**
	 * @param {string} [titleFromField] Value from the input (blur / Enter); avoids stale React state vs DOM.
	 */
	const commitPostTitle = useCallback(
		async (titleFromField) => {
			if (!galleryId) {
				return;
			}
			const raw =
				typeof titleFromField === 'string'
					? titleFromField
					: liveTitleRef.current;
			const trimmed = raw.trim();
			if (trimmed === '') {
				setLiveTitle(savedTitleRef.current);
				return;
			}
			if (trimmed === savedTitleRef.current.trim()) {
				return;
			}
			if (titleSaveInFlightRef.current) {
				return;
			}
			titleSaveInFlightRef.current = true;
			try {
				await runPersistTask(async () => {
					await patchModulaGalleryPost(galleryId, { title: trimmed });
				});
				savedTitleRef.current = trimmed;
				setLiveTitle(trimmed);
			} catch {
				setLiveTitle(savedTitleRef.current);
			} finally {
				titleSaveInFlightRef.current = false;
			}
		},
		[galleryId, runPersistTask]
	);

	const handlePostStatusChange = useCallback(
		async (slug, label) => {
			if (!galleryId || slug === livePostStatus) {
				return;
			}
			setStatusBusy(true);
			try {
				await runPersistTask(async () => {
					await patchModulaGalleryPost(galleryId, {
						status: slug,
					});
				});
				setLivePostStatus(slug);
				setLivePostStatusLabel(label);
			} catch {
				/* keep previous status; footer shows error from runPersistTask */
			} finally {
				setStatusBusy(false);
			}
		},
		[galleryId, livePostStatus, runPersistTask]
	);
	const docsUrl = config.modulaDocsBaseUrl || '';
	const pluginVersion = config.pluginVersion || '';
	const panelMenuRef = useRef(null);
	const panelSettingsRef = useRef(null);

	const handleCommandPaletteNavigate = useCallback((target) => {
		setActiveCategory(target.categoryName);
		setSidebarMode('settings');
		scrollSettingsEditorTargetIntoView(target, { settleMs: 320 });
	}, []);

	const openCommandPalette = useCallback(() => {
		commandPaletteOpenRef.current = true;
		setCommandPaletteOpen(true);
	}, []);

	const closeCommandPalette = useCallback(() => {
		commandPaletteOpenRef.current = false;
		setCommandPaletteOpen(false);
	}, []);

	useLayoutEffect(() => {
		commandPaletteOpenRef.current = commandPaletteOpen;
	}, [commandPaletteOpen]);

	useEffect(() => {
		const onKey = (e) => {
			if (
				!(e.metaKey || e.ctrlKey) ||
				String(e.key).toLowerCase() !== 'k'
			) {
				return;
			}
			if (commandPaletteOpenRef.current) {
				e.preventDefault();
				e.stopPropagation();
				commandPaletteOpenRef.current = false;
				setCommandPaletteOpen(false);
				return;
			}
			if (!isModulaSettingsCommandPaletteKeyScope(e.target)) {
				return;
			}
			const t = e.target;
			if (
				t instanceof HTMLInputElement ||
				t instanceof HTMLTextAreaElement ||
				t instanceof HTMLSelectElement ||
				(t && /** @type {HTMLElement} */ (t).isContentEditable)
			) {
				return;
			}
			e.preventDefault();
			e.stopPropagation();
			commandPaletteOpenRef.current = true;
			setCommandPaletteOpen(true);
		};
		document.addEventListener('keydown', onKey, true);
		return () => document.removeEventListener('keydown', onKey, true);
	}, []);

	useLayoutEffect(() => {
		const menuEl = panelMenuRef.current;
		const settingsEl = panelSettingsRef.current;
		if (menuEl) {
			menuEl.inert = sidebarMode === 'settings';
		}
		if (settingsEl) {
			settingsEl.inert = sidebarMode === 'menu';
		}
	}, [sidebarMode]);

	useEffect(() => {
		if (sidebarMode === 'menu') {
			return;
		}
		replaceSettingsEditorHash(activeCategory);
	}, [activeCategory, sidebarMode]);

	useEffect(() => {
		if (sidebarMode === 'menu') {
			clearSidebarNestedStack();
		}
	}, [sidebarMode, clearSidebarNestedStack]);

	useEffect(() => {
		const onHashChange = () => {
			const next = getTakeoverStateFromLocationHash(
				SETTINGS_EDITOR_CATEGORIES
			);
			setActiveCategory(next.activeCategory);
			setSidebarMode(next.sidebarMode);
		};
		window.addEventListener('hashchange', onHashChange);
		return () => window.removeEventListener('hashchange', onHashChange);
	}, []);

	/** Sync category-driven auxiliary panel when settings sidebar category changes (chrome reorder keeps the panel). */
	useEffect(() => {
		if (sidebarMode !== 'settings') {
			closePanel();
			return;
		}
		if (auxiliaryRef.current?.openedFrom === 'chrome') {
			return;
		}
		const cat = SETTINGS_EDITOR_CATEGORIES.find(
			(c) => c.name === activeCategory
		);
		const desc = cat?.auxiliaryPanel;
		if (
			desc &&
			typeof desc === 'object' &&
			typeof desc.kind === 'string' &&
			desc.kind !== ''
		) {
			openFromCategory(activeCategory, desc);
		} else if (auxiliaryRef.current?.openedFrom === 'category') {
			closePanel();
		}
	}, [activeCategory, sidebarMode, openFromCategory, closePanel]);

	let previewWrapExtra = '';
	if (previewViewport === 'mobile') {
		previewWrapExtra = ' modula-gallery-takeover__preview-wrap--mobile';
	} else if (previewViewport === 'tablet') {
		previewWrapExtra = ' modula-gallery-takeover__preview-wrap--tablet';
	}

	return (
		<div
			className={`modula-gallery-takeover__shell${
				sidebarMode === 'settings'
					? ' modula-gallery-takeover__shell--sidebar-settings'
					: ''
			}${
				sidebarCollapsed
					? ' modula-gallery-takeover__shell--sidebar-collapsed'
					: ''
			}${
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
				docsUrl={docsUrl}
				onOpenCommandPalette={openCommandPalette}
			/>
			<SettingsCommandPalette
				isOpen={commandPaletteOpen}
				onClose={closeCommandPalette}
				onNavigate={handleCommandPaletteNavigate}
			/>
			<div className="modula-gallery-takeover__workspace">
				<aside
					className={`modula-gallery-takeover__sidebar${
						sidebarCollapsed
							? ' modula-gallery-takeover__sidebar--collapsed'
							: ''
					}`}
					aria-label={__('Settings', 'modula-best-grid-gallery')}
				>
					<div className="modula-gallery-takeover__sidebar-chrome">
						{!sidebarCollapsed ? (
							<div className="modula-gallery-takeover__sidebar-chrome-brand">
								<span className="modula-gallery-takeover__sidebar-brand-name">
									Modula
								</span>
								{pluginVersion ? (
									<span
										className="modula-gallery-takeover__sidebar-version"
										aria-label={sprintf(
											/* translators: %s: plugin version number */
											__(
												'Version %s',
												'modula-best-grid-gallery'
											),
											pluginVersion
										)}
									>
										{pluginVersion}
									</span>
								) : null}
							</div>
						) : null}
						<Button
							type="button"
							variant="tertiary"
							className="modula-gallery-takeover__sidebar-toggle"
							icon={sidebarCollapsed ? chevronRight : chevronLeft}
							aria-expanded={!sidebarCollapsed}
							label={
								sidebarCollapsed
									? __(
											'Expand settings sidebar',
											'modula-best-grid-gallery'
										)
									: __(
											'Collapse settings sidebar',
											'modula-best-grid-gallery'
										)
							}
							onClick={() =>
								setSidebarCollapsed((collapsed) => !collapsed)
							}
						/>
					</div>
					<div
						className="modula-gallery-takeover__sidebar-body"
						hidden={sidebarCollapsed}
					>
						<div className="modula-gallery-takeover__sidebar-body-main">
							<div
								className={`modula-gallery-takeover__sidebar-track${
									sidebarMode === 'settings'
										? ' is-forward'
										: ''
								}`}
							>
								<div
									ref={panelMenuRef}
									className="modula-gallery-takeover__sidebar-panel modula-gallery-takeover__sidebar-panel--menu"
									aria-hidden={sidebarMode === 'settings'}
								>
									<TakeoverSidebarNav
										activeCategory={activeCategory}
										onActiveCategoryChange={
											setActiveCategory
										}
										onSelect={(name) => {
											setActiveCategory(name);
											setSidebarMode('settings');
										}}
									/>
								</div>
								<div
									ref={panelSettingsRef}
									className="modula-gallery-takeover__sidebar-panel modula-gallery-takeover__sidebar-panel--settings"
									aria-hidden={sidebarMode === 'menu'}
								>
									<button
										type="button"
										className="modula-gallery-takeover__sidebar-back"
										onClick={() => {
											clearSidebarNestedStack();
											setSidebarMode('menu');
											clearSettingsEditorHash();
										}}
									>
										<Icon
											icon={chevronLeft}
											size={18}
											aria-hidden="true"
										/>
										<span>
											{__(
												'All settings',
												'modula-best-grid-gallery'
											)}
										</span>
									</button>
									<div className="modula-gallery-takeover__sidebar-settings-inner">
										<CategoryPanelContent
											categoryName={activeCategory}
										/>
									</div>
								</div>
							</div>
						</div>
						<TakeoverSidebarSaveFooter />
					</div>
				</aside>

				<div className="modula-gallery-takeover__canvas">
					{showAuxColumn ? (
						<div
							className="modula-gallery-takeover__aux-panel"
							aria-label={__(
								'Additional tools',
								'modula-best-grid-gallery'
							)}
						>
							<TakeoverAuxiliaryPanelHost galleryId={galleryId} />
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
									<GalleryTakeoverLivePreview
										galleryId={galleryId}
										previewViewport={previewViewport}
										onPreviewViewportChange={
											setPreviewViewport
										}
									/>
								</div>
							</div>
						</main>
					</div>
				</div>
			</div>
		</div>
	);
}
