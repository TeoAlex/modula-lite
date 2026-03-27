/**
 * Full-screen shell: top bar + sidebar + preview + notices below preview.
 */
import { useLayoutEffect, useRef, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { Button } from '@wordpress/components';
import { Icon, chevronLeft, chevronRight } from '@wordpress/icons';
import { SETTINGS_EDITOR_CATEGORIES } from '../constants/editorStructure';
import { editorSchemaHasAdvancedFields } from '../data/formSchema';
import { useGallerySettingsFormBundle } from '../form/GallerySettingsFormContext';
import CategoryPanelContent from './CategoryPanelContent';
import EditorSaveBar from './EditorSaveBar';
import GalleryPreviewPlaceholder from './GalleryPreviewPlaceholder';
import GalleryTakeoverTopBar from './GalleryTakeoverTopBar';
import TakeoverSidebarNav from './TakeoverSidebarNav';

export default function GalleryTakeoverShell() {
	const [sidebarMode, setSidebarMode] = useState(
		/** @type {'menu' | 'settings'} */ ('menu')
	);
	const [previewViewport, setPreviewViewport] = useState(
		/** @type {'desktop' | 'tablet' | 'mobile'} */ ('desktop')
	);
	const [activeCategory, setActiveCategory] = useState(
		SETTINGS_EDITOR_CATEGORIES[0]?.name ?? 'gallery'
	);
	const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
	const { showAdvanced, setShowAdvanced } = useGallerySettingsFormBundle();
	const showAdvancedToggle = editorSchemaHasAdvancedFields();
	const config = window.modulaSettingsEditor || {};
	const adminUrl = config.adminUrl || '/wp-admin/index.php';
	const postTitle = config.postTitle || '';
	const postStatusLabel = config.postStatusLabel || '';
	const postTypeSingular =
		config.postTypeSingular || __('Gallery', 'modula-best-grid-gallery');
	const docsUrl = config.modulaDocsBaseUrl || '';
	const pluginVersion = config.pluginVersion || '';
	const panelMenuRef = useRef(null);
	const panelSettingsRef = useRef(null);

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
			}`}
		>
			<a
				href="#modula-gallery-takeover-main"
				className="modula-gallery-takeover__skip-link"
			>
				{__('Skip to preview', 'modula-best-grid-gallery')}
			</a>
			<GalleryTakeoverTopBar
				postTitle={postTitle}
				postTypeSingular={postTypeSingular}
				postStatusLabel={postStatusLabel}
				adminUrl={adminUrl}
				docsUrl={docsUrl}
				previewViewport={previewViewport}
				onPreviewViewportChange={setPreviewViewport}
				showAdvancedToggle={showAdvancedToggle}
				showAdvanced={showAdvanced}
				onShowAdvancedChange={setShowAdvanced}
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
						<div
							className={`modula-gallery-takeover__sidebar-track${
								sidebarMode === 'settings' ? ' is-forward' : ''
							}`}
						>
							<div
								ref={panelMenuRef}
								className="modula-gallery-takeover__sidebar-panel modula-gallery-takeover__sidebar-panel--menu"
								aria-hidden={sidebarMode === 'settings'}
							>
								<TakeoverSidebarNav
									activeCategory={activeCategory}
									onActiveCategoryChange={setActiveCategory}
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
									onClick={() => setSidebarMode('menu')}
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
				</aside>

				<main
					id="modula-gallery-takeover-main"
					className="modula-gallery-takeover__main"
					tabIndex={-1}
					aria-labelledby="modula-takeover-topbar-title"
				>
					<div
						className={`modula-gallery-takeover__preview-wrap${
							previewViewport === 'mobile'
								? ' modula-gallery-takeover__preview-wrap--mobile'
								: previewViewport === 'tablet'
									? ' modula-gallery-takeover__preview-wrap--tablet'
									: ''
						}`}
					>
						<GalleryPreviewPlaceholder />
					</div>
					<div
						className="modula-gallery-takeover__preview-actions"
						role="region"
						aria-label={__(
							'Save messages',
							'modula-best-grid-gallery'
						)}
					>
						<EditorSaveBar showPrimaryButton={false} />
					</div>
				</main>
			</div>
		</div>
	);
}
