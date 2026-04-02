/**
 * Preview workspace chrome: insert position + add images + bulk editor.
 * Bridges v2 form state with legacy CPT scripts (upload position radios, #modula-wp-gallery, bulk buttons).
 */
import {
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { Button, CheckboxControl, Modal, Notice } from '@wordpress/components';
import { Icon, chevronDown, drawerRight, plus } from '@wordpress/icons';
import { useQueryClient } from '@tanstack/react-query';
import { useGallerySettingsFormBundle } from '../form/GallerySettingsFormContext';
import { gateLockHint, resolveProGateLock } from '../logic/proGateLock';
import { getGalleryBootstrapQueryKey } from '../query/useGalleryBootstrapQuery';
import { useTakeoverSaveStatus } from '../context/TakeoverSaveStatusContext';
import { galleryUploadPost } from '../api/galleryUploadApi';
import { getModulaSettingsEditorConfig } from '../config/modulaSettingsEditorConfig';
import FolderImportModal from './FolderImportModal';
import TakeoverZipImporter from './TakeoverZipImporter';

const UPLOAD_FIELD = 'general.uploadPosition';

const EXT_VIDEO = 'modula-video';
const EXT_CONTENT_GALLERIES = 'modula-content-galleries';
const EXT_INSTAGRAM = 'modula-instagram';

/**
 * Settings editor bootstrap from PHP (`wp_localize_script`).
 */
function getEditor() {
	return getModulaSettingsEditorConfig();
}

/**
 * @param {string[]} selectors
 * @return {HTMLElement|null} First matching element in document order, or null.
 */
function firstPresent(selectors) {
	if (typeof document === 'undefined') {
		return null;
	}
	for (const sel of selectors) {
		const el = document.querySelector(sel);
		if (el instanceof HTMLElement) {
			return el;
		}
	}
	return null;
}

/**
 * Keep classic Backbone uploader in sync (reads `modula-settings[upload_position]` radios).
 *
 * @param {string} value
 */
function syncLegacyUploadPositionRadios(value) {
	if (typeof document === 'undefined') {
		return;
	}
	document
		.querySelectorAll('input[name="modula-settings[upload_position]"]')
		.forEach((input) => {
			if (input instanceof HTMLInputElement) {
				input.checked = input.value === value;
			}
		});
}

function openBulkEditor() {
	if (typeof document === 'undefined') {
		return;
	}
	const proBtn = document.querySelector(
		'#modula-pro-bulk-editor .modula-pro-bulk-editor-button'
	);
	const liteBtn = document.querySelector(
		'#modula-pro-bulk-editor-upsell .modula-pro-bulk-editor-button'
	);
	let btn = null;
	if (proBtn instanceof HTMLElement) {
		btn = proBtn;
	} else if (liteBtn instanceof HTMLElement) {
		btn = liteBtn;
	}
	btn?.click();
}

/**
 * Legacy “Add New” menu rows (same targets as `#modula_gallery_add_action` list items).
 * Order matches the classic admin dropdown the editor replaces in the takeover chrome.
 */
function getAddNewMenuDefinition() {
	return [
		{
			id: 'upload',
			label: __('Upload', 'modula-best-grid-gallery'),
			selectors: ['#modula-uploader-browser'],
		},
		{
			id: 'library',
			label: __('From Library', 'modula-best-grid-gallery'),
			selectors: ['#modula-wp-gallery'],
		},
		{
			id: 'video',
			label: __('Video', 'modula-best-grid-gallery'),
			extensionSlug: EXT_VIDEO,
			selectors: ['#modula-video-insert-template'],
			fallbackSelectors: ['#modula-video-upsell'],
		},
		{
			id: 'playlist',
			label: __('Video Playlist', 'modula-best-grid-gallery'),
			extensionSlug: EXT_VIDEO,
			selectors: ['#modula-playlist-insert-template'],
			fallbackSelectors: ['#modula-video-playlist-upsell'],
		},
		{
			id: 'content-galleries',
			label: __('Content Galleries', 'modula-best-grid-gallery'),
			extensionSlug: EXT_CONTENT_GALLERIES,
			selectors: ['#modula-content-galleries'],
			fallbackSelectors: ['#modula-content-galleries-upsell'],
		},
		{
			id: 'instagram',
			label: __('Connect Instagram', 'modula-best-grid-gallery'),
			extensionSlug: EXT_INSTAGRAM,
			selectors: [
				'#modula-instagram-connector',
				'.modula-not-connected a',
			],
			fallbackSelectors: ['#modula-instagram-upsell'],
		},
		{
			id: 'folder',
			label: __('From Folder', 'modula-best-grid-gallery'),
			requiresProOnly: true,
			reactFlow: 'folder',
			selectors: ['#modula-uploader-folder-browser'],
		},
		{
			id: 'zip',
			label: __('From ZIP', 'modula-best-grid-gallery'),
			requiresProOnly: true,
			reactFlow: 'zip',
			selectors: ['#modula-upload-zip-browser'],
		},
	];
}

/**
 * @param {ReturnType<typeof getAddNewMenuDefinition>[number]} row
 * @param {Record<string, unknown>}                            editor
 */
function getAddNewRowActionable(row, editor) {
	const pro = Boolean(editor.isPro);
	if (editor.takeover && row.reactFlow) {
		if (!pro) {
			return false;
		}
		if (row.reactFlow === 'folder') {
			return Boolean(editor.folderBrowseRoot);
		}
		if (row.reactFlow === 'zip') {
			return Boolean(
				typeof window !== 'undefined' &&
					window.wp?.Uploader &&
					window.jQuery
			);
		}
	}
	// Takeover: preview is React/bootstrap only — legacy #modula-wp-gallery + Backbone
	// do not update the live preview; use REST add-images instead.
	if (editor.takeover && row.id === 'library') {
		return (
			Number(editor.galleryId) > 0 &&
			typeof window !== 'undefined' &&
			Boolean(window.wp?.media)
		);
	}
	const allSelectors = [
		...(row.selectors || []),
		...(row.fallbackSelectors || []),
	];
	if (row.requiresProOnly) {
		if (!pro) {
			return false;
		}
		return firstPresent(row.selectors) !== null;
	}
	if (row.extensionSlug) {
		const { allowed } = resolveProGateLock(
			{ kind: 'requiresExtension', extensionSlug: row.extensionSlug },
			editor
		);
		if (allowed) {
			return firstPresent(row.selectors) !== null;
		}
		return firstPresent(allSelectors) !== null;
	}
	return firstPresent(row.selectors) !== null;
}

/**
 * Compact badge next to the label (full explanation in `title` / aria-label).
 *
 * @param {'needs_pro'|'needs_plan_upgrade'|'needs_enable'|undefined} reason
 * @return {{ text: string, variant: 'pro'|'plan'|'extension'|'muted' }} Localized pill text and CSS variant class.
 */
function addNewMenuBadgeDisplay(reason) {
	switch (reason) {
		case 'needs_pro':
			return {
				text: __('Pro', 'modula-best-grid-gallery'),
				variant: 'pro',
			};
		case 'needs_plan_upgrade':
			return {
				text: __('Upgrade plan', 'modula-best-grid-gallery'),
				variant: 'plan',
			};
		case 'needs_enable':
			return {
				text: __('Enable extension', 'modula-best-grid-gallery'),
				variant: 'extension',
			};
		default:
			return { text: '…', variant: 'muted' };
	}
}

/**
 * @param {ReturnType<typeof getAddNewMenuDefinition>[number]} row
 * @param {Record<string, unknown>}                            editor
 * @return {{ text: string, variant: 'pro'|'plan'|'extension'|'muted', hint: string } | null} Badge when the row is unusable; null if enabled or no UI hint.
 */
function getAddNewRowDisabledBadge(row, editor) {
	if (getAddNewRowActionable(row, editor)) {
		return null;
	}
	const pro = Boolean(editor.isPro);
	if (editor.takeover && row.reactFlow === 'folder' && pro) {
		if (!editor.folderBrowseRoot) {
			return {
				text: __('Unavailable', 'modula-best-grid-gallery'),
				variant: 'muted',
				hint: __(
					'The server uploads directory could not be resolved.',
					'modula-best-grid-gallery'
				),
			};
		}
	}
	if (
		editor.takeover &&
		row.reactFlow === 'zip' &&
		pro &&
		!(typeof window !== 'undefined' && window.wp?.Uploader && window.jQuery)
	) {
		return {
			text: __('Unavailable', 'modula-best-grid-gallery'),
			variant: 'muted',
			hint: __(
				'WordPress media uploader is not available on this screen.',
				'modula-best-grid-gallery'
			),
		};
	}
	if (editor.takeover && row.id === 'library') {
		if (!Number(editor.galleryId)) {
			return {
				text: __('Unavailable', 'modula-best-grid-gallery'),
				variant: 'muted',
				hint: __(
					'Save the gallery before adding images from the library.',
					'modula-best-grid-gallery'
				),
			};
		}
		if (!(typeof window !== 'undefined' && window.wp?.media)) {
			return {
				text: __('Unavailable', 'modula-best-grid-gallery'),
				variant: 'muted',
				hint: __(
					'WordPress media library is not available on this screen.',
					'modula-best-grid-gallery'
				),
			};
		}
	}
	if (row.requiresProOnly && !pro) {
		const d = addNewMenuBadgeDisplay('needs_pro');
		return {
			text: d.text,
			variant: d.variant,
			hint: gateLockHint('needs_pro'),
		};
	}
	if (row.requiresProOnly && pro && !firstPresent(row.selectors)) {
		return null;
	}
	if (row.extensionSlug) {
		const { allowed, reason } = resolveProGateLock(
			{ kind: 'requiresExtension', extensionSlug: row.extensionSlug },
			editor
		);
		if (allowed) {
			return null;
		}
		const allSelectors = [
			...(row.selectors || []),
			...(row.fallbackSelectors || []),
		];
		if (firstPresent(allSelectors)) {
			return null;
		}
		if (!reason) {
			return null;
		}
		const d = addNewMenuBadgeDisplay(reason);
		return {
			text: d.text,
			variant: d.variant,
			hint: gateLockHint(reason),
		};
	}
	return null;
}

/**
 * Open core media modal, then persist attachments via REST so the v2 preview refreshes.
 *
 * @param {{
 *   galleryId: number,
 *   uploadPosition: string,
 *   onSuccess?: () => void,
 *   onError?: (msg: string) => void,
 *   runPersistTask?: (fn: () => void | Promise<void>) => Promise<void>,
 * }} opts
 */
function openTakeoverMediaLibrary({
	galleryId,
	uploadPosition,
	onSuccess,
	onError,
	runPersistTask,
}) {
	if (typeof window === 'undefined' || !window.wp?.media) {
		onError?.(
			__(
				'WordPress media library is not available.',
				'modula-best-grid-gallery'
			)
		);
		return;
	}
	const pos = uploadPosition === 'start' ? 'start' : 'end';
	const persist =
		typeof runPersistTask === 'function'
			? runPersistTask
			: async (fn) => {
					await fn();
				};
	const frame = window.wp.media({
		title: __(
			'Add images from the Media Library',
			'modula-best-grid-gallery'
		),
		button: {
			text: __('Add to gallery', 'modula-best-grid-gallery'),
		},
		multiple: true,
		library: { type: 'image' },
	});
	frame.on('select', () => {
		const selection = frame.state().get('selection');
		const ids = [];
		selection.each((attachment) => {
			const id = attachment.get('id');
			if (id) {
				ids.push(id);
			}
		});
		if (!ids.length) {
			return;
		}
		void persist(async () => {
			await galleryUploadPost(galleryId, 'add-images', {
				ids,
				upload_position: pos,
			});
		})
			.then(() => {
				onSuccess?.();
			})
			.catch((err) => {
				const msg = err?.message || err?.data?.message || String(err);
				onError?.(msg);
			});
	});
	frame.open();
}

/**
 * @param {ReturnType<typeof getAddNewMenuDefinition>[number]} row
 */
function triggerAddNewRow(row) {
	const editor = getEditor();
	const allSelectors = [
		...(row.selectors || []),
		...(row.fallbackSelectors || []),
	];
	let target = null;
	if (row.requiresProOnly) {
		if (!editor.isPro) {
			return;
		}
		target = firstPresent(row.selectors);
	} else if (row.extensionSlug) {
		const { allowed } = resolveProGateLock(
			{ kind: 'requiresExtension', extensionSlug: row.extensionSlug },
			editor
		);
		if (allowed) {
			target = firstPresent(row.selectors);
		}
		if (!target) {
			target = firstPresent(allSelectors);
		}
	} else {
		target = firstPresent(row.selectors);
	}
	target?.click();
}

/**
 * @param {{ onReactFolder?: () => void, onReactZip?: () => void, galleryId?: number, uploadPosition?: string, onLibraryAdded?: () => void, onLibraryError?: (msg: string) => void, runPersistTask?: (fn: () => void | Promise<void>) => Promise<void> }} props
 */
function PreviewAddNewSplit({
	onReactFolder,
	onReactZip,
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
		firstPresent(['#modula-uploader-browser'])?.click();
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

	const editor = getEditor();
	const rows = getAddNewMenuDefinition();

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
											row.id === 'library' &&
											galleryId
										) {
											closeMenu();
											openTakeoverMediaLibrary({
												galleryId,
												uploadPosition,
												runPersistTask,
												onSuccess: () =>
													onLibraryAdded?.(),
												onError: (msg) =>
													onLibraryError?.(msg),
											});
											return;
										}
										triggerAddNewRow(row);
										closeMenu();
									}}
								>
									<span className="modula-gallery-takeover__preview-add-menu-row">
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
 * @param {{ value: string, onChange: (v: string) => void }} props
 */
