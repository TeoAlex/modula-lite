import { DropdownMenu, MenuGroup, MenuItem } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { moreVertical } from '@wordpress/icons';
import {
	ROW_ACTION_EVENT,
	ROW_ACTION_SLOT_MEDIA_FOLDER,
	ROW_ACTION_SLOT_REMOTE_PREFIX,
	rowActionEventDetail,
} from './rowActions';
import {
	REMOTE_OBJECT_DRAG_TYPE,
	serializeRemoteObjectDrag,
} from './folderTreeDrag';
import {
	ingestedBadgeVisible,
	sourceGroupChildView,
	sourceGroupPrefixView,
} from './sourceGroups';
import { folderTransferBadgeVisible } from './folderTransferStatus';

/**
 * @param {Object}                                       props                      Props.
 * @param {string}                                       props.groupId              Source group id.
 * @param {string}                                       props.prefixKey            Remote prefix key.
 * @param {(groupId: string, prefixKey: string) => void} [props.onAddAsMediaFolder] Add as media folder.
 * @param {Array<{ id: string, label: string }>}         [props.hostActions]        Host row actions.
 * @return {import('@wordpress/element').JSX.Element|null} Overflow menu, or null.
 */
function RemotePrefixActions({
	groupId,
	prefixKey,
	onAddAsMediaFolder,
	hostActions = [],
}) {
	const hasHost = Array.isArray(hostActions) && hostActions.length > 0;
	const canAdd = typeof onAddAsMediaFolder === 'function';
	if (!canAdd && !hasHost) {
		return null;
	}

	return (
		<DropdownMenu
			icon={moreVertical}
			label={__('Remote prefix actions', 'wpchill-folders')}
			toggleProps={{
				className: 'wpchill-folders-tree__menu',
				size: 'small',
			}}
		>
			{({ onClose }) => (
				<MenuGroup>
					{canAdd ? (
						<MenuItem
							onClick={() => {
								onAddAsMediaFolder(groupId, prefixKey);
								onClose();
							}}
						>
							{__('Add as media folder', 'wpchill-folders')}
						</MenuItem>
					) : null}
					{hasHost
						? hostActions.map((action) => (
								<MenuItem
									key={action.id}
									onClick={() => {
										window.dispatchEvent(
											new CustomEvent(ROW_ACTION_EVENT, {
												detail: rowActionEventDetail({
													actionId: action.id,
													slot: ROW_ACTION_SLOT_REMOTE_PREFIX,
													targetId:
														sourceGroupPrefixView(
															groupId,
															prefixKey
														),
												}),
											})
										);
										onClose();
									}}
								>
									{action.label}
								</MenuItem>
							))
						: null}
				</MenuGroup>
			)}
		</DropdownMenu>
	);
}

/**
 * @param {Object}                               props                 Props.
 * @param {number}                               props.id              Media folder id.
 * @param {string}                               props.name            Media folder name.
 * @param {Function}                             [props.onCreateChild] Create nested media folder.
 * @param {Function}                             [props.onRename]      Rename.
 * @param {Function}                             [props.onDelete]      Delete.
 * @param {Array<{ id: string, label: string }>} [props.hostActions]   Host row actions.
 * @param                                        props.onOnload
 * @return {import('@wordpress/element').JSX.Element} Overflow menu.
 */
function StorageResidenceFolderActions({
	id,
	name,
	onCreateChild,
	onRename,
	onDelete,
	onOnload,
	hostActions = [],
}) {
	const hasHost = Array.isArray(hostActions) && hostActions.length > 0;
	if (
		typeof onCreateChild !== 'function' &&
		typeof onRename !== 'function' &&
		typeof onDelete !== 'function' &&
		typeof onOnload !== 'function' &&
		!hasHost
	) {
		return null;
	}

	return (
		<DropdownMenu
			icon={moreVertical}
			label={__('Media folder actions', 'wpchill-folders')}
			toggleProps={{
				className: 'wpchill-folders-tree__menu',
				size: 'small',
			}}
		>
			{({ onClose }) => (
				<MenuGroup>
					{typeof onOnload === 'function' ? (
						<MenuItem
							onClick={() => {
								onOnload(id);
								onClose();
							}}
						>
							{__('Onload this folder', 'wpchill-folders')}
						</MenuItem>
					) : null}
					{typeof onCreateChild === 'function' ? (
						<MenuItem
							onClick={() => {
								onCreateChild(id);
								onClose();
							}}
						>
							{__('New subfolder', 'wpchill-folders')}
						</MenuItem>
					) : null}
					{typeof onRename === 'function' ? (
						<MenuItem
							onClick={() => {
								onRename(id, name);
								onClose();
							}}
						>
							{__('Rename', 'wpchill-folders')}
						</MenuItem>
					) : null}
					{typeof onDelete === 'function' ? (
						<MenuItem
							onClick={() => {
								onDelete(id, name);
								onClose();
							}}
						>
							{__('Delete', 'wpchill-folders')}
						</MenuItem>
					) : null}
					{hasHost
						? hostActions.map((action) => (
								<MenuItem
									key={action.id}
									onClick={() => {
										window.dispatchEvent(
											new CustomEvent(ROW_ACTION_EVENT, {
												detail: rowActionEventDetail({
													actionId: action.id,
													slot: ROW_ACTION_SLOT_MEDIA_FOLDER,
													targetId: id,
												}),
											})
										);
										onClose();
									}}
								>
									{action.label}
								</MenuItem>
							))
						: null}
				</MenuGroup>
			)}
		</DropdownMenu>
	);
}

