/**
 * Set per-image focal point (object-position) in settings-editor live preview using react-easy-crop.
 */
import 'react-easy-crop/react-easy-crop.css';
import {
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { Button, Notice, ToggleControl } from '@wordpress/components';
import { useMutation } from '@tanstack/react-query';
import Cropper from 'react-easy-crop';
import { useSelector, useStore } from 'react-redux';
import { useTakeoverSaveStatus } from '../context/TakeoverSaveStatusContext';
import { galleryPatchImageByIndex } from '../api/galleryUploadApi';
import {
	applyCoreItemsToPreviewStore,
	mergeModulaRowIntoPreviewItem,
} from '../utils/previewItemsCommit';
import {
	modulaImagesRowIndex,
	stripEditorPageBreaks,
	storeIndexToCoreIndex,
} from 'gallery-shared/utils/editorPreviewPageBreaks';
import { FOCUS_MATCH_LAYOUT_SESSION_KEY } from '../utils/getFocusModalCropHints';

/**
 * @param {boolean}               showMatchLayoutToggle
 * @param {boolean}               canLockToLayout
 * @param {number|null|undefined} suggestedAspect
 */
function readMatchLayoutFromSession(
	showMatchLayoutToggle,
	canLockToLayout,
	suggestedAspect
) {
	if (
		!showMatchLayoutToggle ||
		!canLockToLayout ||
		suggestedAspect === null ||
		suggestedAspect === undefined
	) {
		return false;
	}
	try {
		const v = sessionStorage.getItem(FOCUS_MATCH_LAYOUT_SESSION_KEY);
		if (v === '0') {
			return false;
		}
		if (v === '1') {
			return true;
		}
	} catch {
		// ignore
	}
	return true;
}

/**
 * @param {Object|null}                                   item
 * @param {import('react-easy-crop').Area|undefined|null} initialCroppedAreaPercentages
 */
function computeFocusCropState(item, initialCroppedAreaPercentages) {
	if (!item) {
		return { crop: { x: 0, y: 0 }, zoom: 1 };
	}
	const focal = parseFocalFromItem(item);
	const restorePct =
		initialCroppedAreaPercentages !== undefined &&
		initialCroppedAreaPercentages !== null;
	let crop = { x: 0, y: 0 };
	if (!restorePct && focal) {
		crop = cropFromFocal(focal.x, focal.y);
	}
	return { crop, zoom: 1 };
}

/**
 * @param {Object|null} item Redux row or null.
 * @return {{ x: number, y: number }|null} Normalized focal or null.
 */
function parseFocalFromItem(item) {
	if (!item) {
		return null;
	}
	const x = parseFloat(item.focal_x);
	const y = parseFloat(item.focal_y);
	if (Number.isFinite(x) && Number.isFinite(y)) {
		return {
			x: Math.min(1, Math.max(0, x)),
			y: Math.min(1, Math.max(0, y)),
		};
	}
	return null;
}

/**
 * Center of visible crop in normalized image coordinates (0–1).
 *
 * @param {import('react-easy-crop').Area|undefined} area Percentages 0–100.
 */
function focalFromCroppedArea(area) {
	if (
		!area ||
		typeof area.width !== 'number' ||
		typeof area.height !== 'number' ||
		area.width <= 0 ||
		area.height <= 0
	) {
		return { x: 0.5, y: 0.5 };
	}
	const cx = area.x + area.width / 2;
	const cy = area.y + area.height / 2;
	return {
		x: Math.min(1, Math.max(0, cx / 100)),
		y: Math.min(1, Math.max(0, cy / 100)),
	};
}

/**
 * Initial crop so the saved focal (0–1) is centered in the viewport (zoom 1).
 *
 * @param {number} fx
 * @param {number} fy
 */
function cropFromFocal(fx, fy) {
	return {
		x: 50 - fx * 100,
		y: 50 - fy * 100,
	};
}

/**
 * Editor-only: session fallback when reopening before server returns focal_crop_*.
 * Persisted crop rect (0–1) is `focal_crop_*` on the image row — preview + frontend use it for zoom.
 *
 * @param {number}                galleryId
 * @param {Object|null|undefined} item
 */
function getFocusCropStorageKey(galleryId, item) {
	if (!galleryId || !item) {
		return null;
	}
	const id = item.id;
	if (id === undefined || id === null || id === '') {
		return null;
	}
	return `modula-focus-crop-area:v1:${galleryId}:${String(id)}`;
}

function readFocusCropAreaFromSession(storageKey) {
	if (!storageKey || typeof sessionStorage === 'undefined') {
		return null;
	}
	try {
		const raw = sessionStorage.getItem(storageKey);
		if (!raw) {
			return null;
		}
		const data = JSON.parse(raw);
		const area = data?.area;
		if (
			!area ||
			typeof area.x !== 'number' ||
			typeof area.y !== 'number' ||
			typeof area.width !== 'number' ||
			typeof area.height !== 'number' ||
			area.width <= 0 ||
			area.height <= 0
		) {
			return null;
		}
		return area;
	} catch {
		return null;
	}
}

function writeFocusCropAreaToSession(storageKey, area) {
	if (!storageKey || typeof sessionStorage === 'undefined' || !area) {
		return;
	}
	try {
		sessionStorage.setItem(storageKey, JSON.stringify({ area }));
	} catch {
		// Quota or private mode — focal_x/y are still saved.
	}
}

function clearFocusCropAreaFromSession(storageKey) {
	if (!storageKey || typeof sessionStorage === 'undefined') {
		return;
	}
	try {
		sessionStorage.removeItem(storageKey);
	} catch {
		// ignore
	}
}

/**
 * Reject stale session/rect if focal center drifted (tolerance ~3.5%).
 *
 * @param {import('react-easy-crop').Area|undefined|null} area
 * @param {{ x: number, y: number }|null|undefined}       focal
 */
function storedAreaMatchesFocal(area, focal) {
	if (!focal || !area) {
		return false;
	}
	const c = focalFromCroppedArea(area);
	return Math.abs(c.x - focal.x) <= 0.035 && Math.abs(c.y - focal.y) <= 0.035;
}

/**
 * Saved row → react-easy-crop percentages (0–100).
 *
 * @param {Object|null|undefined} item
 */
function focalCropPercentagesFromItem(item) {
	if (!item) {
		return null;
	}
	const x = parseFloat(item.focal_crop_x);
	const y = parseFloat(item.focal_crop_y);
	const w = parseFloat(item.focal_crop_w);
	const h = parseFloat(item.focal_crop_h);
	if (
		![x, y, w, h].every(Number.isFinite) ||
		w <= 0 ||
		h <= 0 ||
		x < 0 ||
		y < 0 ||
		x + w > 1.0001 ||
		y + h > 1.0001
	) {
		return null;
	}
	return {
		x: x * 100,
		y: y * 100,
		width: w * 100,
		height: h * 100,
	};
}
/**
 * Redux row → patch payload focal_crop_* (0–1) or null.
 *
 * @param {Object|null|undefined} item
 */
function getFocalCrop01FromItem(item) {
	if (!item) {
		return null;
	}
	const x = parseFloat(item.focal_crop_x);
	const y = parseFloat(item.focal_crop_y);
	const w = parseFloat(item.focal_crop_w);
	const h = parseFloat(item.focal_crop_h);
	if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) {
		return null;
	}
	return {
		focal_crop_x: Math.min(1, Math.max(0, x)),
		focal_crop_y: Math.min(1, Math.max(0, y)),
		focal_crop_w: Math.min(1, Math.max(1e-6, w)),
		focal_crop_h: Math.min(1, Math.max(1e-6, h)),
	};
}

