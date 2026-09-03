import { useCallback, useEffect, useState } from '@wordpress/element';
import {
	Button,
	DropdownMenu,
	MenuGroup,
	MenuItem,
	Spinner,
	__experimentalConfirmDialog as ConfirmDialog,
} from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { moreVertical } from '@wordpress/icons';
import apiFetch from '@wordpress/api-fetch';
import FolderTree from './FolderTree';
import FolderNameDialog from './FolderNameDialog';
import { applyFolderSelection, refreshFolderLibrary } from './applyFolderSelection';
import {
	dropTargetView,
	isAssignableDropTarget,
	membershipRequestsForDrop,
	parseAttachmentIds,
	shouldRefreshAfterMove,
} from './attachmentAssign';
import {
	createFolderRequest,
	deleteFolderRequest,
	parentIdForCreate,
	renameFolderRequest,
	restErrorMessage,
	treeRequest,
	trimmedFolderName,
	viewAfterDeletingFolder,
} from './folderTreeCrud';
import {
	FOLDER_VIEW_ALL,
	FOLDER_VIEW_UNCATEGORIZED,
	resolveFolderView,
} from './mediaLibraryView';

/**
 * @param {Object}                       props               Props.
 * @param {'all'|'uncategorized'|number} props.initialFolder Initial view.
 * @param {'grid'|'list'|'modal'}        props.libraryMode   Media Library or modal.
 * @param {Object}                       [props.mediaFrame]  wp.media frame (modal).
 * @return {import('@wordpress/element').JSX.Element} Sidebar navigation.
 */
