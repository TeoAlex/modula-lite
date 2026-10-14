import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from '@wordpress/element';
import {
	Button,
	DropdownMenu,
	MenuGroup,
	MenuItem,
	Notice,
	SearchControl,
	Spinner,
	__experimentalConfirmDialog as ConfirmDialog,
} from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { moreVertical } from '@wordpress/icons';
import apiFetch from '@wordpress/api-fetch';
import FolderTree from './FolderTree';
import CollectionsPanel from './CollectionsPanel';
import {
	duplicateFolderTreeRequest,
	isFoldersEnabled,
	setFolderColorRequest,
} from './foldersEntitlement';
import FolderNameDialog from './FolderNameDialog';
import {
	applyFolderSelection,
	refreshFolderLibrary,
} from './applyFolderSelection';
import {
	dropTargetView,
	isAssignableDropTarget,
	membershipRequestsForDrop,
	parseAttachmentIds,
	shouldRefreshAfterMove,
} from './attachmentAssign';
import {
	addAsMediaFolderRequest,
	connectionIdForCreate,
	connectionIdForStorageResidenceFolder,
	connectionNewFolderHelpVisible,
	createDialogFromConnectionKebab,
	createFolderRequest,
	deleteFolderRequest,
	mediaFolderCount,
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
import {
	dropPayloadKind,
	isFolderTreeDragSource,
	isInternalDragSource,
	folderMoveRequests,
	parseFolderDragId,
	parseRemoteObjectDrag,
	setFolderDragActive,
	setInternalDragActive,
} from './folderTreeDrag';
import {
	FOLDER_VIEW_ALL,
	FOLDER_VIEW_UNCATEGORIZED,
	preferredFolderViewFromUrlOrChrome,
	resolveFolderView,
	urlHasWpchillFolderParam,
} from './mediaLibraryView';
import {
	nextWidthFromPointer,
	readSidebarChrome,
	shouldRenderExpandControl,
	sidebarHostClassNames,
	sidebarHostStyle,
	syncModalBrowserSidebarWidth,
	writeSidebarChrome,
} from './sidebarChrome';
import { filterFolderTreeByName } from './treeSearch';
import { importDesktopFolderDrop, isDesktopFolderDrop } from './desktopImport';
import SourceGroupTree from './SourceGroupTree';
import LibraryOffloadPanel from './LibraryOffloadPanel';
import CloudDeletePanel from './CloudDeletePanel';
import {
	childrenFromPayload,
	ingestRequest,
	isStorageOrganizerView,
	isStorageResidenceFolderView,
	parseSourceGroupView,
	sourceGroupChildrenRequest,
	sourceGroupPrefixView,
	visibleSourceGroups,
} from './sourceGroups';
import { enqueueFolderOffload, enqueueFolderOnload } from './libraryOffload';
import {
	cancelFolderTransferRequest,
	folderTransferBadgeVisible,
	folderTransferFromPayload,
	pollFolderTransferStatusRequest,
	shouldRefreshLibraryForFolderTransfer,
} from './folderTransferStatus';
import {
	ROW_ACTION_SLOT_MEDIA_FOLDER,
	ROW_ACTION_SLOT_REMOTE_PREFIX,
	rowActionsForSlot,
} from './rowActions';

/**
 * @param {unknown} userId WordPress user id.
 * @return {{ width: number, collapsed: boolean, folderView: 'all'|'uncategorized'|number }}
 */
function readChrome(userId) {
	return readSidebarChrome(
		typeof window !== 'undefined' ? window.localStorage : null,
		userId
	);
}

/**
 * @param {Object}                                                                                                        props                  Props.
 * @param {'all'|'uncategorized'|number}                                                                                  props.initialFolder    Initial view.
 * @param {'grid'|'list'|'modal'}                                                                                         props.libraryMode      Media Library or modal.
 * @param {Object}                                                                                                        [props.mediaFrame]     wp.media frame (modal).
 * @param {number}                                                                                                        [props.userId]         Current WordPress user id.
 * @param {boolean}                                                                                                       [props.storage]        Host storage entitlement.
 * @param {Array<{ id: string, label: string }>}                                                                          [props.sourceGroups]   Registered source groups.
 * @param {{ media_folder?: Array<{ id: string, label: string }>, remote_prefix?: Array<{ id: string, label: string }> }} [props.rowActions]     Host row actions.
 * @param                                                                                                                 props.uploadUrl
 * @param                                                                                                                 props.uploadNonce
 * @param                                                                                                                 props.folders
 * @param                                                                                                                 props.foldersUpsellUrl
 * @return {import('@wordpress/element').JSX.Element} Sidebar navigation.
 */
export default function MediaLibrarySidebar({
	initialFolder,
	libraryMode,
	mediaFrame,
	userId = 0,
	storage = false,
	sourceGroups = [],
	rowActions = {},
	uploadUrl = '',
	uploadNonce = '',
	folders = false,
	foldersUpsellUrl = '',
}) {
	const hostRef = useRef(null);
	const isModal = libraryMode === 'modal';
	const startupEnabled = !isModal;
	const collapseEnabled = !isModal;
	const [status, setStatus] = useState('loading');
	const [tree, setTree] = useState([]);
	const [allCount, setAllCount] = useState(0);
	const [uncategorizedCount, setUncategorizedCount] = useState(0);
	const [treeQuery, setTreeQuery] = useState('');
	const [boot] = useState(() => {
		const stored = readChrome(userId);
		const preferred = startupEnabled
			? preferredFolderViewFromUrlOrChrome({
					search:
						typeof window !== 'undefined'
							? window.location.search
							: '',
					chromeFolderView: stored.folderView,
				})
			: initialFolder;
		return { chrome: stored, preferred };
	});
	const [selected, setSelected] = useState(boot.preferred);
	const visibleTree = filterFolderTreeByName(tree, treeQuery, selected);
	const extraSourceGroups = useMemo(
		() => visibleSourceGroups({ storage, sourceGroups }),
		[storage, sourceGroups]
	);
	const foldersOn = isFoldersEnabled(folders);
	const mediaFolderHostActions = useMemo(
		() => rowActionsForSlot(rowActions, ROW_ACTION_SLOT_MEDIA_FOLDER),
		[rowActions]
	);
	const remotePrefixHostActions = useMemo(
		() => rowActionsForSlot(rowActions, ROW_ACTION_SLOT_REMOTE_PREFIX),
		[rowActions]
	);
	const [sourceChildren, setSourceChildren] = useState({});
	const [expandedPrefixes, setExpandedPrefixes] = useState({});
	const sourceLoadRef = useRef({});
	const [error, setError] = useState('');
	const [dropHint, setDropHint] = useState(null);
	const [nameDialog, setNameDialog] = useState(null);
	const [deleteTarget, setDeleteTarget] = useState(null);
	const [folderTransfer, setFolderTransfer] = useState(null);
	const [chrome, setChrome] = useState(boot.chrome);
	const railWidth = isModal ? chrome.modalWidth : chrome.width;

	const refreshFolderTransferStatus = useCallback(async () => {
		if (storage !== true || extraSourceGroups.length === 0) {
			setFolderTransfer(null);
			return;
		}
		try {
			const payload = await apiFetch(pollFolderTransferStatusRequest());
			const next = folderTransferFromPayload(payload);
			setFolderTransfer((previous) => {
				if (
					shouldRefreshLibraryForFolderTransfer(previous, next) &&
					libraryMode !== 'list'
				) {
					refreshFolderLibrary(selected, mediaFrame);
				}
				return next;
			});
		} catch (err) {
			setFolderTransfer(null);
		}
	}, [extraSourceGroups.length, libraryMode, mediaFrame, selected, storage]);

	useEffect(() => {
		refreshFolderTransferStatus();
		if (storage !== true || extraSourceGroups.length === 0) {
			return undefined;
		}
		const timer = window.setInterval(() => {
			refreshFolderTransferStatus();
		}, 4000);
		return () => window.clearInterval(timer);
	}, [extraSourceGroups.length, refreshFolderTransferStatus, storage]);

	useEffect(() => {
		if (libraryMode === 'modal' || !uploadUrl || !uploadNonce) {
			return undefined;
		}

		let busy = false;
		const onDrop = async (event) => {
			const files = event.dataTransfer?.files;
			if (!isDesktopFolderDrop(files) || busy) {
				return;
			}
			event.preventDefault();
			event.stopPropagation();
			busy = true;
			try {
				const parentId = typeof selected === 'number' ? selected : null;
				await importDesktopFolderDrop(files, {
					parentId,
					uploadUrl,
					uploadNonce,
					apiFetch,
				});
				refreshFolderLibrary(libraryMode, mediaFrame);
				const payload = unwrapTreeResponse(
					await apiFetch(treeRequest())
				);
				setTree(payload.tree);
				setAllCount(payload.allCount);
				setUncategorizedCount(payload.uncategorizedCount);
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
				busy = false;
			}
		};

		const onDragOver = (event) => {
			if (
				event.dataTransfer?.types &&
				Array.from(event.dataTransfer.types).includes('Files')
			) {
				event.preventDefault();
			}
		};

		document.addEventListener('drop', onDrop, true);
		document.addEventListener('dragover', onDragOver, true);
		return () => {
			document.removeEventListener('drop', onDrop, true);
			document.removeEventListener('dragover', onDragOver, true);
		};
	}, [libraryMode, uploadUrl, uploadNonce, selected, mediaFrame]);

	const persistChrome = (next) => {
		if (isModal) {
			if (
				!next ||
				!Object.prototype.hasOwnProperty.call(next, 'modalWidth')
			) {
				return;
			}
			const written = writeSidebarChrome(
				typeof window !== 'undefined' ? window.localStorage : null,
				userId,
				{ modalWidth: next.modalWidth }
			);
			setChrome(written);
			return;
		}
		const written = writeSidebarChrome(
			typeof window !== 'undefined' ? window.localStorage : null,
			userId,
			next
		);
		setChrome(written);
	};

	useLayoutEffect(() => {
		const host = hostRef.current?.closest('aside');
		if (!host) {
			return undefined;
		}
		const style = sidebarHostStyle({
			collapsed: chrome.collapsed,
			width: chrome.width,
			modalWidth: chrome.modalWidth,
			libraryMode,
		});
		host.style.flexBasis = style.flexBasis || '';
		host.style.width = style.width || '';
		host.classList.toggle(
			'is-collapsed',
			sidebarHostClassNames({
				collapsed: chrome.collapsed,
				libraryMode,
			})
				.split(' ')
				.includes('is-collapsed')
		);

		const layout = host.closest('.wpchill-folders-media-layout');
		if (layout) {
			layout.classList.toggle(
				'is-sidebar-collapsed',
				collapseEnabled && chrome.collapsed
			);
		}

		const browser = isModal ? host.closest('.attachments-browser') : null;
		if (browser) {
			syncModalBrowserSidebarWidth(browser, chrome.modalWidth);
		}

		return () => {
			host.classList.remove('is-collapsed');
			host.style.flexBasis = '';
			host.style.width = '';
			if (layout) {
				layout.classList.remove('is-sidebar-collapsed');
			}
			if (
				browser &&
				typeof browser.style?.removeProperty === 'function'
			) {
				browser.style.removeProperty(
					'--wpchill-folders-modal-sidebar-width'
				);
			}
		};
	}, [
		chrome.collapsed,
		chrome.width,
		chrome.modalWidth,
		collapseEnabled,
		isModal,
		libraryMode,
	]);

	const applyView = useCallback(
		(view) => {
			const uploaderOptions = {
				sourceGroups: extraSourceGroups,
				sourceChildren,
				restUrl:
					typeof window !== 'undefined'
						? window.wpchillFoldersMediaLibrary?.restUrl
						: '',
				restNonce:
					typeof window !== 'undefined'
						? window.wpchillFoldersMediaLibrary?.restNonce
						: '',
			};
			if (isStorageOrganizerView(view, extraSourceGroups)) {
				if (libraryMode === 'list') {
					return;
				}
				applyFolderSelection(
					view,
					libraryMode,
					mediaFrame,
					uploaderOptions
				);
				return;
			}
			applyFolderSelection(
				view,
				libraryMode,
				mediaFrame,
				uploaderOptions
			);
		},
		[extraSourceGroups, sourceChildren, libraryMode, mediaFrame]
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
						__('Could not list storage objects.', 'wpchill-folders')
					)
				);
			}
		},
		[]
	);

	const refreshSourceGroupChildren = useCallback(
		async (groupId) => {
			const groupMap = sourceChildren[groupId] || {};
			const parents = Object.keys(groupMap);
			if (parents.length === 0) {
				parents.push('');
			}
			for (const parentKey of parents) {
				const loadKey = sourceGroupPrefixView(groupId, parentKey);
				sourceLoadRef.current[loadKey] = false;
				await loadSourceGroupChildren(groupId, parentKey, {
					force: true,
				});
			}
		},
		[loadSourceGroupChildren, sourceChildren]
	);

	const loadTree = useCallback(
		async (preferredView) => {
			const data = await apiFetch(treeRequest());
			const unwrapped = unwrapTreeResponse(data);
			const nextTree = unwrapped.tree;
			const resolved = isStorageOrganizerView(
				preferredView,
				extraSourceGroups
			)
				? preferredView
				: isStorageResidenceFolderView(preferredView, sourceChildren)
					? preferredView
					: resolveFolderView(preferredView, nextTree);
			setTree(nextTree);
			setAllCount(unwrapped.allCount);
			setUncategorizedCount(unwrapped.uncategorizedCount);
			setSelected(resolved);
			setStatus('ready');
			return { nextTree, resolved };
		},
		[extraSourceGroups, sourceChildren]
	);

	const onSetFolderColor = useCallback(
		async (id, color) => {
			try {
				await apiFetch(setFolderColorRequest(id, color));
				await loadTree(selected);
			} catch (err) {
				setError(
					err?.message ||
						__('Could not set folder color.', 'wpchill-folders')
				);
			}
		},
		[loadTree, selected]
	);

	const onDuplicateFolder = useCallback(
		async (id) => {
			try {
				await apiFetch(duplicateFolderTreeRequest(id));
				await loadTree(selected);
			} catch (err) {
				setError(
					err?.message ||
						__('Could not duplicate folder.', 'wpchill-folders')
				);
			}
		},
		[loadTree, selected]
	);

	const runIngest = useCallback(
		async ({ groupId, key, folderId }) => {
			if (
				typeof groupId !== 'string' ||
				groupId === '' ||
				typeof key !== 'string' ||
				key === '' ||
				key.endsWith('/')
			) {
				return;
			}
			try {
				await apiFetch(ingestRequest(groupId, key, folderId));
				setError('');
				await refreshSourceGroupChildren(groupId);
				try {
					await loadTree(selected);
				} catch (reloadErr) {
					setError(
						restErrorMessage(
							reloadErr,
							__(
								'Could not load media folders.',
								'wpchill-folders'
							)
						)
					);
				}
				if (
					typeof folderId === 'number' &&
					folderId > 0 &&
					shouldRefreshAfterMove({
						currentView: selected,
						targetView: folderId,
					})
				) {
					if (libraryMode === 'list') {
						window.location.reload();
						return;
					}
					refreshFolderLibrary(selected, mediaFrame);
				}
			} catch (err) {
				setError(
					restErrorMessage(
						err,
						__(
							'Could not add the remote object to the Media Library.',
							'wpchill-folders'
						)
					)
				);
			}
		},
		[
			libraryMode,
			loadTree,
			mediaFrame,
			refreshSourceGroupChildren,
			selected,
		]
	);

	useEffect(() => {
		let cancelled = false;
		setStatus('loading');
		loadTree(boot.preferred)
			.then(({ resolved }) => {
				if (cancelled) {
					return;
				}
				applyView(resolved);
				// Persist All only when chrome drove a missing media folder.
				// URL-driven visits must not overwrite a still-valid stored view.
				const search =
					typeof window !== 'undefined' ? window.location.search : '';
				if (
					startupEnabled &&
					!urlHasWpchillFolderParam(search) &&
					resolved !== boot.chrome.folderView
				) {
					const written = writeSidebarChrome(
						typeof window !== 'undefined'
							? window.localStorage
							: null,
						userId,
						{ folderView: resolved }
					);
					setChrome(written);
				}
			})
			.catch((err) => {
				if (!cancelled) {
					setStatus('error');
					setError(
						restErrorMessage(
							err,
							__(
								'Could not load media folders.',
								'wpchill-folders'
							)
						)
					);
				}
			});
		return () => {
			cancelled = true;
		};
	}, [
		boot.preferred,
		boot.chrome.folderView,
		applyView,
		loadTree,
		startupEnabled,
		userId,
	]);

	useEffect(() => {
		extraSourceGroups.forEach((group) => {
			loadSourceGroupChildren(group.id, '');
		});
	}, [extraSourceGroups, loadSourceGroupChildren]);

	useEffect(() => {
		/**
		 * @param {DragEvent} event Drag start.
		 * @return {void}
		 */
		function onDragStart(event) {
			const attachment = event.target?.closest?.('.attachment');
			if (attachment) {
				attachment.setAttribute('draggable', 'true');
				const id = attachment.getAttribute('data-id');
				if (id && event.dataTransfer) {
					event.dataTransfer.setData('text/plain', id);
					event.dataTransfer.effectAllowed = 'move';
				}
			}
			if (isFolderTreeDragSource(event.target)) {
				setFolderDragActive(document, true);
			}
			if (isInternalDragSource(event.target)) {
				setInternalDragActive(document, true);
			}
		}

		/**
		 * @return {void}
		 */
		function onDragEnd() {
			setFolderDragActive(document, false);
			setInternalDragActive(document, false);
		}

		/**
		 * @return {void}
		 */
		function markDraggable() {
			document.querySelectorAll('.attachment[data-id]').forEach((el) => {
				el.setAttribute('draggable', 'true');
			});
		}

		document.addEventListener('dragstart', onDragStart, true);
		document.addEventListener('dragend', onDragEnd, true);
		markDraggable();
		const observer = new MutationObserver(markDraggable);
		observer.observe(document.body, { childList: true, subtree: true });
		return () => {
			document.removeEventListener('dragstart', onDragStart, true);
			document.removeEventListener('dragend', onDragEnd, true);
			observer.disconnect();
			setFolderDragActive(document, false);
			setInternalDragActive(document, false);
		};
	}, []);

	const onSelect = (view) => {
		setSelected(view);
		applyView(view);
		if (isStorageOrganizerView(view, extraSourceGroups)) {
			return;
		}
		if (startupEnabled) {
			persistChrome({ folderView: view });
		}
	};

	const onTogglePrefix = (groupId, prefixKey) => {
		setExpandedPrefixes((prev) => {
			const groupExpanded = prev[groupId] || {};
			const nextOpen = groupExpanded[prefixKey] !== true;
			return {
				...prev,
				[groupId]: {
					...groupExpanded,
					[prefixKey]: nextOpen,
				},
			};
		});
		loadSourceGroupChildren(groupId, prefixKey);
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
		try {
			await loadTree(selected);
		} catch (reloadErr) {
			setError(
				restErrorMessage(
					reloadErr,
					__('Could not load media folders.', 'wpchill-folders')
				)
			);
		}
		if (shouldRefreshAfterMove({ currentView: selected, targetView })) {
			if (libraryMode === 'list') {
				window.location.reload();
				return;
			}
			refreshFolderLibrary(selected, mediaFrame);
		}
	};

	const runFolderMove = async (folderId, placement, targetId) => {
		const result = folderMoveRequests({
			tree,
			folderId,
			placement,
			targetId,
		});
		if (result.reason === 'cycle') {
			setError(
				folderId === targetId
					? __(
							'A media folder cannot be its own parent.',
							'wpchill-folders'
						)
					: __(
							'Cannot move a media folder into one of its descendants.',
							'wpchill-folders'
						)
			);
			return;
		}
		if (result.requests.length === 0) {
			return;
		}
		try {
			for (const request of result.requests) {
				await apiFetch(request);
			}
			setError('');
			await loadTree(selected);
		} catch (err) {
			setError(
				restErrorMessage(
					err,
					__('Could not move the media folder.', 'wpchill-folders')
				)
			);
			try {
				await loadTree(selected);
			} catch (_reloadErr) {
				setError(
					restErrorMessage(
						err,
						__(
							'Could not move the media folder.',
							'wpchill-folders'
						)
					)
				);
			}
		}
	};

	const onTreeDrop = (targetView, dataTransfer, placement) => {
		const folderId = parseFolderDragId(dataTransfer);
		if (folderId) {
			runFolderMove(folderId, placement, targetView);
			return;
		}
		if (dropPayloadKind(dataTransfer) === 'remote-object') {
			const remote = parseRemoteObjectDrag(dataTransfer);
			if (!remote || !isAssignableDropTarget(targetView)) {
				return;
			}
			runIngest({
				groupId: remote.groupId,
				key: remote.key,
				folderId:
					targetView === FOLDER_VIEW_UNCATEGORIZED
						? undefined
						: targetView,
			});
			return;
		}
		if (!isAssignableDropTarget(targetView)) {
			return;
		}
		const objectIds = parseAttachmentIds(
			document,
			dataTransfer?.getData?.('text/plain')
		);
		runMembershipRequests(objectIds, targetView);
	};

	const onMoveSelected = (targetView) => {
		if (!isAssignableDropTarget(targetView)) {
			return;
		}
		const objectIds = parseAttachmentIds(document);
		runMembershipRequests(objectIds, targetView);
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
			if (isStorageOrganizerView(selected, extraSourceGroups)) {
				const parsed = parseSourceGroupView(
					selected,
					extraSourceGroups
				);
				if (parsed) {
					refreshSourceGroupChildren(parsed.groupId);
				}
				return;
			}
			const id = Number(event.detail?.id);
			if (typeof selected === 'number' && selected > 0 && id > 0) {
				runMembershipRequests([id], selected);
			}
		}

		window.addEventListener('wpchill-folders-uploaded', onUploaded);
		return () => {
			window.removeEventListener('wpchill-folders-uploaded', onUploaded);
		};
	}, [extraSourceGroups, refreshSourceGroupChildren, selected]);

	const openCreate = (parentId) => {
		const nested = parentId !== undefined && parentId !== null;
		const createParentId = nested ? parentId : parentIdForCreate(selected);
		const selectedConnectionId = nested
			? ''
			: connectionIdForCreate({
					selectedView: selected,
					sourceGroups: extraSourceGroups,
					storage,
					sourceChildren,
				}) || '';
		setNameDialog({
			type: 'create',
			parentId: createParentId,
			connectionId: selectedConnectionId,
			refreshConnectionId:
				selectedConnectionId ||
				connectionIdForStorageResidenceFolder(
					createParentId,
					sourceChildren
				) ||
				'',
			showConnectionPicker:
				!nested &&
				shouldShowConnectionPicker({
					storage,
					sourceGroups: extraSourceGroups,
					selectedView: selected,
					sourceChildren,
				}),
			helpVisible: false,
			title: __('New media folder', 'wpchill-folders'),
			confirmLabel: __('Create', 'wpchill-folders'),
			initialName: '',
		});
	};

	const openCreateOnConnection = (connectionId) => {
		const dialog = createDialogFromConnectionKebab(connectionId);
		setNameDialog({
			type: 'create',
			parentId: dialog.parentId,
			connectionId: dialog.connectionId,
			refreshConnectionId: dialog.connectionId,
			showConnectionPicker: dialog.showConnectionPicker,
			helpVisible: dialog.helpVisible,
			title: __('New media folder', 'wpchill-folders'),
			confirmLabel: __('Create', 'wpchill-folders'),
			initialName: '',
		});
	};

	const runAddAsMediaFolder = useCallback(
		async (groupId, prefixKey) => {
			try {
				await apiFetch(
					addAsMediaFolderRequest({
						connectionId: groupId,
						remotePrefix: prefixKey,
					})
				);
				setError('');
				await loadTree(selected);
				await refreshSourceGroupChildren(groupId);
			} catch (err) {
				setError(
					restErrorMessage(
						err,
						__(
							'Could not add that prefix as a media folder.',
							'wpchill-folders'
						)
					)
				);
			}
		},
		[loadTree, refreshSourceGroupChildren, selected]
	);

	const openRename = (id, name) => {
		setNameDialog({
			type: 'rename',
			id,
			title: __('Rename media folder', 'wpchill-folders'),
			confirmLabel: __('Rename', 'wpchill-folders'),
			initialName: name,
		});
	};

	const submitNameDialog = async (rawName, connectionId = '') => {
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
						connectionId:
							typeof connectionId === 'string'
								? connectionId
								: '',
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
			const refreshId =
				(typeof connectionId === 'string' && connectionId !== ''
					? connectionId
					: '') ||
				(typeof nameDialog.refreshConnectionId === 'string'
					? nameDialog.refreshConnectionId
					: '');
			if (nameDialog.type === 'create' && refreshId !== '') {
				await refreshSourceGroupChildren(refreshId);
			} else if (isStorageOrganizerView(selected, extraSourceGroups)) {
				const parsed = parseSourceGroupView(
					selected,
					extraSourceGroups
				);
				if (parsed) {
					await refreshSourceGroupChildren(parsed.groupId);
				}
			} else if (isStorageResidenceFolderView(selected, sourceChildren)) {
				const groupId = connectionIdForStorageResidenceFolder(
					selected,
					sourceChildren
				);
				if (groupId) {
					await refreshSourceGroupChildren(groupId);
				}
			}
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
			for (const group of extraSourceGroups) {
				await refreshSourceGroupChildren(group.id);
			}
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

	const onOffloadFolder = async (folderId) => {
		if (extraSourceGroups.length === 0) {
			setError(__('Add a storage connection first.', 'wpchill-folders'));
			return;
		}
		if (extraSourceGroups.length > 1) {
			setError(
				__(
					'Select a storage connection under Library offload, then use Offload this folder.',
					'wpchill-folders'
				)
			);
			return;
		}
		const connectionId = extraSourceGroups[0].id;
		try {
			setError('');
			await enqueueFolderOffload(apiFetch, folderId, connectionId);
			await loadTree(selected);
			await refreshSourceGroupChildren(connectionId);
			await refreshFolderTransferStatus();
			refreshFolderLibrary(selected, mediaFrame);
		} catch (err) {
			setError(
				restErrorMessage(
					err,
					__(
						'Could not offload this media folder.',
						'wpchill-folders'
					)
				)
			);
		}
	};

	const onOnloadFolder = async (folderId) => {
		try {
			setError('');
			await enqueueFolderOnload(apiFetch, folderId);
			await loadTree(selected);
			for (const group of extraSourceGroups) {
				await refreshSourceGroupChildren(group.id);
			}
			await refreshFolderTransferStatus();
			refreshFolderLibrary(selected, mediaFrame);
		} catch (err) {
			setError(
				restErrorMessage(
					err,
					__('Could not onload this media folder.', 'wpchill-folders')
				)
			);
		}
	};

	const onCancelFolderTransfer = async () => {
		try {
			await apiFetch(cancelFolderTransferRequest());
			await refreshFolderTransferStatus();
			await loadTree(selected);
			for (const group of extraSourceGroups) {
				await refreshSourceGroupChildren(group.id);
			}
		} catch (err) {
			setError(
				restErrorMessage(
					err,
					__(
						'Could not cancel the folder transfer.',
						'wpchill-folders'
					)
				)
			);
		}
	};

	const specialButtonClass = (view) => {
		const classes = ['wpchill-folders-tree__button'];
		if (selected === view) {
			classes.push('is-selected');
		}
		if (dropHint?.view === view) {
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
			if (dropPayloadKind(event.dataTransfer) === 'folder') {
				return;
			}
			if (!isAssignableDropTarget(view)) {
				return;
			}
			event.preventDefault();
			setDropHint({
				view: dropTargetView(event.currentTarget.dataset.wpchillFolder),
				placement: 'on',
			});
		},
		onDragLeave: () => setDropHint(null),
		onDrop: (event) => {
			event.preventDefault();
			setDropHint(null);
			if (parseFolderDragId(event.dataTransfer)) {
				return;
			}
			onTreeDrop(view, event.dataTransfer, 'on');
		},
	});

	const onResizePointerDown = (event) => {
		event.preventDefault();
		const startX = event.clientX;
		const startWidth = railWidth;
		const onMove = (moveEvent) => {
			const nextWidth = nextWidthFromPointer({
				startWidth,
				startX,
				clientX: moveEvent.clientX,
			});
			setChrome((prev) =>
				isModal
					? { ...prev, modalWidth: nextWidth }
					: { ...prev, width: nextWidth, collapsed: false }
			);
		};
		const onUp = (upEvent) => {
			document.removeEventListener('mousemove', onMove);
			document.removeEventListener('mouseup', onUp);
			const nextWidth = nextWidthFromPointer({
				startWidth,
				startX,
				clientX: upEvent.clientX,
			});
			if (isModal) {
				persistChrome({ modalWidth: nextWidth });
				return;
			}
			persistChrome({
				width: nextWidth,
				collapsed: false,
			});
		};
		document.addEventListener('mousemove', onMove);
		document.addEventListener('mouseup', onUp);
	};

	return (
		<>
			{shouldRenderExpandControl({
				collapsed: chrome.collapsed,
				libraryMode,
			}) ? (
				<button
					type="button"
					className="wpchill-folders-sidebar__expand"
					aria-label={__('Expand media folders', 'wpchill-folders')}
					onClick={() =>
						persistChrome({
							width: chrome.width,
							collapsed: false,
						})
					}
				>
					<span
						className="dashicons dashicons-arrow-right-alt2"
						aria-hidden="true"
					/>
				</button>
			) : null}
			{!collapseEnabled || !chrome.collapsed ? (
				<button
					type="button"
					className="wpchill-folders-sidebar__resize"
					aria-label={__('Resize media folders', 'wpchill-folders')}
					onMouseDown={onResizePointerDown}
				/>
			) : null}
			<nav
				ref={hostRef}
				className="wpchill-folders-sidebar__nav"
				aria-label={__('Media folders', 'wpchill-folders')}
			>
				<div className="wpchill-folders-sidebar__toolbar">
					<Button
						variant="secondary"
						size="small"
						onClick={() => openCreate()}
					>
						{__('New folder', 'wpchill-folders')}
					</Button>
					{collapseEnabled ? (
						<button
							type="button"
							className="wpchill-folders-sidebar__collapse"
							aria-label={__(
								'Collapse media folders',
								'wpchill-folders'
							)}
							onClick={() =>
								persistChrome({
									width: chrome.width,
									collapsed: true,
								})
							}
						>
							<span
								className="dashicons dashicons-arrow-left-alt2"
								aria-hidden="true"
							/>
						</button>
					) : null}
				</div>

				<div className="wpchill-folders-sidebar__search">
					<SearchControl
						label={__('Search media folders', 'wpchill-folders')}
						placeholder={__(
							'Search media folders',
							'wpchill-folders'
						)}
						value={treeQuery}
						onChange={setTreeQuery}
						__nextHasNoMarginBottom
					/>
				</div>

				{!foldersOn ? (
					<CollectionsPanel
						folders={false}
						upsellUrl={foldersUpsellUrl}
						onSelect={() => {}}
					/>
				) : null}

				{error ? (
					<p className="wpchill-folders-sidebar__error" role="alert">
						{error}
					</p>
				) : null}

				<div className="wpchill-folders-sidebar__scroll">
					<ul className="wpchill-folders-special-views">
						<li>
							<button
								type="button"
								className={specialButtonClass(FOLDER_VIEW_ALL)}
								aria-current={
									selected === FOLDER_VIEW_ALL
										? 'true'
										: undefined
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
								<span className="wpchill-folders-tree__count">
									{mediaFolderCount(allCount)}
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
									{...specialDropHandlers(
										FOLDER_VIEW_UNCATEGORIZED
									)}
								>
									<span
										className="dashicons dashicons-category"
										aria-hidden="true"
									/>
									<span className="wpchill-folders-tree__label">
										{__('Uncategorized', 'wpchill-folders')}
									</span>
									<span className="wpchill-folders-tree__count">
										{mediaFolderCount(uncategorizedCount)}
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

					{extraSourceGroups.length > 0 ? (
						<ul className="wpchill-folders-source-groups">
							{extraSourceGroups.map((group) => {
								const groupMap = sourceChildren[group.id] || {};
								const rootNodes = groupMap[''] || [];
								return (
									<li key={group.id}>
										<div className="wpchill-folders-tree__row">
											<button
												type="button"
												className={specialButtonClass(
													group.id
												)}
												aria-current={
													selected === group.id
														? 'true'
														: undefined
												}
												onClick={() =>
													onSelect(group.id)
												}
											>
												<span
													className="dashicons dashicons-cloud"
													aria-hidden="true"
												/>
												<span className="wpchill-folders-tree__label">
													{group.label}
												</span>
											</button>
											<DropdownMenu
												icon={moreVertical}
												label={__(
													'Storage connection actions',
													'wpchill-folders'
												)}
												toggleProps={{
													className:
														'wpchill-folders-tree__menu',
													size: 'small',
												}}
											>
												{({ onClose }) => (
													<MenuGroup>
														<MenuItem
															onClick={() => {
																openCreateOnConnection(
																	group.id
																);
																onClose();
															}}
														>
															{__(
																'New folder',
																'wpchill-folders'
															)}
														</MenuItem>
													</MenuGroup>
												)}
											</DropdownMenu>
										</div>
										<SourceGroupTree
											groupId={group.id}
											nodes={rootNodes}
											selected={selected}
											onSelect={onSelect}
											childrenByParent={groupMap}
											expandedKeys={
												expandedPrefixes[group.id] || {}
											}
											onTogglePrefix={(prefixKey) =>
												onTogglePrefix(
													group.id,
													prefixKey
												)
											}
											onIngest={runIngest}
											onAddAsMediaFolder={
												shouldShowAddAsMediaFolder({
													storage,
												})
													? runAddAsMediaFolder
													: undefined
											}
											hostActions={
												remotePrefixHostActions
											}
											mediaFolderHostActions={
												mediaFolderHostActions
											}
											onCreateChild={openCreate}
											onRename={openRename}
											onDelete={(id, name) =>
												setDeleteTarget({ id, name })
											}
											onOnload={
												storage
													? onOnloadFolder
													: undefined
											}
											folderTransfer={folderTransfer}
										/>
									</li>
								);
							})}
						</ul>
					) : null}

					{status === 'loading' ? (
						<div
							className="wpchill-folders-sidebar__status"
							role="status"
						>
							<Spinner />
							<span>
								{__(
									'Loading media folders…',
									'wpchill-folders'
								)}
							</span>
						</div>
					) : null}

					{status === 'error' && !error ? (
						<p
							className="wpchill-folders-sidebar__status"
							role="alert"
						>
							{__(
								'Could not load media folders.',
								'wpchill-folders'
							)}
						</p>
					) : null}

					{status === 'ready' && tree.length === 0 ? (
						<p className="wpchill-folders-sidebar__status">
							{__('No media folders yet.', 'wpchill-folders')}
						</p>
					) : null}

					{status === 'ready' && tree.length > 0 ? (
						<>
							<FolderTree
								nodes={visibleTree}
								selected={selected}
								onSelect={onSelect}
								onTreeDrop={onTreeDrop}
								dropHint={dropHint}
								onDropHint={setDropHint}
								onCreateChild={openCreate}
								onRename={openRename}
								onDelete={(id, name) =>
									setDeleteTarget({ id, name })
								}
								onMoveSelected={onMoveSelected}
								onOffload={
									extraSourceGroups.length > 0
										? onOffloadFolder
										: undefined
								}
								folderTransfer={folderTransfer}
								hostActions={mediaFolderHostActions}
								onSetColor={
									foldersOn ? onSetFolderColor : undefined
								}
								onDuplicate={
									foldersOn ? onDuplicateFolder : undefined
								}
							/>
							{visibleTree.length > 0 ? (
								<div
									className={[
										'wpchill-folders-tree__root-drop',
										dropHint?.placement === 'root'
											? 'is-drop-target'
											: '',
									]
										.filter(Boolean)
										.join(' ')}
									onDragOver={(event) => {
										event.preventDefault();
										if (
											dropPayloadKind(
												event.dataTransfer
											) === 'attachment'
										) {
											return;
										}
										setDropHint({
											view: null,
											placement: 'root',
										});
									}}
									onDragLeave={() => setDropHint(null)}
									onDrop={(event) => {
										event.preventDefault();
										setDropHint(null);
										const folderId = parseFolderDragId(
											event.dataTransfer
										);
										if (!folderId) {
											return;
										}
										runFolderMove(folderId, 'root', null);
									}}
								>
									{__(
										'Drop here to move to root',
										'wpchill-folders'
									)}
								</div>
							) : null}
						</>
					) : null}
				</div>

				<LibraryOffloadPanel
					sourceGroups={extraSourceGroups}
					selected={selected}
					libraryMode={libraryMode}
					mediaFrame={mediaFrame}
					onFolderOffloadQueued={async () => {
						await loadTree(FOLDER_VIEW_ALL);
						for (const group of extraSourceGroups) {
							await refreshSourceGroupChildren(group.id);
						}
						await refreshFolderTransferStatus();
					}}
				/>

				{folderTransfer && folderTransfer.status === 'running' ? (
					<div className="wpchill-folders-sidebar__transfer-notice">
						<Notice status="info" isDismissible={false}>
							{__(
								'Folder transfer running in the background. You can close this tab.',
								'wpchill-folders'
							)}{' '}
							{`${folderTransfer.processed + folderTransfer.skipped + folderTransfer.failed}/${folderTransfer.total}`}
						</Notice>
						<Button
							variant="secondary"
							onClick={onCancelFolderTransfer}
						>
							{__('Cancel transfer', 'wpchill-folders')}
						</Button>
					</div>
				) : null}

				<CloudDeletePanel
					sourceGroups={extraSourceGroups}
					selected={selected}
					libraryMode={libraryMode}
					mediaFrame={mediaFrame}
					storage={storage}
				/>

				{nameDialog ? (
					<FolderNameDialog
						title={nameDialog.title}
						confirmLabel={nameDialog.confirmLabel}
						initialName={nameDialog.initialName}
						connections={
							nameDialog.type === 'create' &&
							nameDialog.showConnectionPicker
								? extraSourceGroups
								: []
						}
						initialConnectionId={nameDialog.connectionId || ''}
						helpText={
							nameDialog.type === 'create' &&
							connectionNewFolderHelpVisible(nameDialog)
								? __(
										'This folder will live on this storage connection. It stays empty in WordPress until you upload into it.',
										'wpchill-folders'
									)
								: ''
						}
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
		</>
	);
}
