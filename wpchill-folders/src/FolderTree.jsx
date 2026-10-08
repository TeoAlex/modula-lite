import { useState } from '@wordpress/element';
import { DropdownMenu, MenuGroup, MenuItem } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { moreVertical } from '@wordpress/icons';
import { dropTargetView } from './attachmentAssign';
import { mediaFolderCount } from './folderTreeCrud';
import {
	FOLDER_DRAG_TYPE,
	dropPayloadKind,
	folderDropPlacement,
	folderTreeButtonClassName,
} from './folderTreeDrag';
import {
	ROW_ACTION_EVENT,
	ROW_ACTION_SLOT_MEDIA_FOLDER,
	rowActionEventDetail,
} from './rowActions';
import { FOLDER_COLOR_PALETTE } from './foldersEntitlement';
import { folderTransferBadgeVisible } from './folderTransferStatus';

/**
 * @param {Object}                               props                  Props.
 * @param {number}                               props.id               Media folder id.
 * @param {string}                               props.name             Media folder name.
 * @param {Function}                             [props.onCreateChild]  Create child.
 * @param {Function}                             [props.onRename]       Rename.
 * @param {Function}                             [props.onDelete]       Delete.
 * @param {Function}                             [props.onMoveSelected] Move selected.
 * @param {Function}                             [props.onOffload]      Offload this folder.
 * @param {Function}                             [props.onSetColor]     Set or clear the folder colour.
 * @param {Function}                             [props.onDuplicate]    Duplicate this folder tree.
 * @param {Array<{ id: string, label: string }>} [props.hostActions]    Host-registered row actions.
 * @return {import('@wordpress/element').JSX.Element} Overflow menu.
 */
function FolderActions({
	id,
	name,
	onCreateChild,
	onRename,
	onDelete,
	onMoveSelected,
	onOffload,
	onSetColor,
	onDuplicate,
	hostActions = [],
}) {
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
					<MenuItem
						onClick={() => {
							onCreateChild(id);
							onClose();
						}}
					>
						{__('New subfolder', 'wpchill-folders')}
					</MenuItem>
					<MenuItem
						onClick={() => {
							onRename(id, name);
							onClose();
						}}
					>
						{__('Rename', 'wpchill-folders')}
					</MenuItem>
					<MenuItem
						onClick={() => {
							onMoveSelected(id);
							onClose();
						}}
					>
						{__('Move selected here', 'wpchill-folders')}
					</MenuItem>
					{typeof onOffload === 'function' ? (
						<MenuItem
							onClick={() => {
								onOffload(id);
								onClose();
							}}
						>
							{__('Offload this folder', 'wpchill-folders')}
						</MenuItem>
					) : null}
					{typeof onSetColor === 'function'
						? FOLDER_COLOR_PALETTE.map((color) => (
								<MenuItem
									key={color}
									onClick={() => {
										onSetColor(id, color);
										onClose();
									}}
								>
									<span
										className="wpchill-folders-color-swatch"
										style={{ backgroundColor: color }}
										aria-hidden="true"
									/>
									{color}
								</MenuItem>
							))
						: null}
					{typeof onSetColor === 'function' ? (
						<MenuItem
							onClick={() => {
								onSetColor(id, '');
								onClose();
							}}
						>
							{__('Default color', 'wpchill-folders')}
						</MenuItem>
					) : null}
					{typeof onDuplicate === 'function' ? (
						<MenuItem
							onClick={() => {
								onDuplicate(id);
								onClose();
							}}
						>
							{__('Duplicate folder', 'wpchill-folders')}
						</MenuItem>
					) : null}
					{hostActions.map((action) => (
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
					))}
					<MenuItem
						isDestructive
						onClick={() => {
							onDelete(id, name);
							onClose();
						}}
					>
						{__('Delete', 'wpchill-folders')}
					</MenuItem>
				</MenuGroup>
			)}
		</DropdownMenu>
	);
}

/**
 * @param {{ view: 'all'|'uncategorized'|number|null, placement: string }|null} hint Drop hint.
 * @param {number}                                                              id   Media folder id.
 * @return {string} Drop-target class, or empty.
 */
function rowDropClass(hint, id) {
	if (!hint || hint.view !== id) {
		return '';
	}
	if (hint.placement === 'before') {
		return 'is-drop-before';
	}
	if (hint.placement === 'after') {
		return 'is-drop-after';
	}
	return 'is-drop-target';
}