/**
 * @param {Object}                                           props           Props.
 * @param {string}                                           props.groupId   Source group id.
 * @param {string}                                           props.objectKey Remote object key.
 * @param {boolean}                                          props.ingested  Whether already ingested.
 * @param {(args: { groupId: string, key: string }) => void} props.onIngest  Ingest handler.
 * @return {import('@wordpress/element').JSX.Element} Overflow menu.
 */
function RemoteObjectActions({ groupId, objectKey, ingested, onIngest }) {
	return (
		<DropdownMenu
			icon={moreVertical}
			label={__('Remote object actions', 'wpchill-folders')}
			toggleProps={{
				className: 'wpchill-folders-tree__menu',
				size: 'small',
			}}
		>
			{({ onClose }) => (
				<MenuGroup>
					<MenuItem
						disabled={ingested}
						onClick={() => {
							onIngest({ groupId, key: objectKey });
							onClose();
						}}
					>
						{__('Add to Media Library', 'wpchill-folders')}
					</MenuItem>
				</MenuGroup>
			)}
		</DropdownMenu>
	);
}

/**
 * Live remote prefixes and objects under a storage connection source group.
 *
 * @param {Object}                                                                                                       props                          Props.
 * @param {string}                                                                                                       props.groupId                  Source group id.
 * @param {Array<{ key: string, name: string, kind: 'prefix'|'object'|'folder', ingested: boolean, folderId?: number }>} props.nodes                    Children.
 * @param {unknown}                                                                                                      props.selected                 Selected view.
 * @param {(view: string|number) => void}                                                                                props.onSelect                 Select handler.
 * @param {Object<string, Array>}                                                                                        props.childrenByParent         Loaded children keyed by remote prefix.
 * @param {Object<string, boolean>}                                                                                      props.expandedKeys             Expanded remote prefixes.
 * @param {(prefixKey: string) => void}                                                                                  props.onTogglePrefix           Expand/collapse a remote prefix.
 * @param {(args: { groupId: string, key: string }) => void}                                                             [props.onIngest]               Explicit ingest.
 * @param {(groupId: string, prefixKey: string) => void}                                                                 [props.onAddAsMediaFolder]     Add as media folder.
 * @param {Array<{ id: string, label: string }>}                                                                         [props.hostActions]            Host remote-prefix row actions.
 * @param {Array<{ id: string, label: string }>}                                                                         [props.mediaFolderHostActions] Host media-folder row actions.
 * @param {Function}                                                                                                     [props.onCreateChild]          Create nested media folder.
 * @param {Function}                                                                                                     [props.onRename]               Rename a storage-residence media folder.
 * @param {Function}                                                                                                     [props.onDelete]               Delete a storage-residence media folder.
 * @param {Function}                                                                                                     [props.onOnload]               Onload this folder back to local.
 * @param {Object|null}                                                                                                  [props.folderTransfer]         Active folder transfer for badge.
 * @return {import('@wordpress/element').JSX.Element|null} Nested list, or null.
 */
