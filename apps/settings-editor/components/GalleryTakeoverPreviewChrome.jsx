/**
 * Preview workspace chrome: gallery type label, reorder/images panel entry, add images, bulk editor.
 * Takeover: add media uses {@link TakeoverImageUploader} (REST `/wp/v2/media` + Modula add-images), library uses wp.media + REST. No legacy
 * metabox selectors or Backbone radios. Bulk edit button is a placeholder until the bulk React UI is wired.
 */
import { useCallback, useEffect, useRef, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import {
	Button,
	CheckboxControl,
	Modal,
	Notice,
	Spinner,
} from '@wordpress/components';
import {
	Icon,
	chevronDown,
	drawerRight,
	listView,
	plus,
} from '@wordpress/icons';
import { useQueryClient } from '@tanstack/react-query';
import { useGallerySettingsFormBundle } from '../form/GallerySettingsFormContext';
import { getGalleryBootstrapQueryKey } from '../query/useGalleryBootstrapQuery';
import { getGalleryTypeOptionLabel } from '../data/formSchema';
import { useTakeoverAuxiliaryPanel } from '../context/TakeoverAuxiliaryPanelContext';
import { useTakeoverSaveStatus } from '../context/TakeoverSaveStatusContext';
import { saveMergedGalleryItems } from '../api/galleryUploadApi';
import { stripEditorPageBreaks } from 'gallery-shared/utils/editorPreviewPageBreaks';
import { applyCoreItemsToPreviewStore } from '../utils/previewItemsCommit';
import {
	buildNewContentBlockRow,
	previewCoreItemsToSaveMergedPayload,
	reanchorEmbeddedRowsInMergedList,
} from '../utils/embeddedGalleryItems';
import { getGalleryPreviewReduxStore } from '../utils/previewReduxStoreRef';
import { getModulaSettingsEditorConfig } from '../config/modulaSettingsEditorConfig';
import { getTakeoverPreviewLibraryAttachmentIds } from '../utils/getTakeoverPreviewLibraryAttachmentIds';
import { openTakeoverMediaLibrary } from '../utils/openTakeoverMediaLibrary';
import {
	getAddNewMenuDefinition,
	getAddNewRowActionable,
	getAddNewRowDisabledBadge,
	getTakeoverAddNewMenuDefinition,
	triggerAddNewRow,
} from '../utils/takeoverAddNewMenuModel';
import FolderImportModal from './FolderImportModal';
import TakeoverImageUploader from './TakeoverImageUploader';
import TakeoverZipImporter from './TakeoverZipImporter';
import PreviewGalleryTypeDropdown from './PreviewGalleryTypeDropdown';
import PreviewViewportDropdown from './PreviewViewportDropdown';

function openBulkEditor() {
	// Bulk editing will live in the settings-editor app; keep the control for layout only.
}

/**
 * @param {{ onReactFolder?: () => void, onReactZip?: () => void, onTakeoverOpenUpload?: () => void, galleryId?: number, uploadPosition?: string, onLibraryAdded?: () => void, onLibraryError?: (msg: string) => void, runPersistTask?: (fn: () => void | Promise<void>) => Promise<void> }} props
 */
function PreviewAddNewSplit({
	onReactFolder,
	onReactZip,
	onTakeoverOpenUpload,
	galleryId = 0,
	uploadPosition = 'end',
	onLibraryAdded,
	onLibraryError,
	runPersistTask,
}) {
	const [menuOpen, setMenuOpen] = useState(false);
	const wrapRef = useRef(null);

	const closeMenu = () => setMenuOpen(false);

	const openUpload = () => {
		onTakeoverOpenUpload?.();
	};

	useEffect(() => {
		if (!menuOpen) {
			return undefined;
		}
		const onDoc = (e) => {
			const el = wrapRef.current;
			if (el && e.target instanceof Node && !el.contains(e.target)) {
				setMenuOpen(false);
			}
		};
		const onKey = (e) => {
			if (e.key === 'Escape') {
				setMenuOpen(false);
			}
		};
		document.addEventListener('mousedown', onDoc, true);
		document.addEventListener('keydown', onKey);
		return () => {
			document.removeEventListener('mousedown', onDoc, true);
			document.removeEventListener('keydown', onKey);
		};
	}, [menuOpen]);

	const editor = getModulaSettingsEditorConfig();
	const rows = editor.takeover
		? getTakeoverAddNewMenuDefinition()
		: getAddNewMenuDefinition().filter(
				(row) => row.reactFlow !== 'content-block' || editor.takeover
			);

	return (
		<div
			ref={wrapRef}
			className="modula-gallery-takeover__preview-add-split"
		>
			<div className="modula-gallery-takeover__preview-add-split-inner">
				<button
					type="button"
					className="modula-gallery-takeover__preview-add-split-main"
					onClick={openUpload}
				>
					<Icon icon={plus} size={18} />
					<span>{__('Add New', 'modula-best-grid-gallery')}</span>
				</button>
				<button
					type="button"
					className="modula-gallery-takeover__preview-add-split-caret"
					aria-expanded={menuOpen}
					aria-haspopup="menu"
					onClick={() => setMenuOpen((o) => !o)}
				>
					<Icon icon={chevronDown} size={18} />
					<span className="screen-reader-text">
						{__('Open add media menu', 'modula-best-grid-gallery')}
					</span>
				</button>
			</div>
			{menuOpen ? (
				<ul
					className="modula-gallery-takeover__preview-add-menu"
					role="menu"
				>
					{rows.map((row) => {
						const actionable = getAddNewRowActionable(row, editor);
						const badge = getAddNewRowDisabledBadge(row, editor);
						const ariaHint =
							!actionable && badge
								? sprintf(
										/* translators: 1: action label, 2: requirement note */
										__(
											'%1$s — %2$s',
											'modula-best-grid-gallery'
										),
										row.label,
										badge.hint
									)
								: undefined;
						return (
							<li
								key={row.id}
								className="modula-gallery-takeover__preview-add-menu-item"
								role="none"
							>
								<button
									type="button"
									className={
										actionable
											? 'modula-gallery-takeover__preview-add-menu-btn'
											: 'modula-gallery-takeover__preview-add-menu-btn is-disabled'
									}
									role="menuitem"
									disabled={!actionable}
									aria-label={ariaHint}
									title={
										badge && !actionable
											? badge.hint
											: undefined
									}
									onClick={() => {
										if (!actionable) {
											return;
										}
										if (
											editor.takeover &&
											row.takeoverPlaceholder
										) {
											closeMenu();
											return;
										}
										if (
											editor.takeover &&
											row.reactFlow === 'folder'
										) {
											onReactFolder?.();
											closeMenu();
											return;
										}
										if (
											editor.takeover &&
											row.reactFlow === 'zip'
										) {
											onReactZip?.();
											closeMenu();
											return;
										}
										if (
											editor.takeover &&
											row.id === 'upload' &&
											galleryId &&
											typeof onTakeoverOpenUpload ===
												'function'
										) {
											closeMenu();
											onTakeoverOpenUpload();
											return;
										}
										if (
											editor.takeover &&
											row.id === 'library' &&
											galleryId
										) {
											closeMenu();
											openTakeoverMediaLibrary({
												galleryId,
												uploadPosition,
												runPersistTask,
												existingAttachmentIds:
													getTakeoverPreviewLibraryAttachmentIds(),
												onSuccess: () =>
													onLibraryAdded?.(),
												onError: (msg) =>
													onLibraryError?.(msg),
											});
											return;
										}
										if (
											editor.takeover &&
											row.reactFlow === 'content-block' &&
											galleryId
										) {
											closeMenu();
											const st =
												getGalleryPreviewReduxStore();
											if (!st) {
												return;
											}
											const core = stripEditorPageBreaks(
												st.getState().items.items
											);
											const insertStart =
												uploadPosition === 'start';
											const newRow =
												buildNewContentBlockRow(core, {
													position: insertStart
														? 'start'
														: 'end',
												});
											const next = insertStart
												? [newRow, ...core]
												: [...core, newRow];
											const reanchored =
												reanchorEmbeddedRowsInMergedList(
													next
												);
											void runPersistTask(async () => {
												await saveMergedGalleryItems(
													galleryId,
													previewCoreItemsToSaveMergedPayload(
														reanchored
													)
												);
											})
												.then(() => {
													applyCoreItemsToPreviewStore(
														st,
														reanchored
													);
													onLibraryAdded?.();
												})
												.catch(() => {
													/* save status */
												});
											return;
										}
										if (!editor.takeover) {
											triggerAddNewRow(row);
										}
										closeMenu();
									}}
								>
									<span className="modula-gallery-takeover__preview-add-menu-row">
										<span
											className="modula-gallery-takeover__preview-add-menu-icon"
											aria-hidden="true"
										>
											<Icon icon={row.icon} size={20} />
										</span>
										<span className="modula-gallery-takeover__preview-add-menu-label-wrap">
											<span className="modula-gallery-takeover__preview-add-menu-label">
												{row.label}
											</span>
											{badge ? (
												<span
													className={`modula-gallery-takeover__preview-add-menu-badge is-${badge.variant}`}
													aria-hidden="true"
												>
													{badge.text}
												</span>
											) : null}
										</span>
									</span>
								</button>
							</li>
						);
					})}
				</ul>
			) : null}
		</div>
	);
}

/**
 * @param {{
 *   galleryType?: string,
 *   galleryId?: number,
 *   previewViewport?: 'desktop'|'tablet'|'mobile',
 *   onPreviewViewportChange?: (v: 'desktop'|'tablet'|'mobile') => void,
 * }} props
 */
export default function GalleryTakeoverPreviewChrome({
	galleryType = '',
	galleryId = 0,
	previewViewport = 'desktop',
	onPreviewViewportChange,
}) {
	const { form } = useGallerySettingsFormBundle();
	const { runPersistTask } = useTakeoverSaveStatus();
	const { openFromChrome } = useTakeoverAuxiliaryPanel();
	const queryClient = useQueryClient();
	const editor = getModulaSettingsEditorConfig();
	const [folderModalOpen, setFolderModalOpen] = useState(false);
	const [zipModalOpen, setZipModalOpen] = useState(false);
	const [zipStatus, setZipStatus] = useState('');
	const [zipError, setZipError] = useState('');
	const [mediaLibraryError, setMediaLibraryError] = useState('');
	const [zipDeleteAfter, setZipDeleteAfter] = useState(true);
	const [pluploadBusy, setPluploadBusy] = useState(false);
	const zipImporterRef = useRef(null);
	const imageImporterRef = useRef(null);

	const invalidateBootstrap = useCallback(() => {
		if (galleryId) {
			queryClient.invalidateQueries({
				queryKey: getGalleryBootstrapQueryKey(galleryId),
			});
		}
	}, [galleryId, queryClient]);

	const galleryTypeLabel = galleryType
		? getGalleryTypeOptionLabel(galleryType)
		: '';

	return (
		<form.Subscribe
			selector={(s) =>
				s.values?.general?.uploadPosition === 'start' ? 'start' : 'end'
			}
		>
			{(uploadPosition) => (
				<div className="modula-gallery-takeover__preview-chrome">
					{mediaLibraryError ? (
						<Notice
							className="modula-gallery-takeover__preview-chrome-notice"
							status="error"
							isDismissible
							onRemove={() => setMediaLibraryError('')}
						>
							{mediaLibraryError}
						</Notice>
					) : null}
					{editor.takeover && galleryId ? (
						<TakeoverImageUploader
							ref={imageImporterRef}
							galleryId={galleryId}
							uploadPosition={uploadPosition}
							onBusy={setPluploadBusy}
							onSuccess={() => {
								setMediaLibraryError('');
								invalidateBootstrap();
							}}
							onError={setMediaLibraryError}
						/>
					) : null}
					{editor.takeover && editor.isPro && galleryId ? (
						<>
							<FolderImportModal
								isOpen={folderModalOpen}
								onClose={() => setFolderModalOpen(false)}
								galleryId={galleryId}
								rootPath={editor.folderBrowseRoot || ''}
								uploadPosition={uploadPosition}
								onImported={invalidateBootstrap}
							/>
							<TakeoverZipImporter
								ref={zipImporterRef}
								galleryId={galleryId}
								uploadPosition={uploadPosition}
								deleteAfterUpload={zipDeleteAfter}
								onBusy={() => {}}
								onStatus={setZipStatus}
								onSuccess={() => {
									invalidateBootstrap();
									setZipModalOpen(false);
									setZipStatus('');
									setZipError('');
								}}
								onError={(msg) => {
									setZipError(msg);
								}}
							/>
							{zipModalOpen ? (
								<Modal
									className="modula-zip-import-modal"
									title={__(
										'Import from ZIP',
										'modula-best-grid-gallery'
									)}
									onRequestClose={() =>
										setZipModalOpen(false)
									}
									isDismissible
								>
									<p className="modula-zip-import-modal__hint">
										{__(
											'Upload a .zip archive containing images. Existing Modula ZIP upload rules apply.',
											'modula-best-grid-gallery'
										)}
									</p>
									<CheckboxControl
										__nextHasNoMarginBottom
										label={__(
											'Delete source files from the server after import',
											'modula-best-grid-gallery'
										)}
										checked={zipDeleteAfter}
										onChange={setZipDeleteAfter}
									/>
									{zipError ? (
										<Notice
											status="error"
											isDismissible={false}
										>
											{zipError}
										</Notice>
									) : null}
									{zipStatus ? (
										<p className="modula-zip-import-modal__status">
											{zipStatus}
										</p>
									) : null}
									<div className="modula-zip-import-modal__actions">
										<Button
											variant="primary"
											onClick={() => {
												setZipError('');
												setZipStatus('');
												zipImporterRef.current?.openFileDialog();
											}}
										>
											{__(
												'Choose ZIP file…',
												'modula-best-grid-gallery'
											)}
										</Button>
										<Button
											variant="tertiary"
											onClick={() =>
												setZipModalOpen(false)
											}
										>
											{__(
												'Close',
												'modula-best-grid-gallery'
											)}
										</Button>
									</div>
								</Modal>
							) : null}
						</>
					) : null}

					<div className="modula-gallery-takeover__preview-chrome-main">
						<div className="modula-gallery-takeover__preview-chrome-left">
							<PreviewGalleryTypeDropdown
								fallbackLabel={galleryTypeLabel}
							/>
							{editor.takeover &&
							typeof onPreviewViewportChange === 'function' ? (
								<PreviewViewportDropdown
									previewViewport={previewViewport}
									onPreviewViewportChange={
										onPreviewViewportChange
									}
								/>
							) : null}
						</div>
					</div>

					<div
						className="modula-gallery-takeover__preview-chrome-center"
						aria-hidden={!(editor.takeover && pluploadBusy)}
					>
						{editor.takeover && pluploadBusy ? (
							<div
								className="modula-gallery-takeover__preview-chrome-uploading"
								role="status"
								aria-live="polite"
								aria-atomic="true"
							>
								<Spinner />
								<span>
									{__(
										'Uploading images…',
										'modula-best-grid-gallery'
									)}
								</span>
							</div>
						) : null}
					</div>

					<div className="modula-gallery-takeover__preview-chrome-actions">
						{editor.isPro ? (
							<Button
								type="button"
								variant="secondary"
								className="modula-gallery-takeover__preview-action modula-gallery-takeover__preview-action--ghost"
								icon={<Icon icon={listView} size={18} />}
								iconPosition="left"
								disabled={!galleryId}
								onClick={() => {
									if (!galleryId) {
										return;
									}
									openFromChrome({ kind: 'galleryReorder' });
								}}
							>
								{__(
									'Reorder images',
									'modula-best-grid-gallery'
								)}
							</Button>
						) : null}
						<Button
							type="button"
							variant="secondary"
							className="modula-gallery-takeover__preview-action modula-gallery-takeover__preview-action--ghost"
							icon={<Icon icon={drawerRight} size={18} />}
							iconPosition="left"
							onClick={openBulkEditor}
						>
							{__('Bulk edit', 'modula-best-grid-gallery')}
						</Button>
						<PreviewAddNewSplit
							galleryId={galleryId}
							uploadPosition={uploadPosition}
							runPersistTask={runPersistTask}
							onTakeoverOpenUpload={
								editor.takeover && galleryId
									? () =>
											imageImporterRef.current?.openFileDialog()
									: undefined
							}
							onLibraryAdded={() => {
								setMediaLibraryError('');
								invalidateBootstrap();
							}}
							onLibraryError={setMediaLibraryError}
							onReactFolder={() => setFolderModalOpen(true)}
							onReactZip={() => {
								setZipError('');
								setZipStatus('');
								setZipModalOpen(true);
							}}
						/>
					</div>
				</div>
			)}
		</form.Subscribe>
	);
}
