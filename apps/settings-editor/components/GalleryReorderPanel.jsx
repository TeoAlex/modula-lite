/**
 * FSE-style auxiliary panel: sort mode + new-image position, then manual reorder (Pro takeover).
 */
import {
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { Button, Notice } from '@wordpress/components';
import { Icon, closeSmall, dragHandle, pencil } from '@wordpress/icons';
import {
	DndContext,
	KeyboardSensor,
	PointerSensor,
	closestCenter,
	useSensor,
	useSensors,
} from '@dnd-kit/core';
import {
	SortableContext,
	arrayMove,
	sortableKeyboardCoordinates,
	useSortable,
	verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useQueryClient } from '@tanstack/react-query';
import {
	getGalleryBootstrapQueryKey,
	useGalleryBootstrapQuery,
} from '../query/useGalleryBootstrapQuery';
import {
	galleryApplySortingAndOrder,
	saveMergedGalleryItems,
} from '../api/galleryUploadApi';
import { useTakeoverSaveStatus } from '../context/TakeoverSaveStatusContext';
import { useTakeoverAuxiliaryPanel } from '../context/TakeoverAuxiliaryPanelContext';
import { useGallerySettingsFormBundle } from '../form/GallerySettingsFormContext';
import { gateLockHint } from '../logic/proGateLock';
import { getModulaSettingsEditorConfig } from '../config/modulaSettingsEditorConfig';
import {
	bootstrapRowsForSorting,
	computeSortedAttachmentOrder,
	fetchAttachmentSortFields,
	isGallerySortMode,
} from '../utils/gallerySortingApply';
import { getSortingMenuDefinition } from '../utils/gallerySortingMenuDefinition';
import PreviewUploadPositionSegment, {
	PREVIEW_UPLOAD_POSITION_FIELD,
} from './PreviewUploadPositionSegment';
import ContentBlockEditModal from './ContentBlockEditModal';
import { normalizeGalleryItemLookupString } from 'gallery-shared/utils/editorPreviewPageBreaks';
import {
	isEmbeddedGalleryItemRow,
	previewCoreItemsToSaveMergedPayload,
	reanchorEmbeddedRowsInMergedList,
} from '../utils/embeddedGalleryItems';

/**
 * Vertical reorder list only — ignore horizontal delta so the panel width does not grow.
 *
 * @type {import('@dnd-kit/core').Modifier}
 */
function restrictReorderToVerticalAxis({ transform }) {
	return {
		...transform,
		x: 0,
	};
}

const REORDER_DND_MODIFIERS = [restrictReorderToVerticalAxis];

/**
 * Setup: mirror server row order. Reorder: keep local drag order unless the image set changed.
 *
 * @param {string[]}          prev
 * @param {string[]}          nextKeys
 * @param {'setup'|'reorder'} step
 * @return {string[]} Next key order: server mirror in setup, else prior drag order when the set is unchanged.
 */
function reconcileOrderKeysWithServer(prev, nextKeys, step) {
	if (step === 'setup') {
		return nextKeys;
	}
	if (
		prev.length === nextKeys.length &&
		prev.length > 0 &&
		prev.every((k) => nextKeys.includes(k)) &&
		nextKeys.every((k) => prev.includes(k))
	) {
		return prev;
	}
	return nextKeys;
}

/**
 * @param {{
 *   item: { id: string, label: string, thumb: string, blockBg?: string },
 *   rowIndex: number,
 *   onEditBlock?: () => void,
 *   registerHandleRef?: (id: string, el: Element | null) => void,
 * }} props
 */
function SortableRow({ item, rowIndex, onEditBlock, registerHandleRef }) {
	const {
		attributes,
		listeners,
		setNodeRef,
		transform,
		transition,
		isDragging,
	} = useSortable({ id: item.id });

	const style = {
		transform: CSS.Transform.toString(transform),
		transition,
	};

	return (
		<li
			ref={setNodeRef}
			style={style}
			className={`modula-gallery-takeover__reorder-row${
				isDragging ? ' is-dragging' : ''
			}${item.blockBg ? ' is-embedded-block' : ''}`}
		>
			<div className="modula-gallery-takeover__reorder-thumb-wrap">
				{item.blockBg ? (
					<div
						className="modula-gallery-takeover__reorder-thumb modula-gallery-takeover__reorder-thumb--block"
						style={{ backgroundColor: item.blockBg }}
						aria-hidden
					/>
				) : null}
				{!item.blockBg && item.thumb ? (
					<img
						className="modula-gallery-takeover__reorder-thumb"
						src={item.thumb}
						alt=""
						width={48}
						height={48}
						decoding="async"
						loading="lazy"
					/>
				) : null}
				{!item.blockBg && !item.thumb ? (
					<div className="modula-gallery-takeover__reorder-thumb modula-gallery-takeover__reorder-thumb--placeholder" />
				) : null}
			</div>
			<div className="modula-gallery-takeover__reorder-meta">
				<span className="modula-gallery-takeover__reorder-label">
					{item.label}
				</span>
				<span className="modula-gallery-takeover__reorder-sub">
					{__('Row', 'modula-best-grid-gallery')} {rowIndex + 1}
				</span>
			</div>
			<div className="modula-gallery-takeover__reorder-row-actions">
				{onEditBlock ? (
					<button
						type="button"
						className="modula-gallery-takeover__reorder-edit"
						aria-label={__(
							'Edit content block',
							'modula-best-grid-gallery'
						)}
						onClick={(e) => {
							e.preventDefault();
							e.stopPropagation();
							onEditBlock();
						}}
					>
						<Icon icon={pencil} size={18} />
					</button>
				) : null}
				<button
					type="button"
					className="modula-gallery-takeover__reorder-handle"
					data-modula-reorder-handle={item.id}
					ref={(el) => registerHandleRef?.(item.id, el)}
					aria-label={__(
						'Drag to reorder',
						'modula-best-grid-gallery'
					)}
					{...attributes}
					{...listeners}
				>
					<Icon icon={dragHandle} size={18} />
				</button>
			</div>
		</li>
	);
}

/**
 * @param {{ galleryId: number }} props
 */
function GalleryReorderPanelInner({ galleryId }) {
	const { closePanel } = useTakeoverAuxiliaryPanel();
	const { runPersistTask, errorMessage, clearError } =
		useTakeoverSaveStatus();
	const { form } = useGallerySettingsFormBundle();
	const queryClient = useQueryClient();
	const reorderHandleRefs = useRef(
		/** @type {Map<string, HTMLElement>} */ (new Map())
	);
	const registerReorderHandleRef = useCallback((id, el) => {
		const key = String(id);
		if (el instanceof HTMLElement) {
			reorderHandleRefs.current.set(key, el);
		} else {
			reorderHandleRefs.current.delete(key);
		}
	}, []);
	const focusReorderHandle = useCallback((sortKey) => {
		const el = reorderHandleRefs.current.get(String(sortKey));
		if (el instanceof HTMLElement) {
			el.focus({ preventScroll: true });
		}
	}, []);
	const { data: bootstrap } = useGalleryBootstrapQuery(galleryId);
	const [step, setStep] = useState(
		/** @type {'setup' | 'reorder'} */ ('setup')
	);
	const [reorderBlockEdit, setReorderBlockEdit] = useState(
		/** @type {Record<string, unknown> | null} */ (null)
	);

	const editor = getModulaSettingsEditorConfig();
	const pro = Boolean(editor.isPro);

	const rawMode = bootstrap?.metadata?.gallerySorting;
	const currentMode = isGallerySortMode(rawMode) ? rawMode : 'manual';

	const rows = useMemo(() => {
		const items = Array.isArray(bootstrap?.items) ? bootstrap.items : [];
		const list = [];
		let n = 0;
		for (const row of items) {
			if (!row || row.editorPageBreak) {
				continue;
			}
			if (isEmbeddedGalleryItemRow(row)) {
				const eid = String(row.embeddedId || row.id || '');
				if (!eid) {
					continue;
				}
				const kind = row.itemKind;
				let label =
					kind === 'shortcode'
						? __('Shortcode', 'modula-best-grid-gallery')
						: __('Content block', 'modula-best-grid-gallery');
				const t = typeof row.title === 'string' ? row.title.trim() : '';
				if (t) {
					label = `${label}: ${t}`;
				}
				let blockBg = '';
				if (kind === 'content_block') {
					const c =
						typeof row.blockBackgroundColor === 'string'
							? row.blockBackgroundColor.trim()
							: '';
					blockBg = c || '#ffd43b';
				}
				list.push({
					sortKey: `emb-${eid}`,
					rowType: kind,
					attachmentId: 0,
					label,
					thumb: '',
					blockBg,
					rawRow: { ...row },
					modulaRowIndex: -1,
				});
				n++;
				continue;
			}
			const idNum =
				row.id === null || row.id === undefined ? 0 : Number(row.id);
			if (!idNum) {
				continue;
			}
			const stable =
				typeof row.modulaRowIndex === 'number' &&
				row.modulaRowIndex >= 0
					? row.modulaRowIndex
					: n;
			let url = '';
			if (typeof row.full === 'string' && row.full) {
				url = row.full;
			} else if (typeof row.url === 'string') {
				url = row.url;
			}

			const title =
				typeof row.title === 'string' && row.title.trim()
					? row.title.trim()
					: sprintf(
							/* translators: %d: WordPress attachment ID */
							__('Image %d', 'modula-best-grid-gallery'),
							idNum
						);
			list.push({
				sortKey: `img-${stable}-${idNum}-${n}`,
				rowType: 'image',
				attachmentId: idNum,
				label: title,
				thumb: pickThumb(url, row),
				blockBg: '',
				rawRow: { ...row },
				modulaRowIndex: stable,
			});
			n++;
		}
		return list;
	}, [bootstrap]);

	const [orderKeys, setOrderKeys] = useState(() =>
		rows.map((r) => r.sortKey)
	);

	useEffect(() => {
		const nextKeys = rows.map((r) => r.sortKey);
		setOrderKeys((prev) =>
			reconcileOrderKeysWithServer(prev, nextKeys, step)
		);
	}, [rows, step]);

	const keyToRow = useMemo(() => {
		const m = new Map();
		for (const r of rows) {
			m.set(r.sortKey, r);
		}
		return m;
	}, [rows]);

	const sensors = useSensors(
		useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
		useSensor(KeyboardSensor, {
			coordinateGetter: sortableKeyboardCoordinates,
		})
	);

	const orderedRows = useMemo(
		() => orderKeys.map((k) => keyToRow.get(k)).filter(Boolean),
		[orderKeys, keyToRow]
	);

	const onDragEnd = useCallback(
		(event) => {
			const { active, over } = event;
			if (!over || active.id === over.id) {
				return;
			}
			const activeKey = String(active.id);
			const overKey = String(over.id);
			setOrderKeys((keys) => {
				const oldIndex = keys.indexOf(activeKey);
				const newIndex = keys.indexOf(overKey);
				if (oldIndex < 0 || newIndex < 0) {
					return keys;
				}
				return arrayMove(keys, oldIndex, newIndex);
			});
			/* Restore focus to the moved row handle after React commits (a11y). */
			window.requestAnimationFrame(() => {
				window.requestAnimationFrame(() => {
					focusReorderHandle(activeKey);
				});
			});
		},
		[focusReorderHandle]
	);

	const invalidateBootstrap = useCallback(() => {
		if (galleryId) {
			queryClient.invalidateQueries({
				queryKey: getGalleryBootstrapQueryKey(galleryId),
			});
		}
	}, [galleryId, queryClient]);

	const handleSaveReorderBlock = useCallback(
		async (fields) => {
			if (!reorderBlockEdit || !galleryId) {
				return;
			}
			const eidNorm = normalizeGalleryItemLookupString(
				reorderBlockEdit.embeddedId || reorderBlockEdit.id
			);
			if (!eidNorm) {
				return;
			}
			const merged = orderKeys
				.map((k) => {
					const entry = keyToRow.get(k);
					if (!entry?.rawRow) {
						return null;
					}
					if (
						normalizeGalleryItemLookupString(
							entry.rawRow.embeddedId || entry.rawRow.id
						) === eidNorm
					) {
						return { ...entry.rawRow, ...fields };
					}
					return { ...entry.rawRow };
				})
				.filter(Boolean);
			const reanchored = reanchorEmbeddedRowsInMergedList(merged);
			await runPersistTask(async () => {
				await saveMergedGalleryItems(
					galleryId,
					previewCoreItemsToSaveMergedPayload(reanchored)
				);
			});
			invalidateBootstrap();
		},
		[
			reorderBlockEdit,
			galleryId,
			orderKeys,
			keyToRow,
			runPersistTask,
			invalidateBootstrap,
		]
	);

	const applySortMode = useCallback(
		async (mode) => {
			if (!galleryId || !isGallerySortMode(mode)) {
				return;
			}
			await runPersistTask(async () => {
				if (mode === 'manual') {
					await galleryApplySortingAndOrder(galleryId, {
						sorting: 'manual',
					});
					return;
				}
				const data = queryClient.getQueryData(
					getGalleryBootstrapQueryKey(galleryId)
				);
				const imageRows = bootstrapRowsForSorting(data?.items);
				const ids = imageRows.map((r) => r.id);
				const media = await fetchAttachmentSortFields(ids);
				const order = computeSortedAttachmentOrder(
					imageRows,
					mode,
					media
				);
				await galleryApplySortingAndOrder(galleryId, {
					sorting: mode,
					order,
				});
			});
			invalidateBootstrap();
		},
		[galleryId, invalidateBootstrap, queryClient, runPersistTask]
	);

	const handleSortOptionClick = useCallback(
		(rowId) => {
			if (!pro || !galleryId) {
				return;
			}
			if (rowId === 'manual') {
				void applySortMode('manual')
					.then(() => setStep('reorder'))
					.catch(() => {
						/* Error: Notice + save status */
					});
				return;
			}
			if (!isGallerySortMode(rowId)) {
				return;
			}
			void applySortMode(rowId).catch(() => {
				/* Error: Notice + save status */
			});
		},
		[applySortMode, galleryId, pro]
	);

	const sortRows = getSortingMenuDefinition();

	if (step === 'setup') {
		return (
			<div className="modula-gallery-takeover__reorder-panel modula-gallery-takeover__reorder-panel--setup">
				<header className="modula-gallery-takeover__reorder-head">
					<div className="modula-gallery-takeover__reorder-head-text">
						<h2 className="modula-gallery-takeover__reorder-title">
							{__('Sort & order', 'modula-best-grid-gallery')}
						</h2>
						<p className="modula-gallery-takeover__reorder-hint">
							{__(
								'Choose where new images are inserted and how the gallery is sorted.',
								'modula-best-grid-gallery'
							)}
						</p>
					</div>
					<Button
						type="button"
						variant="tertiary"
						className="modula-gallery-takeover__reorder-head-close"
						icon={closeSmall}
						aria-label={__(
							'Close panel',
							'modula-best-grid-gallery'
						)}
						onClick={() => closePanel()}
					/>
				</header>
				{errorMessage ? (
					<Notice
						className="modula-gallery-takeover__reorder-notice"
						status="error"
						isDismissible
						onRemove={clearError}
					>
						{errorMessage}
					</Notice>
				) : null}
				<div className="modula-gallery-takeover__reorder-body modula-gallery-takeover__reorder-body--setup">
					<section className="modula-gallery-takeover__reorder-setup-block">
						<h3 className="modula-gallery-takeover__reorder-setup-title">
							{__('New images', 'modula-best-grid-gallery')}
						</h3>
						<form.Field name={PREVIEW_UPLOAD_POSITION_FIELD}>
							{(fieldApi) => (
								<PreviewUploadPositionSegment
									value={fieldApi.state.value}
									onChange={(v) => fieldApi.handleChange(v)}
								/>
							)}
						</form.Field>
					</section>
					<section className="modula-gallery-takeover__reorder-setup-block">
						<h3 className="modula-gallery-takeover__reorder-setup-title">
							{__('Sort by', 'modula-best-grid-gallery')}
						</h3>
						<ul
							className="modula-gallery-takeover__reorder-setup-sort-list"
							aria-label={__(
								'Gallery sort mode',
								'modula-best-grid-gallery'
							)}
						>
							{sortRows.map((row) => {
								const actionable = pro && Boolean(galleryId);
								const badge = pro
									? null
									: {
											text: __(
												'Pro',
												'modula-best-grid-gallery'
											),
											variant: 'pro',
											hint: gateLockHint('needs_pro'),
										};
								const isCurrent = row.id === currentMode;
								return (
									<li key={row.id}>
										<button
											type="button"
											className={`modula-gallery-takeover__reorder-setup-sort-btn${
												isCurrent ? ' is-selected' : ''
											}${
												!actionable
													? ' is-disabled'
													: ''
											}`}
											disabled={!actionable}
											aria-current={
												isCurrent ? 'true' : undefined
											}
											aria-label={
												badge && !actionable
													? sprintf(
															/* translators: 1: action label, 2: requirement note */
															__(
																'%1$s — %2$s',
																'modula-best-grid-gallery'
															),
															row.label,
															badge.hint
														)
													: undefined
											}
											title={
												badge && !actionable
													? badge.hint
													: undefined
											}
											onClick={() => {
												if (!actionable) {
													return;
												}
												handleSortOptionClick(row.id);
											}}
										>
											<span className="modula-gallery-takeover__reorder-setup-sort-row">
												<span className="modula-gallery-takeover__reorder-setup-sort-label">
													{row.label}
												</span>
												{badge ? (
													<span
														className={`modula-gallery-takeover__reorder-setup-badge is-${badge.variant}`}
													>
														{badge.text}
													</span>
												) : null}
											</span>
										</button>
									</li>
								);
							})}
						</ul>
						{pro && galleryId && currentMode === 'manual' ? (
							<p className="modula-gallery-takeover__reorder-setup-manual-cta">
								<Button
									type="button"
									variant="secondary"
									onClick={() => setStep('reorder')}
								>
									{__(
										'Open drag-and-drop reorder',
										'modula-best-grid-gallery'
									)}
								</Button>
							</p>
						) : null}
					</section>
				</div>
				<footer className="modula-gallery-takeover__reorder-foot">
					<Button
						type="button"
						variant="tertiary"
						onClick={() => closePanel()}
					>
						{__('Close', 'modula-best-grid-gallery')}
					</Button>
				</footer>
			</div>
		);
	}

	return (
		<div className="modula-gallery-takeover__reorder-panel">
			<ContentBlockEditModal
				isOpen={reorderBlockEdit !== null}
				onClose={() => setReorderBlockEdit(null)}
				initialRow={reorderBlockEdit}
				onSave={handleSaveReorderBlock}
			/>
			<header className="modula-gallery-takeover__reorder-head">
				<div className="modula-gallery-takeover__reorder-head-text">
					<h2 className="modula-gallery-takeover__reorder-title">
						{__('Reorder gallery', 'modula-best-grid-gallery')}
					</h2>
					<p className="modula-gallery-takeover__reorder-hint">
						{__(
							'Drag rows to change order (images and content blocks). Use the pencil to edit a block, then apply.',
							'modula-best-grid-gallery'
						)}
					</p>
				</div>
				<Button
					type="button"
					variant="tertiary"
					className="modula-gallery-takeover__reorder-head-close"
					icon={closeSmall}
					aria-label={__('Close panel', 'modula-best-grid-gallery')}
					onClick={() => closePanel()}
				/>
			</header>
			{errorMessage ? (
				<Notice
					className="modula-gallery-takeover__reorder-notice"
					status="error"
					isDismissible
					onRemove={clearError}
				>
					{errorMessage}
				</Notice>
			) : null}
			<div className="modula-gallery-takeover__reorder-body">
				{orderedRows.length ? (
					<DndContext
						modifiers={REORDER_DND_MODIFIERS}
						sensors={sensors}
						collisionDetection={closestCenter}
						onDragEnd={onDragEnd}
					>
						<SortableContext
							items={orderKeys}
							strategy={verticalListSortingStrategy}
						>
							<ul className="modula-gallery-takeover__reorder-list">
								{orderedRows.map((r, idx) => (
									<SortableRow
										key={r.sortKey}
										item={{
											id: r.sortKey,
											label: r.label,
											thumb: r.thumb,
											blockBg: r.blockBg,
										}}
										rowIndex={idx}
										registerHandleRef={
											registerReorderHandleRef
										}
										onEditBlock={
											r.rowType === 'content_block'
												? () =>
														setReorderBlockEdit({
															...r.rawRow,
														})
												: undefined
										}
									/>
								))}
							</ul>
						</SortableContext>
					</DndContext>
				) : (
					<p className="modula-gallery-takeover__reorder-empty">
						{__(
							'No items in this gallery yet.',
							'modula-best-grid-gallery'
						)}
					</p>
				)}
			</div>
			<footer className="modula-gallery-takeover__reorder-foot modula-gallery-takeover__reorder-foot--split">
				<Button
					type="button"
					variant="tertiary"
					onClick={() => setStep('setup')}
				>
					{__('Back', 'modula-best-grid-gallery')}
				</Button>
				<div className="modula-gallery-takeover__reorder-foot-end">
					<Button
						type="button"
						variant="tertiary"
						onClick={() => closePanel()}
					>
						{__('Close', 'modula-best-grid-gallery')}
					</Button>
					<Button
						type="button"
						variant="primary"
						disabled={!orderedRows.length}
						onClick={() => {
							const merged = orderKeys
								.map((k) => {
									const r = keyToRow.get(k);
									return r?.rawRow ? { ...r.rawRow } : null;
								})
								.filter(Boolean);
							if (!merged.length) {
								return;
							}
							const reanchored =
								reanchorEmbeddedRowsInMergedList(merged);
							void runPersistTask(async () => {
								await saveMergedGalleryItems(
									galleryId,
									previewCoreItemsToSaveMergedPayload(
										reanchored
									)
								);
							})
								.then(() => {
									invalidateBootstrap();
								})
								.catch(() => {
									/* Error: Notice + save status */
								});
						}}
					>
						{__('Apply order', 'modula-best-grid-gallery')}
					</Button>
				</div>
			</footer>
		</div>
	);
}

/**
 * Remount panel state when switching galleries so setup/reorder step resets without an effect.
 *
 * @param {{ galleryId: number }} props
 */
export default function GalleryReorderPanel({ galleryId }) {
	return <GalleryReorderPanelInner key={galleryId} galleryId={galleryId} />;
}

/**
 * @param {string}                  url
 * @param {Record<string, unknown>} row
 */
function pickThumb(url, row) {
	if (row.thumbnail && typeof row.thumbnail === 'string') {
		return row.thumbnail;
	}
	if (
		row.imgAttributes &&
		typeof row.imgAttributes === 'object' &&
		row.imgAttributes.src
	) {
		return String(row.imgAttributes.src);
	}
	return url || '';
}
