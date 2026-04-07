/**
 * Full-screen folder picker + import pipeline (Pro, takeover).
 */
import { useEffect, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import {
	Button,
	CheckboxControl,
	Modal,
	Notice,
	Spinner,
} from '@wordpress/components';
import { Icon, archive, chevronDown, chevronRight } from '@wordpress/icons';
import {
	galleryUploadPost,
	runFoldersToGalleryPipeline,
} from '../api/galleryUploadApi';
import { useTakeoverSaveStatus } from '../context/TakeoverSaveStatusContext';

/**
 * @param {{
 *   onClose: () => void,
 *   galleryId: number,
 *   rootPath: string,
 *   uploadPosition: string,
 *   onImported: () => void,
 * }} props
 */
function FolderImportModalOpen({
	onClose,
	galleryId,
	rootPath,
	uploadPosition,
	onImported,
}) {
	const [expandedPaths, setExpandedPaths] = useState(() => new Set());
	const [childrenByPath, setChildrenByPath] = useState({});
	const [loadingPaths, setLoadingPaths] = useState({});
	const [selectedPaths, setSelectedPaths] = useState(() => new Set());
	const [deleteAfter, setDeleteAfter] = useState(true);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');
	const [status, setStatus] = useState('');
	const { runPersistTask } = useTakeoverSaveStatus();

	useEffect(() => {
		if (!rootPath || !galleryId) {
			return undefined;
		}

		let cancelled = false;
		(async () => {
			setLoadingPaths((m) => ({ ...m, [rootPath]: true }));
			try {
				const res = await galleryUploadPost(galleryId, 'list-folders', {
					path: rootPath,
					input_checked: false,
				});
				const items = Array.isArray(res?.items) ? res.items : [];
				if (!cancelled) {
					setChildrenByPath({ [rootPath]: items });
				}
			} catch (e) {
				if (!cancelled) {
					setError(e?.message || String(e));
				}
			} finally {
				if (!cancelled) {
					setLoadingPaths((m) => ({ ...m, [rootPath]: false }));
				}
			}
		})();

		return () => {
			cancelled = true;
		};
	}, [rootPath, galleryId]);

	const toggleSelect = (value, checked) => {
		setSelectedPaths((prev) => {
			const next = new Set(prev);
			if (checked) {
				next.add(value);
			} else {
				next.delete(value);
			}
			return next;
		});
	};

	const toggleExpand = async (item, rowChecked) => {
		const p = item.data_path;
		if (expandedPaths.has(p)) {
			setExpandedPaths((ex) => {
				const n = new Set(ex);
				n.delete(p);
				return n;
			});
			return;
		}
		setExpandedPaths((ex) => new Set(ex).add(p));
		if (childrenByPath[p] !== undefined) {
			return;
		}
		setLoadingPaths((m) => ({ ...m, [p]: true }));
		setError('');
		try {
			const res = await galleryUploadPost(galleryId, 'list-folders', {
				path: p,
				input_checked: Boolean(rowChecked),
			});
			const items = Array.isArray(res?.items) ? res.items : [];
			setChildrenByPath((c) => ({ ...c, [p]: items }));
		} catch (e) {
			setError(e?.message || String(e));
		} finally {
			setLoadingPaths((m) => ({ ...m, [p]: false }));
		}
	};

	const runImport = async () => {
		const paths = Array.from(selectedPaths);
		if (!paths.length) {
			setError(__('No folder(s) selected.', 'modula-best-grid-gallery'));
			return;
		}
		setBusy(true);
		setError('');
		setStatus('');
		try {
			await runPersistTask(async () => {
				await runFoldersToGalleryPipeline(galleryId, paths, {
					deleteFiles: deleteAfter,
					uploadPosition,
					onPhase: (phase) => {
						const labels = {
							paths: __(
								'Validating folders…',
								'modula-best-grid-gallery'
							),
							files: __(
								'Finding image files…',
								'modula-best-grid-gallery'
							),
							import: __(
								'Importing images…',
								'modula-best-grid-gallery'
							),
						};
						setStatus(labels[phase] || '');
					},
					onImportProgress: (c, t) => {
						setStatus(
							sprintf(
								/* translators: 1: current file index, 2: total files */
								__(
									'Importing file %1$d of %2$d…',
									'modula-best-grid-gallery'
								),
								c,
								t
							)
						);
					},
				});
			});
			onImported();
			onClose();
		} catch (e) {
			setError(e?.message || String(e));
		} finally {
			setBusy(false);
		}
	};

	/**
	 * @param {string} parentPath
	 * @param {number} depth
	 */
	function renderLevel(parentPath, depth) {
		const loading = loadingPaths[parentPath];
		const items = childrenByPath[parentPath];

		if (loading && items === undefined) {
			return (
				<div className="modula-folder-import-modal__spinner">
					<Spinner />
				</div>
			);
		}

		if (!items || !items.length) {
			if (parentPath === rootPath && depth === 0) {
				return (
					<p className="modula-folder-import-modal__empty">
						{__('No subfolders found.', 'modula-best-grid-gallery')}
					</p>
				);
			}
			return null;
		}

		return items.map((item) => {
			const isExpanded = expandedPaths.has(item.data_path);
			const rowChecked = selectedPaths.has(item.value);
			const expandLabel = isExpanded
				? sprintf(
						/* translators: %s: folder name */
						__('Collapse folder “%s”', 'modula-best-grid-gallery'),
						item.basename
					)
				: sprintf(
						/* translators: %s: folder name */
						__('Expand folder “%s”', 'modula-best-grid-gallery'),
						item.basename
					);
			return (
				<div
					key={item.value}
					className="modula-folder-import-modal__node"
				>
					<div
						className={`modula-folder-import-modal__row${
							rowChecked
								? ' modula-folder-import-modal__row--checked'
								: ''
						}`}
						style={{
							'--modula-folder-depth': String(depth),
						}}
					>
						<CheckboxControl
							__nextHasNoMarginBottom
							className="modula-folder-import-modal__checkbox"
							aria-label={sprintf(
								/* translators: %s: folder name */
								__(
									'Include folder “%s” in this import',
									'modula-best-grid-gallery'
								),
								item.basename
							)}
							checked={rowChecked}
							onChange={(v) => toggleSelect(item.value, v)}
						/>
						<button
							type="button"
							className="modula-folder-import-modal__row-main"
							aria-expanded={isExpanded}
							aria-label={expandLabel}
							onClick={() => {
								void toggleExpand(item, rowChecked);
							}}
						>
							<span
								className="modula-folder-import-modal__chevron"
								aria-hidden="true"
							>
								<Icon
									icon={
										isExpanded ? chevronDown : chevronRight
									}
									size={16}
								/>
							</span>
							<span
								className="modula-folder-import-modal__folder-ico"
								aria-hidden="true"
							>
								<Icon icon={archive} size={16} />
							</span>
							<span className="modula-folder-import-modal__basename">
								{item.basename}
							</span>
						</button>
					</div>
					{isExpanded ? renderLevel(item.data_path, depth + 1) : null}
				</div>
			);
		});
	}

	return (
		<Modal
			className="modula-folder-import-modal"
			title={__('Import images from folder', 'modula-best-grid-gallery')}
			onRequestClose={busy ? () => {} : onClose}
			isDismissible={!busy}
		>
			<div className="modula-folder-import-modal__inner">
				<p className="modula-folder-import-modal__intro">
					{__(
						'Choose folders under your site uploads directory. Selected folders are scanned for images and added to this gallery.',
						'modula-best-grid-gallery'
					)}
				</p>

				{!rootPath ? (
					<Notice status="error" isDismissible={false}>
						{__(
							'Could not resolve the uploads directory on the server.',
							'modula-best-grid-gallery'
						)}
					</Notice>
				) : null}

				{error ? (
					<div className="modula-folder-import-modal__notice-wrap">
						<Notice status="error" isDismissible={false}>
							{error}
						</Notice>
					</div>
				) : null}

				{status ? (
					<div
						className="modula-folder-import-modal__progress"
						role="status"
						aria-live="polite"
					>
						{busy ? (
							<span className="modula-folder-import-modal__progress-spin">
								<Spinner />
							</span>
						) : null}
						<span className="modula-folder-import-modal__progress-text">
							{status}
						</span>
					</div>
				) : null}

				<div className="modula-folder-import-modal__tree-panel">
					<div className="modula-folder-import-modal__tree-scroll">
						{rootPath ? renderLevel(rootPath, 0) : null}
					</div>
				</div>

				<div className="modula-folder-import-modal__options">
					<CheckboxControl
						__nextHasNoMarginBottom
						className="modula-folder-import-modal__option-check"
						label={__(
							'Delete files from folder after upload',
							'modula-best-grid-gallery'
						)}
						help={__(
							'When enabled, source files are removed from the server after a successful import.',
							'modula-best-grid-gallery'
						)}
						checked={deleteAfter}
						disabled={busy}
						onChange={setDeleteAfter}
					/>
				</div>

				<div className="modula-folder-import-modal__footer">
					<Button
						variant="secondary"
						onClick={onClose}
						disabled={busy}
					>
						{__('Cancel', 'modula-best-grid-gallery')}
					</Button>
					<Button
						variant="primary"
						onClick={() => void runImport()}
						isBusy={busy}
						disabled={busy || !rootPath}
					>
						{__(
							'Import selected folders',
							'modula-best-grid-gallery'
						)}
					</Button>
				</div>
			</div>
		</Modal>
	);
}

/**
 * @param {{
 *   isOpen: boolean,
 *   onClose: () => void,
 *   galleryId: number,
 *   rootPath: string,
 *   uploadPosition: string,
 *   onImported: () => void,
 * }} props
 */
export default function FolderImportModal({
	isOpen,
	onClose,
	galleryId,
	rootPath,
	uploadPosition,
	onImported,
}) {
	if (!isOpen) {
		return null;
	}
	return (
		<FolderImportModalOpen
			key={`${galleryId}-${rootPath}`}
			onClose={onClose}
			galleryId={galleryId}
			rootPath={rootPath}
			uploadPosition={uploadPosition}
			onImported={onImported}
		/>
	);
}