function PreviewUploadPositionSegment({ value, onChange }) {
	const v = value || 'end';

	useLayoutEffect(() => {
		syncLegacyUploadPositionRadios(v);
	}, [v]);

	const setPos = (next) => {
		onChange(next);
		syncLegacyUploadPositionRadios(next);
	};

	return (
		<div
			className="modula-gallery-takeover__preview-insert"
			role="group"
			aria-label={__(
				'Where to add new images in the gallery list',
				'modula-best-grid-gallery'
			)}
		>
			<span className="modula-gallery-takeover__preview-insert-label">
				{__('New images', 'modula-best-grid-gallery')}
			</span>
			<div className="modula-gallery-takeover__preview-segment">
				<button
					type="button"
					className={
						v === 'start'
							? 'modula-gallery-takeover__preview-segment-btn is-active'
							: 'modula-gallery-takeover__preview-segment-btn'
					}
					aria-pressed={v === 'start'}
					onClick={() => setPos('start')}
				>
					{__('Start', 'modula-best-grid-gallery')}
				</button>
				<button
					type="button"
					className={
						v === 'end'
							? 'modula-gallery-takeover__preview-segment-btn is-active'
							: 'modula-gallery-takeover__preview-segment-btn'
					}
					aria-pressed={v === 'end'}
					onClick={() => setPos('end')}
				>
					{__('End', 'modula-best-grid-gallery')}
				</button>
			</div>
		</div>
	);
}