export default function MediaLibrarySidebar({
	initialFolder,
	libraryMode,
	mediaFrame,
}) {
	const [status, setStatus] = useState('loading');
	const [tree, setTree] = useState([]);
	const [selected, setSelected] = useState(initialFolder);
	const [error, setError] = useState('');
	const [dropTarget, setDropTarget] = useState(null);
	const [nameDialog, setNameDialog] = useState(null);
	const [deleteTarget, setDeleteTarget] = useState(null);

	const applyView = useCallback(
		(view) => {
			applyFolderSelection(view, libraryMode, mediaFrame);
		},
		[libraryMode, mediaFrame]
	);

	const loadTree = useCallback(
		async (preferredView) => {
			const data = await apiFetch(treeRequest());
			const nextTree = Array.isArray(data) ? data : [];
			const resolved = resolveFolderView(preferredView, nextTree);
			setTree(nextTree);
			setSelected(resolved);
			setStatus('ready');
			return { nextTree, resolved };
		},
		[]
	);

	useEffect(() => {
		let cancelled = false;
		setStatus('loading');
		loadTree(initialFolder)
			.then(({ resolved }) => {
				if (cancelled) {
					return;
				}
				applyView(resolved);
			})
			.catch((err) => {
				if (!cancelled) {
					setStatus('error');
					setError(
						restErrorMessage(
							err,
							__('Could not load media folders.', 'wpchill-folders')
						)
					);
				}
			});
		return () => {
			cancelled = true;
		};
	}, [initialFolder, applyView, loadTree]);

	useEffect(() => {
		/**
		 * @param {DragEvent} event Drag start.
		 * @return {void}
		 */
		function onDragStart(event) {
			const attachment = event.target?.closest?.('.attachment');
			if (!attachment) {
				return;
			}
			attachment.setAttribute('draggable', 'true');
			const id = attachment.getAttribute('data-id');
			if (id && event.dataTransfer) {
				event.dataTransfer.setData('text/plain', id);
				event.dataTransfer.effectAllowed = 'move';
			}
		}

		/**
		 * @param {MutationRecord[]} _mutations Unused.
		 * @return {void}
		 */
		function markDraggable() {
			document.querySelectorAll('.attachment[data-id]').forEach((el) => {
				el.setAttribute('draggable', 'true');
			});
		}

		document.addEventListener('dragstart', onDragStart, true);
		markDraggable();
		const observer = new MutationObserver(markDraggable);
		observer.observe(document.body, { childList: true, subtree: true });
		return () => {
			document.removeEventListener('dragstart', onDragStart, true);
			observer.disconnect();
		};
	}, []);

	const onSelect = (view) => {
		setSelected(view);
		applyView(view);
	};

	const runMembershipRequests = async (objectIds, targetView) => {
		const requests = membershipRequestsForDrop({ objectIds, targetView });
		if (requests.length === 0) {
			return;
		}
		let moved = 0;
		try {
			for (const request of requests) {
				await apiFetch(request);
				moved += 1;
			}
			setError('');
		} catch (err) {
			setError(
				restErrorMessage(
					err,
					__('Could not move attachments.', 'wpchill-folders')
				)
			);
		}
		if (moved === 0) {
			return;
		}
		if (shouldRefreshAfterMove({ currentView: selected, targetView })) {
			if (libraryMode === 'list') {
				window.location.reload();
				return;
			}
			refreshFolderLibrary(selected, mediaFrame);
		}
	};

	const onDrop = (targetView, extraId) => {
		if (!isAssignableDropTarget(targetView)) {
			return;
		}
		const objectIds = parseAttachmentIds(document, extraId);
		runMembershipRequests(objectIds, targetView);
	};

	const onMoveSelected = (targetView) => {
		onDrop(targetView);
	};

	useEffect(() => {
		const proto = window.wp?.Uploader?.prototype;
		if (proto && !proto.success?.wpchillFoldersBound) {
			const original = proto.success;
			/**
			 * @param {Object} attachment Uploaded attachment model or row.
			 * @return {void}
			 */
			proto.success = function (attachment) {
				if (typeof original === 'function') {
					original.apply(this, arguments);
				}
				const id = attachment?.id || attachment?.get?.('id');
				window.dispatchEvent(
					new CustomEvent('wpchill-folders-uploaded', {
						detail: { id },
					})
				);
			};
			proto.success.wpchillFoldersBound = true;
		}

		/**
		 * @param {CustomEvent} event Upload success.
		 * @return {void}
		 */
		function onUploaded(event) {
			const id = Number(event.detail?.id);
			if (typeof selected === 'number' && selected > 0 && id > 0) {
				runMembershipRequests([id], selected);
			}
		}

		window.addEventListener('wpchill-folders-uploaded', onUploaded);
		return () => {
			window.removeEventListener('wpchill-folders-uploaded', onUploaded);
		};
	}, [selected]);

	const openCreate = (parentId) => {
		setNameDialog({
			type: 'create',
			parentId: parentId ?? parentIdForCreate(selected),
			title: __('New media folder', 'wpchill-folders'),
			confirmLabel: __('Create', 'wpchill-folders'),
			initialName: '',
		});
	};

	const openRename = (id, name) => {
		setNameDialog({
			type: 'rename',
			id,
			title: __('Rename media folder', 'wpchill-folders'),
			confirmLabel: __('Rename', 'wpchill-folders'),
			initialName: name,
		});
	};

	const submitNameDialog = async (rawName) => {
		const name = trimmedFolderName(rawName);
		if (!name || !nameDialog) {
			return;
		}
		try {
			if (nameDialog.type === 'create') {
				await apiFetch(
					createFolderRequest({
						name,
						parentId: nameDialog.parentId,
					})
				);
			} else {
				await apiFetch(
					renameFolderRequest({ id: nameDialog.id, name })
				);
			}
			setNameDialog(null);
			setError('');
			await loadTree(selected);
		} catch (err) {
			setError(
				restErrorMessage(
					err,
					__('Could not save the media folder.', 'wpchill-folders')
				)
			);
		}
	};

	const confirmDelete = async () => {
		if (!deleteTarget) {
			return;
		}
		const nextView = viewAfterDeletingFolder(
			selected,
			deleteTarget.id,
			tree
		);
		try {
			await apiFetch(deleteFolderRequest({ id: deleteTarget.id }));
			setDeleteTarget(null);
			setError('');
			const { resolved } = await loadTree(nextView);
			onSelect(resolved);
		} catch (err) {
			setError(
				restErrorMessage(
					err,
					__('Could not delete the media folder.', 'wpchill-folders')
				)
			);
		}
	};

	const specialButtonClass = (view) => {
		const classes = ['wpchill-folders-tree__button'];
		if (selected === view) {
			classes.push('is-selected');
		}
		if (dropTarget === view) {
			classes.push('is-drop-target');
		}
		return classes.join(' ');
	};

	/**
	 * @param {'all'|'uncategorized'} view Special view.
	 * @return {Object} Drop handlers.
	 */
	const specialDropHandlers = (view) => ({
		'data-wpchill-folder': view,
		onDragOver: (event) => {
			if (!isAssignableDropTarget(view)) {
				return;
			}
			event.preventDefault();
			setDropTarget(dropTargetView(event.currentTarget.dataset.wpchillFolder));
		},
		onDragLeave: () => setDropTarget(null),
		onDrop: (event) => {
			event.preventDefault();
			setDropTarget(null);
			onDrop(view, event.dataTransfer.getData('text/plain'));
		},
	});

	return (
		<nav
			className="wpchill-folders-sidebar__nav"
			aria-label={__('Media folders', 'wpchill-folders')}
		>
			<div className="wpchill-folders-sidebar__toolbar">
				<Button variant="secondary" size="small" onClick={() => openCreate()}>
					{__('New folder', 'wpchill-folders')}
				</Button>
			</div>

			{error ? (
				<p className="wpchill-folders-sidebar__error" role="alert">
					{error}
				</p>
			) : null}

			<ul className="wpchill-folders-special-views">
				<li>
					<button
						type="button"
						className={specialButtonClass(FOLDER_VIEW_ALL)}
						aria-current={
							selected === FOLDER_VIEW_ALL ? 'true' : undefined
						}
						onClick={() => onSelect(FOLDER_VIEW_ALL)}
					>
						<span
							className="dashicons dashicons-admin-media"
							aria-hidden="true"
						/>
						<span className="wpchill-folders-tree__label">
							{__('All', 'wpchill-folders')}
						</span>
					</button>
				</li>
				<li>
					<div className="wpchill-folders-tree__row">
						<button
							type="button"
							className={specialButtonClass(
								FOLDER_VIEW_UNCATEGORIZED
							)}
							aria-current={
								selected === FOLDER_VIEW_UNCATEGORIZED
									? 'true'
									: undefined
							}
							onClick={() =>
								onSelect(FOLDER_VIEW_UNCATEGORIZED)
							}
							{...specialDropHandlers(FOLDER_VIEW_UNCATEGORIZED)}
						>
							<span
								className="dashicons dashicons-category"
								aria-hidden="true"
							/>
							<span className="wpchill-folders-tree__label">
								{__('Uncategorized', 'wpchill-folders')}
							</span>
						</button>
						<DropdownMenu
							icon={moreVertical}
							label={__(
								'Uncategorized actions',
								'wpchill-folders'
							)}
							toggleProps={{
								className: 'wpchill-folders-tree__menu',
								size: 'small',
							}}
						>
							{({ onClose }) => (
								<MenuGroup>
									<MenuItem
										onClick={() => {
											onMoveSelected(
												FOLDER_VIEW_UNCATEGORIZED
											);
											onClose();
										}}
									>
										{__(
											'Move selected here',
											'wpchill-folders'
										)}
									</MenuItem>
								</MenuGroup>
							)}
						</DropdownMenu>
					</div>
				</li>
			</ul>

			{status === 'loading' ? (
				<div className="wpchill-folders-sidebar__status" role="status">
					<Spinner />
					<span>
						{__('Loading media folders…', 'wpchill-folders')}
					</span>
				</div>
			) : null}

			{status === 'error' && !error ? (
				<p className="wpchill-folders-sidebar__status" role="alert">
					{__('Could not load media folders.', 'wpchill-folders')}
				</p>
			) : null}

			{status === 'ready' && tree.length === 0 ? (
				<p className="wpchill-folders-sidebar__status">
					{__('No media folders yet.', 'wpchill-folders')}
				</p>
			) : null}

			{status === 'ready' && tree.length > 0 ? (
				<FolderTree
					nodes={tree}
					selected={selected}
					onSelect={onSelect}
					onDrop={onDrop}
					dropTarget={dropTarget}
					onDropTarget={setDropTarget}
					onCreateChild={openCreate}
					onRename={openRename}
					onDelete={(id, name) => setDeleteTarget({ id, name })}
					onMoveSelected={onMoveSelected}
				/>
			) : null}

			{nameDialog ? (
				<FolderNameDialog
					title={nameDialog.title}
					confirmLabel={nameDialog.confirmLabel}
					initialName={nameDialog.initialName}
					onSubmit={submitNameDialog}
					onCancel={() => setNameDialog(null)}
				/>
			) : null}

			<ConfirmDialog
				isOpen={Boolean(deleteTarget)}
				onConfirm={confirmDelete}
				onCancel={() => setDeleteTarget(null)}
			>
				{__(
					'Delete this media folder? Attachments stay in the Media Library under Uncategorized.',
					'wpchill-folders'
				)}
			</ConfirmDialog>
		</nav>
	);
}