/**
 * Nested media folder tree from REST GET /folders/tree.
 *
 * @param {Object}                                                                              props                  Props.
 * @param {Array}                                                                               props.nodes            Tree nodes.
 * @param {'all'|'uncategorized'|number}                                                        props.selected         Selected view.
 * @param {(view: number) => void}                                                              props.onSelect         Select handler.
 * @param {(view: number, dataTransfer: DataTransfer, placement: string) => void}               props.onTreeDrop       Drop handler.
 * @param {{ view: 'all'|'uncategorized'|number|null, placement: string }|null}                 [props.dropHint]       Highlighted drop.
 * @param {(hint: { view: 'all'|'uncategorized'|number|null, placement: string }|null) => void} [props.onDropHint]     Drop-target highlight.
 * @param {(id: number) => void}                                                                [props.onCreateChild]  Create subfolder.
 * @param {(id: number, name: string) => void}                                                  [props.onRename]       Rename media folder.
 * @param {(id: number, name: string) => void}                                                  [props.onDelete]       Delete media folder.
 * @param {(view: number) => void}                                                              [props.onMoveSelected] Move selected attachments into this folder.
 * @param {(id: number) => void}                                                                [props.onOffload]      Offload this folder onto a storage connection.
 * @param {(id: number, color: string) => void}                                                 [props.onSetColor]     Set or clear the folder colour.
 * @param {(id: number) => void}                                                                [props.onDuplicate]    Duplicate this folder tree.
 * @param {Object|null}                                                                         [props.folderTransfer] Active folder transfer for badge.
 * @param {Array<{ id: string, label: string }>}                                                [props.hostActions]    Host-registered row actions.
 * @return {import('@wordpress/element').JSX.Element|null} Nested list, or null.
 */
export default function FolderTree({
	nodes,
	selected,
	onSelect,
	onTreeDrop,
	dropHint = null,
	onDropHint,
	onCreateChild,
	onRename,
	onDelete,
	onMoveSelected,
	onOffload,
	onSetColor,
	onDuplicate,
	folderTransfer = null,
	hostActions = [],
}) {
	const [draggingId, setDraggingId] = useState(null);

	if (!Array.isArray(nodes) || nodes.length === 0) {
		return null;
	}

	return (
		<ul className="wpchill-folders-tree">
			{nodes.map((node) => {
				const id = Number(node.id);
				const isSelected = selected === id;
				const children = Array.isArray(node.children)
					? node.children
					: [];
				const dropClass = rowDropClass(dropHint, id);

				return (
					<li key={id} className="wpchill-folders-tree__node">
						<div className="wpchill-folders-tree__row">
							<button
								type="button"
								draggable="true"
								className={folderTreeButtonClassName({
									selected: isSelected,
									dropClass,
									dragging: draggingId === id,
								})}
								aria-current={isSelected ? 'true' : undefined}
								data-wpchill-folder={String(id)}
								onClick={() => onSelect(id)}
								onDragStart={(event) => {
									event.dataTransfer.setData(
										FOLDER_DRAG_TYPE,
										String(id)
									);
									event.dataTransfer.setData(
										'text/plain',
										`wpchill-folder:${id}`
									);
									event.dataTransfer.effectAllowed = 'move';
									setDraggingId(id);
								}}
								onDragEnd={() => {
									setDraggingId(null);
								}}
								onDragOver={(event) => {
									event.preventDefault();
									if (!onDropHint) {
										return;
									}
									const kind = dropPayloadKind(
										event.dataTransfer
									);
									const placement =
										kind === 'folder'
											? folderDropPlacement(
													event.clientY,
													event.currentTarget.getBoundingClientRect()
												)
											: 'on';
									onDropHint({
										view: dropTargetView(
											event.currentTarget.dataset
												.wpchillFolder
										),
										placement,
									});
								}}
								onDragLeave={() => {
									if (onDropHint) {
										onDropHint(null);
									}
								}}
								onDrop={(event) => {
									event.preventDefault();
									event.stopPropagation();
									if (onDropHint) {
										onDropHint(null);
									}
									const kind = dropPayloadKind(
										event.dataTransfer
									);
									const placement =
										kind === 'folder'
											? folderDropPlacement(
													event.clientY,
													event.currentTarget.getBoundingClientRect()
												)
											: 'on';
									onTreeDrop(
										id,
										event.dataTransfer,
										placement
									);
								}}
							>
								<span
									className="dashicons dashicons-category"
									aria-hidden="true"
								/>
								{node.color ? (
									<span
										className="wpchill-folders-color-swatch"
										style={{ backgroundColor: node.color }}
										aria-hidden="true"
									/>
								) : null}
								<span className="wpchill-folders-tree__label">
									{node.name}
								</span>
								{folderTransferBadgeVisible(
									folderTransfer,
									id
								) ? (
									<span className="wpchill-folders-transfer-badge">
										{__('Transferring', 'wpchill-folders')}
									</span>
								) : null}
								<span className="wpchill-folders-tree__count">
									{mediaFolderCount(node.object_count)}
								</span>
							</button>
							<FolderActions
								id={id}
								name={String(node.name || '')}
								onCreateChild={onCreateChild}
								onRename={onRename}
								onDelete={onDelete}
								onMoveSelected={onMoveSelected}
								onOffload={onOffload}
								onSetColor={onSetColor}
								onDuplicate={onDuplicate}
								hostActions={hostActions}
							/>
						</div>
						{children.length > 0 ? (
							<FolderTree
								nodes={children}
								selected={selected}
								onSelect={onSelect}
								onTreeDrop={onTreeDrop}
								dropHint={dropHint}
								onDropHint={onDropHint}
								onCreateChild={onCreateChild}
								onRename={onRename}
								onDelete={onDelete}
								onMoveSelected={onMoveSelected}
								onOffload={onOffload}
								onSetColor={onSetColor}
								onDuplicate={onDuplicate}
								folderTransfer={folderTransfer}
								hostActions={hostActions}
							/>
						) : null}
					</li>
				);
			})}
		</ul>
	);
}