/**
 * @param {{ galleryType?: string, galleryId?: number }} props
 */
export default function GalleryTakeoverPreviewChrome({
	galleryType = '',
	galleryId = 0,
}) {
	const { form } = useGallerySettingsFormBundle();
	const { runPersistTask } = useTakeoverSaveStatus();
	const queryClient = useQueryClient();
	const editor = getEditor();
	const [folderModalOpen, setFolderModalOpen] = useState(false);
	const [zipModalOpen, setZipModalOpen] = useState(false);
	const [zipStatus, setZipStatus] = useState('');
	const [zipError, setZipError] = useState('');
	const [mediaLibraryError, setMediaLibraryError] = useState('');
	const [zipDeleteAfter, setZipDeleteAfter] = useState(true);
	const zipImporterRef = useRef(null);

	const invalidateBootstrap = () => {
		if (galleryId) {
			queryClient.invalidateQueries({
				queryKey: getGalleryBootstrapQueryKey(galleryId),
			});
		}
	};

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
							<span className="modula-gallery-takeover__preview-chrome-label">
								{__('Preview', 'modula-best-grid-gallery')}
							</span>
							{galleryType ? (
								<span
									className="modula-gallery-takeover__preview-chrome-type"
									title={galleryType}
								>
									{galleryType.replace(/-/g, ' ')}
								</span>
							) : null}
						</div>

						<form.Field name={UPLOAD_FIELD}>
							{(fieldApi) => (
								<PreviewUploadPositionSegment
									value={fieldApi.state.value}
									onChange={(next) =>
										fieldApi.handleChange(next)
									}
								/>
							)}
						</form.Field>
					</div>

					<div className="modula-gallery-takeover__preview-chrome-actions">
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
