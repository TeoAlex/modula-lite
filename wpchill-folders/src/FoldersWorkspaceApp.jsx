/**
 * Folders workspace — dedicated organizer shell (Media → Folders).
 */

import {
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from '@wordpress/element';
import {
	Button,
	Notice,
	SearchControl,
	Spinner,
	TextControl,
	__experimentalConfirmDialog as ConfirmDialog,
} from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';
import { starEmpty, starFilled } from '@wordpress/icons';
import apiFetch from '@wordpress/api-fetch';
import FolderTree from './FolderTree';
import FolderNameDialog from './FolderNameDialog';
import SourceGroupTree from './SourceGroupTree';
import {
	addAsMediaFolderRequest,
	createFolderRequest,
	deleteFolderRequest,
	parentIdForCreate,
	renameFolderRequest,
	restErrorMessage,
	shouldShowAddAsMediaFolder,
	shouldShowConnectionPicker,
	treeRequest,
	trimmedFolderName,
	unwrapTreeResponse,
	viewAfterDeletingFolder,
} from './folderTreeCrud';
import { toggleFavoriteRequest } from './favorites';
import {
	clipboardRequest,
	duplicateAttachmentRequest,
	getClipboardRequest,
	pasteFolderIdFromView,
	renameAttachmentRequest,
	replaceAttachmentRequest,
} from './fileOps';
import {
	FOLDER_VIEW_ALL,
	FOLDER_VIEW_FAVORITES,
	FOLDER_VIEW_UNCATEGORIZED,
	parseViewMode,
	resolveWorkspaceView,
	workspaceObjectsRequest,
} from './workspaceView';
import {
	assignMembershipRequest,
	parseAttachmentIds,
} from './attachmentAssign';
import {
	childrenFromPayload,
	ingestRequest,
	isStorageEnabled,
	isStorageOrganizerView,
	sourceGroupChildrenRequest,
	sourceGroupPrefixView,
	visibleSourceGroups,
} from './sourceGroups';
import { filterFolderTreeByName } from './treeSearch';
import FoldersImportPanel from './FoldersImportPanel';
import CollectionsPanel from './CollectionsPanel';
import { collectionObjectsRequest } from './collections';
import DiscoveryPanel, {
	DISCOVERY_VIEW_DUPLICATES,
	DISCOVERY_VIEW_UNUSED,
} from './DiscoveryPanel';
import { duplicateGroupsRequest, unusedObjectsRequest } from './discovery';
import {
	duplicateFolderTreeRequest,
	isFoldersEnabled,
	setFolderColorRequest,
} from './foldersEntitlement';
import { importDesktopFolderDrop, isDesktopFolderDrop } from './desktopImport';
import './folders-workspace.scss';

const PER_PAGE = 40;

/**
 * @param {Object} props                  Props.
 * @param          props.storage
 * @param          props.sourceGroups
 * @param          props.rowActions
 * @param          props.storageUrl
 * @param          props.mediaUrl
 * @param          props.uploadUrl
 * @param          props.uploadNonce
 * @param          props.folders
 * @param          props.foldersUpsellUrl
 * @return {JSX.Element} Workspace app.
 */
export default function FoldersWorkspaceApp({
	storage = false,
	sourceGroups = [],
	rowActions = {},
	storageUrl = '',
	mediaUrl = '',
	uploadUrl = '',
	uploadNonce = '',
	folders = false,
	foldersUpsellUrl = '',
}) {
	const storageOn = isStorageEnabled(storage);
	const foldersOn = isFoldersEnabled(folders);
	const extraSourceGroups = useMemo(
		() => visibleSourceGroups({ storage: storageOn, sourceGroups }),
		[storageOn, sourceGroups]
	);

	const [tree, setTree] = useState([]);
	const [allCount, setAllCount] = useState(0);
	const [uncategorizedCount, setUncategorizedCount] = useState(0);
	const [favoritesCount, setFavoritesCount] = useState(0);
	const [view, setView] = useState(FOLDER_VIEW_ALL);
	const [viewMode, setViewMode] = useState(() =>
		parseViewMode(
			typeof window !== 'undefined'
				? window.localStorage?.getItem('wpchillFoldersViewMode')
				: 'grid'
		)
	);
	const [objects, setObjects] = useState([]);
	const [total, setTotal] = useState(0);
	const [page, setPage] = useState(1);
	const [loadingTree, setLoadingTree] = useState(true);
	const [loadingObjects, setLoadingObjects] = useState(true);
	const [error, setError] = useState('');
	const [treeSearch, setTreeSearch] = useState('');
	const [nameDialog, setNameDialog] = useState(null);
	const [deleteTarget, setDeleteTarget] = useState(null);
	const [busyId, setBusyId] = useState(0);
	const [selectedIds, setSelectedIds] = useState([]);
	const [clipboard, setClipboard] = useState({
		mode: 'idle',
		attachment_ids: [],
	});
	const [renameTarget, setRenameTarget] = useState(null);
	const [renameValue, setRenameValue] = useState('');
	const replaceInputRef = useRef(null);
	const folderInputRef = useRef(null);
	const [replaceTargetId, setReplaceTargetId] = useState(0);
	const [importingDesktop, setImportingDesktop] = useState(false);
	const [collectionId, setCollectionId] = useState(0);
	const [collectionName, setCollectionName] = useState('');
	const [discoveryView, setDiscoveryView] = useState('');
	const [duplicateGroups, setDuplicateGroups] = useState([]);
	const [sourceChildren, setSourceChildren] = useState({});
	const [expandedPrefixes, setExpandedPrefixes] = useState({});
	const sourceLoadRef = useRef({});

	const filteredTree = useMemo(
		() => filterFolderTreeByName(tree, treeSearch),
		[tree, treeSearch]
	);

	const loadTree = useCallback(async () => {
		setLoadingTree(true);
		try {
			const payload = unwrapTreeResponse(await apiFetch(treeRequest()));
			setTree(payload.tree);
			setAllCount(payload.allCount);
			setUncategorizedCount(payload.uncategorizedCount);
			setFavoritesCount(payload.favoritesCount);
			setView((current) => resolveWorkspaceView(current, payload.tree));
			setError('');
		} catch (err) {
			setError(
				restErrorMessage(
					err,
					__('Could not load media folders.', 'wpchill-folders')
				)
			);
		} finally {
			setLoadingTree(false);
		}
	}, []);

	const loadObjects = useCallback(async (folderView, pageNum = 1) => {
		setLoadingObjects(true);
		try {
			const payload = await apiFetch(
				workspaceObjectsRequest({
					folder: folderView,
					page: pageNum,
					perPage: PER_PAGE,
				})
			);
			setObjects(Array.isArray(payload?.objects) ? payload.objects : []);
			setDuplicateGroups([]);
			setTotal(Number(payload?.total) || 0);
			setPage(Number(payload?.page) || pageNum);
			setSelectedIds([]);
			if (
				folderView === FOLDER_VIEW_FAVORITES &&
				payload?.total != null
			) {
				setFavoritesCount(Number(payload.total) || 0);
			}
			setError('');
		} catch (err) {
			setError(
				restErrorMessage(
					err,
					__('Could not load files.', 'wpchill-folders')
				)
			);
		} finally {
			setLoadingObjects(false);
		}
	}, []);

	const loadCollection = useCallback(async (id, pageNum = 1) => {
		setLoadingObjects(true);
		try {
			const payload = await apiFetch(
				collectionObjectsRequest({
					collectionId: id,
					page: pageNum,
					perPage: PER_PAGE,
				})
			);
			setObjects(Array.isArray(payload?.objects) ? payload.objects : []);
			setDuplicateGroups([]);
			setTotal(Number(payload?.total) || 0);
			setPage(Number(payload?.page) || pageNum);
			setSelectedIds([]);
			setError('');
		} catch (err) {
			setError(
				restErrorMessage(
					err,
					__('Could not load collection.', 'wpchill-folders')
				)
			);
		} finally {
			setLoadingObjects(false);
		}
	}, []);

	const loadUnused = useCallback(async (pageNum = 1) => {
		setLoadingObjects(true);
		try {
			const payload = await apiFetch(
				unusedObjectsRequest({ page: pageNum, perPage: PER_PAGE })
			);
			setObjects(Array.isArray(payload?.objects) ? payload.objects : []);
			setDuplicateGroups([]);
			setTotal(Number(payload?.total) || 0);
			setPage(Number(payload?.page) || pageNum);
			setSelectedIds([]);
			setError('');
		} catch (err) {
			setError(
				restErrorMessage(
					err,
					__('Could not load unused files.', 'wpchill-folders')
				)
			);
		} finally {
			setLoadingObjects(false);
		}
	}, []);

	const loadDuplicates = useCallback(async () => {
		setLoadingObjects(true);
		try {
			const payload = await apiFetch(duplicateGroupsRequest());
			const groups = Array.isArray(payload?.groups) ? payload.groups : [];
			setDuplicateGroups(groups);
			setObjects([]);
			setTotal(Number(payload?.total) || groups.length);
			setPage(1);
			setSelectedIds([]);
			setError('');
		} catch (err) {
			setError(
				restErrorMessage(
					err,
					__('Could not load duplicates.', 'wpchill-folders')
				)
			);
		} finally {
			setLoadingObjects(false);
		}
	}, []);

	const refreshGrid = useCallback(
		(pageNum = 1) => {
			if (discoveryView === DISCOVERY_VIEW_UNUSED) {
				return loadUnused(pageNum);
			}
			if (discoveryView === DISCOVERY_VIEW_DUPLICATES) {
				return loadDuplicates();
			}
			if (collectionId > 0) {
				return loadCollection(collectionId, pageNum);
			}
			return loadObjects(view, pageNum);
		},
		[
			collectionId,
			discoveryView,
			loadCollection,
			loadDuplicates,
			loadObjects,
			loadUnused,
			view,
		]
	);

	const importDesktopFiles = useCallback(
		async (fileList) => {
			if (!isDesktopFolderDrop(fileList) || importingDesktop) {
				return;
			}
			setImportingDesktop(true);
			setError('');
			try {
				const parentId = typeof view === 'number' ? view : null;
				const result = await importDesktopFolderDrop(fileList, {
					parentId,
					uploadUrl,
					uploadNonce,
					apiFetch,
				});
				await loadTree();
				await refreshGrid(1);
				setError('');
				window.console?.info?.(
					sprintf(
						/* translators: 1: folders created, 2: files uploaded */
						__(
							'Desktop import: %1$d media folders, %2$d files.',
							'wpchill-folders'
						),
						result.created,
						result.uploaded
					)
				);
			} catch (err) {
				setError(
					restErrorMessage(
						err,
						__(
							'Could not import the desktop folder.',
							'wpchill-folders'
						)
					)
				);
			} finally {
				setImportingDesktop(false);
			}
		},
		[importingDesktop, view, uploadUrl, uploadNonce, loadTree, refreshGrid]
	);

	const loadSourceGroupChildren = useCallback(
		async (groupId, parentKey = '', { force = false } = {}) => {
			const loadKey = sourceGroupPrefixView(groupId, parentKey);
			if (!force && sourceLoadRef.current[loadKey]) {
				return;
			}
			sourceLoadRef.current[loadKey] = true;
			try {
				const data = await apiFetch(
					sourceGroupChildrenRequest(groupId, parentKey)
				);
				const children = childrenFromPayload(data);
				setSourceChildren((prev) => ({
					...prev,
					[groupId]: {
						...(prev[groupId] || {}),
						[parentKey]: children,
					},
				}));
			} catch (err) {
				sourceLoadRef.current[loadKey] = false;
				setError(
					restErrorMessage(
						err,
						__('Could not load storage listing.', 'wpchill-folders')
					)
				);
			}
		},
		[]
	);

	useEffect(() => {
		loadTree();
	}, [loadTree]);

	useEffect(() => {
		let cancelled = false;
		(async () => {
			try {
				const state = await apiFetch(getClipboardRequest());
				if (!cancelled && state) {
					setClipboard({
						mode: state.mode || 'idle',
						attachment_ids: Array.isArray(state.attachment_ids)
							? state.attachment_ids
							: [],
					});
				}
			} catch (err) {
				// Clipboard hydrate is best-effort.
			}
		})();
		return () => {
			cancelled = true;
		};
	}, []);

	useEffect(() => {
		if (discoveryView === DISCOVERY_VIEW_UNUSED) {
			loadUnused(1);
			return;
		}
		if (discoveryView === DISCOVERY_VIEW_DUPLICATES) {
			loadDuplicates();
			return;
		}
		if (collectionId > 0) {
			loadCollection(collectionId, 1);
			return;
		}
		if (isStorageOrganizerView(view, extraSourceGroups)) {
			setObjects([]);
			setDuplicateGroups([]);
			setTotal(0);
			setLoadingObjects(false);
			return;
		}
		loadObjects(view, 1);
	}, [
		view,
		collectionId,
		discoveryView,
		loadObjects,
		loadCollection,
		loadUnused,
		loadDuplicates,
		extraSourceGroups,
	]);

	useEffect(() => {
		extraSourceGroups.forEach((group) => {
			loadSourceGroupChildren(group.id, '');
		});
	}, [extraSourceGroups, loadSourceGroupChildren]);

	useEffect(() => {
		if (typeof window === 'undefined') {
			return;
		}
		window.localStorage?.setItem('wpchillFoldersViewMode', viewMode);
	}, [viewMode]);

	const selectView = (next) => {
		setCollectionId(0);
		setCollectionName('');
		setDiscoveryView('');
		if (
			typeof next === 'string' &&
			extraSourceGroups.some((group) => group.id === next)
		) {
			setView(next);
			return;
		}
		setView(resolveWorkspaceView(next, tree));
	};

	const selectCollection = (id, name) => {
		setDiscoveryView('');
		if (collectionId === id) {
			setCollectionId(0);
			setCollectionName('');
			return;
		}
		setCollectionId(id);
		setCollectionName(name);
	};

	const selectDiscovery = (next) => {
		setCollectionId(0);
		setCollectionName('');
		if (discoveryView === next) {
			setDiscoveryView('');
			return;
		}
		setDiscoveryView(next);
	};

	const onSetFolderColor = async (id, color) => {
		try {
			await apiFetch(setFolderColorRequest(id, color));
			await loadTree();
		} catch (err) {
			setError(
				restErrorMessage(
					err,
					__('Could not set folder color.', 'wpchill-folders')
				)
			);
		}
	};

	const onDuplicateFolder = async (id) => {
		try {
			const copied = await apiFetch(duplicateFolderTreeRequest(id));
			await loadTree();
			if (copied?.id) {
				setCollectionId(0);
				setCollectionName('');
				setView(Number(copied.id));
			}
		} catch (err) {
			setError(
				restErrorMessage(
					err,
					__('Could not duplicate folder.', 'wpchill-folders')
				)
			);
		}
	};

	const openCreate = (parentId = null) => {
		setNameDialog({
			type: 'create',
			parentId,
			connectionId: '',
			showConnectionPicker: shouldShowConnectionPicker({
				storage: storageOn,
				sourceGroups: extraSourceGroups,
				selectedView: view,
				sourceChildren,
			}),
			title: __('New media folder', 'wpchill-folders'),
			confirmLabel: __('Create', 'wpchill-folders'),
			initialName: '',
		});
	};

	const openRename = (id, name) => {
		setNameDialog({
			type: 'rename',
			id,
			showConnectionPicker: false,
			title: __('Rename media folder', 'wpchill-folders'),
			confirmLabel: __('Rename', 'wpchill-folders'),
			initialName: name,
		});
	};

	const submitNameDialog = async (name, connectionId) => {
		const trimmed = trimmedFolderName(name);
		if (!trimmed || !nameDialog) {
			return;
		}
		try {
			if (nameDialog.type === 'rename') {
				await apiFetch(
					renameFolderRequest({ id: nameDialog.id, name: trimmed })
				);
			} else {
				await apiFetch(
					createFolderRequest({
						name: trimmed,
						parentId: parentIdForCreate(nameDialog.parentId),
						connectionId: storageOn ? connectionId : undefined,
					})
				);
			}
			setNameDialog(null);
			await loadTree();
		} catch (err) {
			setError(
				restErrorMessage(
					err,
					__('Could not save the media folder.', 'wpchill-folders')
				)
			);
		}
	};

	const onConfirmDelete = async () => {
		if (!deleteTarget) {
			return;
		}
		const nextView = viewAfterDeletingFolder(view, deleteTarget.id, tree);
		try {
			await apiFetch(deleteFolderRequest({ id: deleteTarget.id }));
			setDeleteTarget(null);
			setView(nextView);
			await loadTree();
			await loadObjects(nextView, 1);
		} catch (err) {
			setError(
				restErrorMessage(
					err,
					__('Could not delete media folder.', 'wpchill-folders')
				)
			);
		}
	};

	const onToggleFavorite = async (object) => {
		const objectId = Number(object.object_id);
		if (!objectId) {
			return;
		}
		setBusyId(objectId);
		try {
			const result = await apiFetch(
				toggleFavoriteRequest(Boolean(object.is_favorite), { objectId })
			);
			const nextFavorite = Boolean(result?.is_favorite);
			setObjects((rows) => {
				if (view === FOLDER_VIEW_FAVORITES && !nextFavorite) {
					return rows.filter(
						(row) => Number(row.object_id) !== objectId
					);
				}
				return rows.map((row) =>
					Number(row.object_id) === objectId
						? { ...row, is_favorite: nextFavorite }
						: row
				);
			});
			setFavoritesCount((count) =>
				nextFavorite ? count + 1 : Math.max(0, count - 1)
			);
		} catch (err) {
			setError(
				restErrorMessage(
					err,
					__('Could not update favorite.', 'wpchill-folders')
				)
			);
		} finally {
			setBusyId(0);
		}
	};

	const toggleSelected = (objectId) => {
		const id = Number(objectId);
		setSelectedIds((current) =>
			current.includes(id)
				? current.filter((row) => row !== id)
				: [...current, id]
		);
	};

	const runClipboard = async (action, attachmentIds = selectedIds) => {
		const pasteFolderId = pasteFolderIdFromView(view);
		if (action === 'paste' && !pasteFolderId) {
			setError(
				__('Select a media folder to paste into.', 'wpchill-folders')
			);
			return;
		}
		try {
			const result = await apiFetch(
				clipboardRequest(action, {
					attachmentIds,
					folderId: pasteFolderId || undefined,
				})
			);
			if (action === 'cut' || action === 'copy' || action === 'clear') {
				setClipboard({
					mode: result?.mode || 'idle',
					attachment_ids: Array.isArray(result?.attachment_ids)
						? result.attachment_ids
						: [],
				});
			}
			if (action === 'paste') {
				setClipboard({ mode: 'idle', attachment_ids: [] });
				await loadTree();
				await refreshGrid(page);
			}
			setError('');
		} catch (err) {
			setError(
				restErrorMessage(
					err,
					__('Clipboard action failed.', 'wpchill-folders')
				)
			);
		}
	};

	const onDuplicateSelected = async () => {
		const ids = selectedIds.length ? selectedIds : [];
		if (!ids.length) {
			return;
		}
		const folderId = pasteFolderIdFromView(view) || undefined;
		try {
			await Promise.all(
				ids.map((attachmentId) =>
					apiFetch(
						duplicateAttachmentRequest({
							attachmentId,
							folderId,
						})
					)
				)
			);
			await loadTree();
			await refreshGrid(page);
		} catch (err) {
			setError(
				restErrorMessage(
					err,
					__('Could not duplicate files.', 'wpchill-folders')
				)
			);
		}
	};

	const openRenameAttachment = (object) => {
		const id = Number(object.object_id);
		if (!id) {
			return;
		}
		const fromUrl = object.url ? String(object.url).split('/').pop() : '';
		setRenameTarget(object);
		setRenameValue(fromUrl || `${object.title || id}.jpg`);
	};

	const submitRenameAttachment = async () => {
		if (!renameTarget || !renameValue.trim()) {
			return;
		}
		const attachmentId = Number(renameTarget.object_id);
		try {
			await apiFetch(
				renameAttachmentRequest({
					attachmentId,
					filename: renameValue.trim(),
				})
			);
			setRenameTarget(null);
			setRenameValue('');
			await refreshGrid(page);
		} catch (err) {
			setError(
				restErrorMessage(
					err,
					__('Could not rename file.', 'wpchill-folders')
				)
			);
		}
	};

	const openReplaceAttachment = (object) => {
		const id = Number(object.object_id);
		if (!id || !replaceInputRef.current) {
			return;
		}
		setReplaceTargetId(id);
		replaceInputRef.current.value = '';
		replaceInputRef.current.click();
	};

	const onReplaceFileChosen = async (event) => {
		const file = event.target.files?.[0];
		const attachmentId = replaceTargetId;
		setReplaceTargetId(0);
		if (!file || !attachmentId) {
			return;
		}
		try {
			await apiFetch(
				replaceAttachmentRequest({
					attachmentId,
					file,
				})
			);
			await refreshGrid(page);
		} catch (err) {
			setError(
				restErrorMessage(
					err,
					__('Could not replace file.', 'wpchill-folders')
				)
			);
		}
	};

	const onTreeDrop = async (folderId, dataTransfer) => {
		const raw = dataTransfer?.getData?.('text/plain');
		const ids = parseAttachmentIds(null, raw);
		if (!ids.length) {
			return;
		}
		try {
			await Promise.all(
				ids.map((objectId) =>
					apiFetch(
						assignMembershipRequest({
							folderId: Number(folderId),
							objectId,
						})
					)
				)
			);
			await loadTree();
			await refreshGrid(page);
		} catch (err) {
			setError(
				restErrorMessage(
					err,
					__('Could not move files.', 'wpchill-folders')
				)
			);
		}
	};

	const onTogglePrefix = (groupId, prefixKey) => {
		setExpandedPrefixes((prev) => {
			const groupExpanded = prev[groupId] || {};
			return {
				...prev,
				[groupId]: {
					...groupExpanded,
					[prefixKey]: groupExpanded[prefixKey] !== true,
				},
			};
		});
		loadSourceGroupChildren(groupId, prefixKey);
	};

	const runIngest = async ({ groupId, key, folderId }) => {
		try {
			await apiFetch(ingestRequest(groupId, key, folderId));
			await loadSourceGroupChildren(groupId, '', { force: true });
			await loadTree();
		} catch (err) {
			setError(
				restErrorMessage(
					err,
					__('Could not ingest object.', 'wpchill-folders')
				)
			);
		}
	};

	const runAddAsMediaFolder = async (groupId, prefixKey) => {
		try {
			await apiFetch(
				addAsMediaFolderRequest({
					connectionId: groupId,
					remotePrefix: prefixKey,
				})
			);
			await loadTree();
			await loadSourceGroupChildren(groupId, '', { force: true });
		} catch (err) {
			setError(
				restErrorMessage(
					err,
					__('Could not add as media folder.', 'wpchill-folders')
				)
			);
		}
	};

	const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
	const viewTitle =
		discoveryView === DISCOVERY_VIEW_UNUSED
			? __('Unused', 'wpchill-folders')
			: discoveryView === DISCOVERY_VIEW_DUPLICATES
				? __('Duplicates', 'wpchill-folders')
				: collectionId
					? collectionName || __('Collection', 'wpchill-folders')
					: view === FOLDER_VIEW_ALL
						? __('All files', 'wpchill-folders')
						: view === FOLDER_VIEW_UNCATEGORIZED
							? __('Uncategorized', 'wpchill-folders')
							: view === FOLDER_VIEW_FAVORITES
								? __('Favorites', 'wpchill-folders')
								: typeof view === 'string'
									? view
									: sprintf(
											/* translators: %d: media folder id */
											__(
												'Media folder #%d',
												'wpchill-folders'
											),
											view
										);

	return (
		<div className="wpchill-folders-workspace-shell">
			<aside className="wpchill-folders-workspace-nav">
				<div className="wpchill-folders-workspace-nav__toolbar">
					<Button variant="primary" onClick={() => openCreate(null)}>
						{__('New folder', 'wpchill-folders')}
					</Button>
					{mediaUrl ? (
						<Button variant="tertiary" href={mediaUrl}>
							{__('Media Library', 'wpchill-folders')}
						</Button>
					) : null}
					{storageOn && storageUrl ? (
						<Button variant="tertiary" href={storageUrl}>
							{__('Storage', 'wpchill-folders')}
						</Button>
					) : null}
					<Button
						variant="secondary"
						disabled={importingDesktop}
						onClick={() => folderInputRef.current?.click()}
					>
						{__('Import folder', 'wpchill-folders')}
					</Button>
					<input
						ref={folderInputRef}
						type="file"
						multiple
						{...{ webkitdirectory: '', directory: '' }}
						style={{ display: 'none' }}
						onChange={(event) => {
							const files = event.target.files;
							if (files?.length) {
								importDesktopFiles(files);
							}
							event.target.value = '';
						}}
					/>
				</div>

				<SearchControl
					label={__('Search folders', 'wpchill-folders')}
					value={treeSearch}
					onChange={setTreeSearch}
					__nextHasNoMarginBottom
				/>

				<nav
					className="wpchill-folders-workspace-nav__views"
					aria-label={__('Views', 'wpchill-folders')}
				>
					{[
						[
							FOLDER_VIEW_ALL,
							__('All', 'wpchill-folders'),
							allCount,
						],
						[
							FOLDER_VIEW_UNCATEGORIZED,
							__('Uncategorized', 'wpchill-folders'),
							uncategorizedCount,
						],
						[
							FOLDER_VIEW_FAVORITES,
							__('Favorites', 'wpchill-folders'),
							favoritesCount,
						],
					].map(([key, label, count]) => (
						<button
							key={key}
							type="button"
							className={view === key ? 'is-active' : undefined}
							onClick={() => selectView(key)}
						>
							<span>{label}</span>
							<span className="wpchill-folders-workspace-nav__count">
								{count}
							</span>
						</button>
					))}
				</nav>

				<div className="wpchill-folders-workspace-nav__tree">
					{loadingTree ? (
						<Spinner />
					) : (
						<FolderTree
							nodes={filteredTree}
							selected={
								collectionId
									? null
									: typeof view === 'number'
										? view
										: null
							}
							onSelect={(id) => selectView(id)}
							onTreeDrop={onTreeDrop}
							onCreateChild={(parentId) => openCreate(parentId)}
							onRename={openRename}
							onDelete={(id, name) =>
								setDeleteTarget({ id, name })
							}
							onMoveSelected={(folderId) => {
								const ids = objects.map((row) =>
									Number(row.object_id)
								);
								onTreeDrop(folderId, {
									getData: () => String(ids[0] || ''),
								});
							}}
							onSetColor={
								foldersOn ? onSetFolderColor : undefined
							}
							onDuplicate={
								foldersOn ? onDuplicateFolder : undefined
							}
							hostActions={
								Array.isArray(rowActions?.media_folder)
									? rowActions.media_folder
									: []
							}
						/>
					)}
				</div>

				{extraSourceGroups.length > 0 ? (
					<ul className="wpchill-folders-workspace-nav__storage">
						{extraSourceGroups.map((group) => {
							const groupMap = sourceChildren[group.id] || {};
							const rootNodes = groupMap[''] || [];
							return (
								<li key={group.id}>
									<button
										type="button"
										className={
											view === group.id
												? 'is-active'
												: undefined
										}
										onClick={() => selectView(group.id)}
									>
										<span
											className="dashicons dashicons-cloud"
											aria-hidden="true"
										/>
										<span>{group.label}</span>
									</button>
									<SourceGroupTree
										groupId={group.id}
										nodes={rootNodes}
										selected={view}
										onSelect={selectView}
										childrenByParent={groupMap}
										expandedKeys={
											expandedPrefixes[group.id] || {}
										}
										onTogglePrefix={(prefixKey) =>
											onTogglePrefix(group.id, prefixKey)
										}
										onIngest={runIngest}
										onAddAsMediaFolder={
											shouldShowAddAsMediaFolder({
												storage: storageOn,
											})
												? runAddAsMediaFolder
												: undefined
										}
										hostActions={
											Array.isArray(
												rowActions?.remote_prefix
											)
												? rowActions.remote_prefix
												: []
										}
										onCreateChild={(parentId) =>
											openCreate(parentId)
										}
										onRename={openRename}
										onDelete={(id, name) =>
											setDeleteTarget({ id, name })
										}
									/>
								</li>
							);
						})}
					</ul>
				) : null}

				<CollectionsPanel
					folders={foldersOn}
					upsellUrl={foldersUpsellUrl}
					activeId={collectionId}
					selectedObjectIds={selectedIds}
					onSelect={selectCollection}
					onLabeled={() => refreshGrid(page)}
				/>

				<DiscoveryPanel
					folders={foldersOn}
					upsellUrl={foldersUpsellUrl}
					activeView={discoveryView}
					onSelect={selectDiscovery}
				/>

				<FoldersImportPanel
					onApplied={() => {
						loadTree();
						refreshGrid(1);
					}}
				/>
			</aside>

			<section
				className="wpchill-folders-workspace-main"
				onDragOver={(event) => {
					if (
						event.dataTransfer?.types &&
						Array.from(event.dataTransfer.types).includes('Files')
					) {
						event.preventDefault();
					}
				}}
				onDrop={(event) => {
					const files = event.dataTransfer?.files;
					if (!isDesktopFolderDrop(files)) {
						return;
					}
					event.preventDefault();
					event.stopPropagation();
					importDesktopFiles(files);
				}}
			>
				<header className="wpchill-folders-workspace-main__header">
					<div>
						<h2>{viewTitle}</h2>
						<p className="wpchill-folders-workspace-main__meta">
							{discoveryView === DISCOVERY_VIEW_DUPLICATES
								? sprintf(
										/* translators: %d: number of duplicate content-hash groups */
										__('%d groups', 'wpchill-folders'),
										total
									)
								: sprintf(
										/* translators: %d: number of files in the current view */
										__('%d files', 'wpchill-folders'),
										total
									)}
						</p>
					</div>
					<div
						className="wpchill-folders-workspace-main__modes"
						role="group"
						aria-label={__('View mode', 'wpchill-folders')}
					>
						<Button
							variant={
								viewMode === 'grid' ? 'primary' : 'secondary'
							}
							onClick={() => setViewMode('grid')}
						>
							{__('Grid', 'wpchill-folders')}
						</Button>
						<Button
							variant={
								viewMode === 'list' ? 'primary' : 'secondary'
							}
							onClick={() => setViewMode('list')}
						>
							{__('List', 'wpchill-folders')}
						</Button>
					</div>
				</header>

				{selectedIds.length > 0 || clipboard.mode !== 'idle' ? (
					<div className="wpchill-folders-workspace-main__file-ops">
						{selectedIds.length > 0 ? (
							<>
								<span>
									{sprintf(
										/* translators: %d: selected file count */
										__('%d selected', 'wpchill-folders'),
										selectedIds.length
									)}
								</span>
								<Button
									variant="secondary"
									onClick={() =>
										runClipboard('cut', selectedIds)
									}
								>
									{__('Cut', 'wpchill-folders')}
								</Button>
								<Button
									variant="secondary"
									onClick={() =>
										runClipboard('copy', selectedIds)
									}
								>
									{__('Copy', 'wpchill-folders')}
								</Button>
								<Button
									variant="secondary"
									onClick={onDuplicateSelected}
								>
									{__('Duplicate', 'wpchill-folders')}
								</Button>
							</>
						) : null}
						{clipboard.mode !== 'idle' ? (
							<>
								<span>
									{sprintf(
										/* translators: 1: cut or copy, 2: count */
										__(
											'Clipboard: %1$s (%2$d)',
											'wpchill-folders'
										),
										clipboard.mode,
										clipboard.attachment_ids?.length || 0
									)}
								</span>
								<Button
									variant="primary"
									onClick={() => runClipboard('paste')}
									disabled={!pasteFolderIdFromView(view)}
								>
									{__('Paste', 'wpchill-folders')}
								</Button>
								<Button
									variant="tertiary"
									onClick={() => runClipboard('clear')}
								>
									{__('Clear', 'wpchill-folders')}
								</Button>
							</>
						) : null}
					</div>
				) : null}

				<input
					ref={replaceInputRef}
					type="file"
					hidden
					onChange={onReplaceFileChosen}
				/>

				{error ? (
					<Notice
						status="error"
						isDismissible
						onRemove={() => setError('')}
					>
						{error}
					</Notice>
				) : null}

				{loadingObjects ? (
					<div className="wpchill-folders-workspace-main__loading">
						<Spinner />
					</div>
				) : discoveryView === DISCOVERY_VIEW_DUPLICATES ? (
					duplicateGroups.length === 0 ? (
						<p className="wpchill-folders-workspace-main__empty">
							{__('No duplicate files found.', 'wpchill-folders')}
						</p>
					) : (
						<div className="wpchill-folders-discovery-groups">
							{duplicateGroups.map((group) => (
								<section
									key={group.hash}
									className="wpchill-folders-discovery-group"
								>
									<header className="wpchill-folders-discovery-group__header">
										<strong>
											{sprintf(
												/* translators: %d: number of duplicate attachments */
												__(
													'%d duplicates',
													'wpchill-folders'
												),
												Array.isArray(group.object_ids)
													? group.object_ids.length
													: 0
											)}
										</strong>
										<code className="wpchill-folders-discovery-group__hash">
											{String(group.hash).slice(0, 12)}
										</code>
									</header>
									<ul
										className={
											viewMode === 'list'
												? 'wpchill-folders-workspace-list'
												: 'wpchill-folders-workspace-grid'
										}
									>
										{(Array.isArray(group.objects)
											? group.objects
											: []
										).map((object) => {
											const id = Number(object.object_id);
											return (
												<li
													key={`${group.hash}-${id}`}
													className="wpchill-folders-workspace-card"
												>
													<div className="wpchill-folders-workspace-card__media">
														{object.thumbnail_url ? (
															<img
																src={
																	object.thumbnail_url
																}
																alt={
																	object.title ||
																	''
																}
															/>
														) : (
															<span className="dashicons dashicons-media-default" />
														)}
													</div>
													<div className="wpchill-folders-workspace-card__body">
														<strong className="wpchill-folders-workspace-card__title">
															{object.title ||
																sprintf(
																	/* translators: %d: attachment id */
																	__(
																		'Attachment #%d',
																		'wpchill-folders'
																	),
																	id
																)}
														</strong>
														{object.mime_type ? (
															<span className="wpchill-folders-workspace-card__mime">
																{
																	object.mime_type
																}
															</span>
														) : null}
													</div>
												</li>
											);
										})}
									</ul>
								</section>
							))}
						</div>
					)
				) : objects.length === 0 ? (
					<p className="wpchill-folders-workspace-main__empty">
						{discoveryView === DISCOVERY_VIEW_UNUSED
							? __('No unused files found.', 'wpchill-folders')
							: isStorageOrganizerView(view, extraSourceGroups)
								? __(
										'Browse this storage connection in the sidebar. Ingested files appear under All, Uncategorized, Favorites, or a media folder.',
										'wpchill-folders'
									)
								: __(
										'No files in this view.',
										'wpchill-folders'
									)}
					</p>
				) : (
					<ul
						className={
							viewMode === 'list'
								? 'wpchill-folders-workspace-list'
								: 'wpchill-folders-workspace-grid'
						}
					>
						{objects.map((object) => {
							const id = Number(object.object_id);
							const favorite = Boolean(object.is_favorite);
							const selected = selectedIds.includes(id);
							const usageCount = Number(object.usage_count) || 0;
							return (
								<li
									key={`${object.object_type}-${id}`}
									className={
										selected
											? 'wpchill-folders-workspace-card is-selected'
											: 'wpchill-folders-workspace-card'
									}
									draggable
									onDragStart={(event) => {
										event.dataTransfer.setData(
											'text/plain',
											String(id)
										);
										event.dataTransfer.effectAllowed =
											'move';
									}}
								>
									<label className="wpchill-folders-workspace-card__select">
										<input
											type="checkbox"
											checked={selected}
											onChange={() => toggleSelected(id)}
										/>
										<span className="screen-reader-text">
											{__(
												'Select file',
												'wpchill-folders'
											)}
										</span>
									</label>
									<div className="wpchill-folders-workspace-card__media">
										{object.thumbnail_url ? (
											<img
												src={object.thumbnail_url}
												alt={object.title || ''}
											/>
										) : (
											<span className="dashicons dashicons-media-default" />
										)}
									</div>
									<div className="wpchill-folders-workspace-card__body">
										<strong className="wpchill-folders-workspace-card__title">
											{object.title ||
												sprintf(
													/* translators: %d: attachment id */
													__(
														'Attachment #%d',
														'wpchill-folders'
													),
													id
												)}
										</strong>
										{object.mime_type ? (
											<span className="wpchill-folders-workspace-card__mime">
												{object.mime_type}
											</span>
										) : null}
										{usageCount > 0 ? (
											<span className="wpchill-folders-workspace-card__usage">
												{sprintf(
													/* translators: %d: known usage count */
													__(
														'Used in %d place(s)',
														'wpchill-folders'
													),
													usageCount
												)}
											</span>
										) : null}
									</div>
									<div className="wpchill-folders-workspace-card__actions">
										<Button
											variant="tertiary"
											onClick={() =>
												openRenameAttachment(object)
											}
										>
											{__('Rename', 'wpchill-folders')}
										</Button>
										<Button
											variant="tertiary"
											onClick={() =>
												openReplaceAttachment(object)
											}
										>
											{__('Replace', 'wpchill-folders')}
										</Button>
										<Button
											className="wpchill-folders-workspace-card__star"
											icon={
												favorite
													? starFilled
													: starEmpty
											}
											label={
												favorite
													? __(
															'Remove favorite',
															'wpchill-folders'
														)
													: __(
															'Add favorite',
															'wpchill-folders'
														)
											}
											onClick={() =>
												onToggleFavorite(object)
											}
											disabled={busyId === id}
										/>
									</div>
								</li>
							);
						})}
					</ul>
				)}

				{discoveryView !== DISCOVERY_VIEW_DUPLICATES &&
				totalPages > 1 ? (
					<div className="wpchill-folders-workspace-pager">
						<Button
							disabled={page <= 1}
							onClick={() => refreshGrid(page - 1)}
						>
							{__('Previous', 'wpchill-folders')}
						</Button>
						<span>
							{sprintf(
								/* translators: 1: current page, 2: total pages */
								__('Page %1$d of %2$d', 'wpchill-folders'),
								page,
								totalPages
							)}
						</span>
						<Button
							disabled={page >= totalPages}
							onClick={() => refreshGrid(page + 1)}
						>
							{__('Next', 'wpchill-folders')}
						</Button>
					</div>
				) : null}
			</section>

			{nameDialog ? (
				<FolderNameDialog
					title={nameDialog.title}
					confirmLabel={nameDialog.confirmLabel}
					initialName={nameDialog.initialName}
					connections={
						nameDialog.showConnectionPicker ? extraSourceGroups : []
					}
					initialConnectionId={nameDialog.connectionId || ''}
					onCancel={() => setNameDialog(null)}
					onSubmit={submitNameDialog}
				/>
			) : null}

			<ConfirmDialog
				isOpen={Boolean(deleteTarget)}
				onConfirm={onConfirmDelete}
				onCancel={() => setDeleteTarget(null)}
			>
				{deleteTarget
					? sprintf(
							/* translators: %s: media folder name */
							__(
								'Delete “%s”? Files in it become Uncategorized.',
								'wpchill-folders'
							),
							deleteTarget.name
						)
					: ''}
			</ConfirmDialog>

			<ConfirmDialog
				isOpen={Boolean(renameTarget)}
				confirmButtonText={__('Rename', 'wpchill-folders')}
				onConfirm={submitRenameAttachment}
				onCancel={() => {
					setRenameTarget(null);
					setRenameValue('');
				}}
			>
				{renameTarget ? (
					<TextControl
						label={__('Filename', 'wpchill-folders')}
						value={renameValue}
						onChange={setRenameValue}
						__nextHasNoMarginBottom
					/>
				) : null}
			</ConfirmDialog>
		</div>
	);
}