/**
 * @param {Object}                                                                                                              props
 * @param {boolean}                                                                                                             props.isOpen
 * @param {() => void}                                                                                                          props.onClose
 * @param {number}                                                                                                              props.galleryId
 * @param {number|null}                                                                                                         props.storeIndex
 * @param {import('@tanstack/react-query').QueryClient}                                                                         props.queryClient
 * @param {import('@tanstack/react-query').QueryKey}                                                                            props.bootstrapQueryKey
 * @param {{ suggestedAspect: number|null, canLockToLayout: boolean, layoutHint: string|null, showMatchLayoutToggle: boolean }} [props.focusCropHints]
 */
export default function FocusPointModal({
	isOpen,
	onClose,
	galleryId,
	storeIndex,
	queryClient,
	bootstrapQueryKey,
	focusCropHints = {
		suggestedAspect: null,
		canLockToLayout: false,
		layoutHint: null,
		showMatchLayoutToggle: false,
	},
}) {
	const store = useStore();
	const { runPersistTask } = useTakeoverSaveStatus();
	const reduxItems = useSelector((s) => s.items.items);

	const item = useMemo(() => {
		if (!isOpen || storeIndex === null || storeIndex === undefined) {
			return null;
		}
		const row = reduxItems[storeIndex];
		if (!row || row.editorPageBreak) {
			return null;
		}
		return row;
	}, [isOpen, storeIndex, reduxItems]);

	const previewSrc = item?.thumbnail || item?.src || item?.url || '';

	const {
		suggestedAspect,
		canLockToLayout,
		layoutHint,
		showMatchLayoutToggle,
	} = focusCropHints;

	const sessionKey = `${storeIndex}-${item?.id ?? ''}`;

	const [matchLayout, setMatchLayout] = useState(() =>
		readMatchLayoutFromSession(
			showMatchLayoutToggle,
			canLockToLayout,
			suggestedAspect
		)
	);
	const [persistError, setPersistError] = useState('');

	useEffect(() => {
		if (
			!showMatchLayoutToggle ||
			!canLockToLayout ||
			suggestedAspect === null ||
			suggestedAspect === undefined
		) {
			setMatchLayout(false);
		}
	}, [showMatchLayoutToggle, canLockToLayout, suggestedAspect]);

	const cropperAspect =
		matchLayout && suggestedAspect !== null && suggestedAspect !== undefined
			? suggestedAspect
			: undefined;

	const setMatchLayoutPersist = useCallback((next) => {
		setMatchLayout(next);
		try {
			sessionStorage.setItem(
				FOCUS_MATCH_LAYOUT_SESSION_KEY,
				next ? '1' : '0'
			);
		} catch {
			// ignore
		}
	}, []);
	const lastAreaRef = useRef(
		/** @type {import('react-easy-crop').Area|undefined} */ (undefined)
	);

	/** Restore zoom/framing: server `focal_crop_*` first, else sessionStorage. */
	const initialCroppedAreaPercentages = useMemo(() => {
		if (!isOpen || !item) {
			return undefined;
		}
		const focal = parseFocalFromItem(item);
		if (!focal) {
			return undefined;
		}
		const fromServer = focalCropPercentagesFromItem(item);
		if (fromServer && storedAreaMatchesFocal(fromServer, focal)) {
			return fromServer;
		}
		const key = getFocusCropStorageKey(galleryId, item);
		const stored = readFocusCropAreaFromSession(key);
		if (!stored || !storedAreaMatchesFocal(stored, focal)) {
			return undefined;
		}
		return stored;
	}, [isOpen, galleryId, item]);

	const initialCropZoom = useMemo(
		() => computeFocusCropState(item, initialCroppedAreaPercentages),
		[item, initialCroppedAreaPercentages]
	);
	const [crop, setCrop] = useState(initialCropZoom.crop);
	const [zoom, setZoom] = useState(initialCropZoom.zoom);

	useEffect(() => {
		if (!item) {
			return;
		}
		const next = computeFocusCropState(item, initialCroppedAreaPercentages);
		setCrop(next.crop);
		setZoom(next.zoom);
		lastAreaRef.current = undefined;
		// eslint-disable-next-line react-hooks/exhaustive-deps -- `item` from closure; reframe only on aspect / restored % (image switch remounts via key).
	}, [cropperAspect, initialCroppedAreaPercentages]);

	/** Percentages 0–100 on source media; keep in sync on every pan/zoom frame. */
	const syncCroppedAreaToRef = useCallback((croppedAreaPercentages) => {
		lastAreaRef.current = croppedAreaPercentages;
	}, []);

	const saveMutation = useMutation({
		mutationFn: async () => {
			setPersistError('');
			if (!galleryId || storeIndex === null || storeIndex < 0 || !item) {
				throw new Error('missing_context');
			}
			const itemsLive = store.getState().items.items;
			const displayCoreIndex = storeIndexToCoreIndex(
				itemsLive,
				storeIndex
			);
			const restRowIndex = modulaImagesRowIndex(itemsLive, storeIndex);
			if (displayCoreIndex < 0 || restRowIndex < 0) {
				throw new Error('invalid_indices');
			}
			const areaPct = lastAreaRef.current;
			const focal = areaPct
				? focalFromCroppedArea(areaPct)
				: parseFocalFromItem(item) || { x: 0.5, y: 0.5 };
			const fields = {
				focal_x: focal.x,
				focal_y: focal.y,
			};
			if (areaPct) {
				fields.focal_crop_x = areaPct.x / 100;
				fields.focal_crop_y = areaPct.y / 100;
				fields.focal_crop_w = areaPct.width / 100;
				fields.focal_crop_h = areaPct.height / 100;
			} else {
				const persisted = getFocalCrop01FromItem(item);
				if (persisted) {
					Object.assign(fields, persisted);
				} else {
					fields.focal_crop_x = '';
					fields.focal_crop_y = '';
					fields.focal_crop_w = '';
					fields.focal_crop_h = '';
				}
			}
			await runPersistTask(async () => {
				const res = await galleryPatchImageByIndex(
					galleryId,
					restRowIndex,
					fields
				);
				const row = res?.image;
				if (!row) {
					throw new Error(
						__(
							'Could not save image focus (empty server response).',
							'modula-best-grid-gallery'
						)
					);
				}
				const core = stripEditorPageBreaks(
					store.getState().items.items
				);
				core[displayCoreIndex] = mergeModulaRowIntoPreviewItem(
					core[displayCoreIndex],
					row
				);
				applyCoreItemsToPreviewStore(store, core);
			});
		},
		onSuccess: async () => {
			setPersistError('');
			const key = getFocusCropStorageKey(galleryId, item);
			if (key && lastAreaRef.current) {
				writeFocusCropAreaToSession(key, lastAreaRef.current);
			}
			await queryClient.invalidateQueries({
				queryKey: bootstrapQueryKey,
			});
			onClose();
		},
		onError: (e) => {
			// eslint-disable-next-line no-console
			console.error(e);
			const msg =
				(typeof e?.message === 'string' && e.message) ||
				e?.data?.message ||
				__(
					'Could not save image focus. Please try again.',
					'modula-best-grid-gallery'
				);
			setPersistError(String(msg));
		},
	});

	const clearMutation = useMutation({
		mutationFn: async () => {
			setPersistError('');
			if (!galleryId || storeIndex === null || storeIndex < 0 || !item) {
				throw new Error('missing_context');
			}
			const itemsLive = store.getState().items.items;
			const displayCoreIndex = storeIndexToCoreIndex(
				itemsLive,
				storeIndex
			);
			const restRowIndex = modulaImagesRowIndex(itemsLive, storeIndex);
			if (displayCoreIndex < 0 || restRowIndex < 0) {
				throw new Error('invalid_indices');
			}
			const fields = {
				focal_x: '',
				focal_y: '',
				focal_crop_x: '',
				focal_crop_y: '',
				focal_crop_w: '',
				focal_crop_h: '',
			};
			await runPersistTask(async () => {
				const res = await galleryPatchImageByIndex(
					galleryId,
					restRowIndex,
					fields
				);
				const row = res?.image;
				if (!row) {
					throw new Error(
						__(
							'Could not clear image focus (empty server response).',
							'modula-best-grid-gallery'
						)
					);
				}
				const core = stripEditorPageBreaks(
					store.getState().items.items
				);
				core[displayCoreIndex] = mergeModulaRowIntoPreviewItem(
					core[displayCoreIndex],
					row
				);
				applyCoreItemsToPreviewStore(store, core);
			});
		},
		onSuccess: async () => {
			setPersistError('');
			clearFocusCropAreaFromSession(
				getFocusCropStorageKey(galleryId, item)
			);
			await queryClient.invalidateQueries({
				queryKey: bootstrapQueryKey,
			});
			onClose();
		},
		onError: (e) => {
			// eslint-disable-next-line no-console
			console.error(e);
			const msg =
				(typeof e?.message === 'string' && e.message) ||
				e?.data?.message ||
				__(
					'Could not clear image focus. Please try again.',
					'modula-best-grid-gallery'
				);
			setPersistError(String(msg));
		},
	});

	if (!isOpen || storeIndex === null || storeIndex === undefined) {
		return null;
	}

	return (
		<div
			className="modula-image-metadata-modal-shell modula-focus-point-modal-shell"
			role="dialog"
			aria-modal="true"
			aria-labelledby="modula-focus-point-modal-title"
		>
			<div
				className="modula-image-metadata-modal-shell__backdrop"
				onClick={onClose}
				aria-hidden="true"
			/>
			<div className="modula-image-metadata-modal-shell__panel modula-focus-point-modal__panel">
				<div className="modula-image-metadata-modal__header">
					<h2
						id="modula-focus-point-modal-title"
						className="modula-image-metadata-modal__title"
					>
						{__('Image focus', 'modula-best-grid-gallery')}
					</h2>
					<div className="modula-image-metadata-modal__header-actions">
						<Button
							variant="tertiary"
							onClick={onClose}
							aria-label={__('Close', 'modula-best-grid-gallery')}
						>
							×
						</Button>
					</div>
				</div>
				<div className="modula-focus-point-modal__content">
					{persistError ? (
						<Notice
							status="error"
							isDismissible
							onRemove={() => setPersistError('')}
						>
							{persistError}
						</Notice>
					) : null}
					<p className="modula-focus-point-modal__help">
						{__(
							'Drag the image and use the zoom controls or scroll wheel to frame the subject. Save stores focal point and crop so the preview and front-end match your framing.',
							'modula-best-grid-gallery'
						)}
					</p>
					{showMatchLayoutToggle && (
						<div className="modula-focus-point-modal__match-layout">
							<ToggleControl
								__nextHasNoMarginBottom
								label={sprintf(
									/* translators: %s: aspect label e.g. 1:1 or 9:16 */
									__(
										'Match tile shape (%s)',
										'modula-best-grid-gallery'
									),
									layoutHint || String(suggestedAspect)
								)}
								help={sprintf(
									/* translators: %s: aspect label e.g. 1:1 */
									__(
										'When on, the crop uses the same aspect ratio as gallery cells (%s). Turn off for a free crop.',
										'modula-best-grid-gallery'
									),
									layoutHint || String(suggestedAspect)
								)}
								checked={matchLayout}
								onChange={setMatchLayoutPersist}
							/>
						</div>
					)}
					{!previewSrc ? (
						<Notice status="warning" isDismissible={false}>
							{__(
								'No image URL for this item.',
								'modula-best-grid-gallery'
							)}
						</Notice>
					) : (
						<div className="modula-focus-point-modal__crop-wrap">
							<Cropper
								key={`${sessionKey}-${cropperAspect ?? 'free'}`}
								image={previewSrc}
								crop={crop}
								zoom={zoom}
								aspect={cropperAspect}
								onCropChange={setCrop}
								onZoomChange={setZoom}
								onCropComplete={syncCroppedAreaToRef}
								onCropAreaChange={syncCroppedAreaToRef}
								initialCroppedAreaPercentages={
									initialCroppedAreaPercentages
								}
								minZoom={1}
								maxZoom={4}
								showGrid
								objectFit="contain"
							/>
						</div>
					)}
					<div className="modula-focus-point-modal__footer modula-image-metadata-modal__footer">
						<Button
							variant="secondary"
							onClick={onClose}
							disabled={
								saveMutation.isPending ||
								clearMutation.isPending
							}
						>
							{__('Cancel', 'modula-best-grid-gallery')}
						</Button>
						<Button
							variant="secondary"
							onClick={() => clearMutation.mutate()}
							isBusy={clearMutation.isPending}
							disabled={
								!previewSrc ||
								saveMutation.isPending ||
								clearMutation.isPending ||
								!item
							}
						>
							{__('Clear focus', 'modula-best-grid-gallery')}
						</Button>
						<Button
							variant="primary"
							onClick={() => saveMutation.mutate()}
							isBusy={saveMutation.isPending}
							disabled={
								!previewSrc ||
								saveMutation.isPending ||
								clearMutation.isPending ||
								!item
							}
						>
							{__('Save', 'modula-best-grid-gallery')}
						</Button>
					</div>
				</div>
			</div>
		</div>
	);
}