export default function SourceGroupTree({
	groupId,
	nodes,
	selected,
	onSelect,
	childrenByParent,
	expandedKeys,
	onTogglePrefix,
	onIngest,
	onAddAsMediaFolder,
	hostActions = [],
	mediaFolderHostActions = [],
	onCreateChild,
	onRename,
	onDelete,
	onOnload,
	folderTransfer = null,
}) {
	if (!Array.isArray(nodes) || nodes.length === 0) {
		return null;
	}

	return (
		<ul className="wpchill-folders-tree wpchill-folders-source-group-tree">
			{nodes.map((node) => {
				const isFolder = node.kind === 'folder';
				const isPrefix = node.kind === 'prefix';
				const isBranch = isPrefix || isFolder;
				const view = isBranch
					? sourceGroupChildView(groupId, node)
					: '';
				const isSelected = isBranch && selected === view;
				const isExpanded = isBranch && expandedKeys[node.key] === true;
				const nested = isBranch ? childrenByParent[node.key] || [] : [];
				const showBadge =
					node.kind === 'object' &&
					ingestedBadgeVisible(node.ingested);

				return (
					<li key={node.key} className="wpchill-folders-tree__node">
						<div className="wpchill-folders-tree__row">
							{isBranch ? (
								<button
									type="button"
									className="wpchill-folders-tree__caret"
									aria-expanded={
										isExpanded ? 'true' : 'false'
									}
									aria-label={
										isExpanded
											? __('Collapse', 'wpchill-folders')
											: __('Expand', 'wpchill-folders')
									}
									onClick={() => onTogglePrefix(node.key)}
								>
									<span
										className={
											isExpanded
												? 'dashicons dashicons-arrow-down'
												: 'dashicons dashicons-arrow-right'
										}
										aria-hidden="true"
									/>
								</button>
							) : (
								<span
									className="wpchill-folders-tree__caret-spacer"
									aria-hidden="true"
								/>
							)}
							{isBranch ? (
								<button
									type="button"
									className={
										isSelected
											? 'wpchill-folders-tree__button is-selected'
											: 'wpchill-folders-tree__button'
									}
									aria-current={
										isSelected ? 'true' : undefined
									}
									onClick={() => onSelect(view)}
								>
									<span
										className="dashicons dashicons-portfolio"
										aria-hidden="true"
									/>
									<span className="wpchill-folders-tree__label">
										{node.name}
									</span>
									{isFolder &&
									folderTransferBadgeVisible(
										folderTransfer,
										node.folderId
									) ? (
										<span className="wpchill-folders-transfer-badge">
											{__(
												'Transferring',
												'wpchill-folders'
											)}
										</span>
									) : null}
								</button>
							) : (
								<span
									className="wpchill-folders-tree__button wpchill-folders-tree__object"
									draggable="true"
									data-wpchill-remote-key={node.key}
									data-wpchill-source-group={groupId}
									onDragStart={(event) => {
										if (!event.dataTransfer) {
											return;
										}
										const payload =
											serializeRemoteObjectDrag({
												groupId,
												key: node.key,
											});
										event.dataTransfer.setData(
											REMOTE_OBJECT_DRAG_TYPE,
											payload
										);
										event.dataTransfer.setData(
											'text/plain',
											payload
										);
										event.dataTransfer.effectAllowed =
											'copyMove';
									}}
								>
									<span
										className="dashicons dashicons-media-default"
										aria-hidden="true"
									/>
									<span className="wpchill-folders-tree__label">
										{node.name}
									</span>
									{showBadge ? (
										<span className="wpchill-folders-ingested-badge">
											{__('Ingested', 'wpchill-folders')}
										</span>
									) : null}
								</span>
							)}
							{isFolder ? (
								<StorageResidenceFolderActions
									id={node.folderId}
									name={node.name}
									onCreateChild={onCreateChild}
									onRename={onRename}
									onDelete={onDelete}
									onOnload={onOnload}
									hostActions={mediaFolderHostActions}
								/>
							) : isPrefix ? (
								<RemotePrefixActions
									groupId={groupId}
									prefixKey={node.key}
									onAddAsMediaFolder={onAddAsMediaFolder}
									hostActions={hostActions}
								/>
							) : typeof onIngest === 'function' ? (
								<RemoteObjectActions
									groupId={groupId}
									objectKey={node.key}
									ingested={node.ingested === true}
									onIngest={onIngest}
								/>
							) : null}
						</div>
						{isBranch && isExpanded ? (
							<SourceGroupTree
								groupId={groupId}
								nodes={nested}
								selected={selected}
								onSelect={onSelect}
								childrenByParent={childrenByParent}
								expandedKeys={expandedKeys}
								onTogglePrefix={onTogglePrefix}
								onIngest={onIngest}
								onAddAsMediaFolder={onAddAsMediaFolder}
								hostActions={hostActions}
								mediaFolderHostActions={mediaFolderHostActions}
								onCreateChild={onCreateChild}
								onRename={onRename}
								onDelete={onDelete}
								onOnload={onOnload}
								folderTransfer={folderTransfer}
							/>
						) : null}
					</li>
				);
			})}
		</ul>
	);
}
