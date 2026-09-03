import { DropdownMenu, MenuGroup, MenuItem } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { moreVertical } from '@wordpress/icons';
import { dropTargetView } from './attachmentAssign';

/**
 * @param {Object}   props Props.
 * @param {number}   props.id Media folder id.
 * @param {string}   props.name Media folder name.
 * @param {Function} [props.onCreateChild] Create child.
 * @param {Function} [props.onRename] Rename.
 * @param {Function} [props.onDelete] Delete.
 * @param {Function} [props.onMoveSelected] Move selected.
 * @return {import('@wordpress/element').JSX.Element} Overflow menu.
 */
function FolderActions({
	id,
	name,
	onCreateChild,
	onRename,
	onDelete,
	onMoveSelected,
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
 * Nested media folder tree from REST GET /folders/tree.
 *
 * @param {Object}                       props            Props.
 * @param {Array}                        props.nodes      Tree nodes.
 * @param {'all'|'uncategorized'|number} props.selected   Selected view.
 * @param {(view: number) => void}       props.onSelect   Select handler.
 * @param {(view: 'all'|'uncategorized'|number, extraId?: unknown) => void} props.onDrop Drop handler.
 * @param {'all'|'uncategorized'|number|null} [props.dropTarget] Highlighted drop view.
 * @param {(view: 'all'|'uncategorized'|number|null) => void} [props.onDropTarget] Drop-target highlight.
 * @param {(id: number) => void}         [props.onCreateChild] Create subfolder.
 * @param {(id: number, name: string) => void} [props.onRename] Rename media folder.
 * @param {(id: number, name: string) => void} [props.onDelete] Delete media folder.
 * @param {(view: number) => void}       [props.onMoveSelected] Move selected attachments into this folder.
 * @return {import('@wordpress/element').JSX.Element|null} Nested list, or null.
 */
export default function FolderTree({
	nodes,
	selected,
	onSelect,
	onDrop,
	dropTarget = null,
	onDropTarget,
	onCreateChild,
	onRename,
	onDelete,
	onMoveSelected,
}) {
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
				const isDropTarget = dropTarget === id;

				return (
					<li key={id} className="wpchill-folders-tree__node">
						<div className="wpchill-folders-tree__row">
							<button
								type="button"
								className={[
									'wpchill-folders-tree__button',
									isSelected ? 'is-selected' : '',
									isDropTarget ? 'is-drop-target' : '',
								]
									.filter(Boolean)
									.join(' ')}
								aria-current={isSelected ? 'true' : undefined}
								data-wpchill-folder={String(id)}
								onClick={() => onSelect(id)}
								onDragOver={(event) => {
									event.preventDefault();
									if (onDropTarget) {
										onDropTarget(
											dropTargetView(
												event.currentTarget.dataset
													.wpchillFolder
											)
										);
									}
								}}
								onDragLeave={() => {
									if (onDropTarget) {
										onDropTarget(null);
									}
								}}
								onDrop={(event) => {
									event.preventDefault();
									if (onDropTarget) {
										onDropTarget(null);
									}
									onDrop(
										id,
										event.dataTransfer.getData('text/plain')
									);
								}}
							>
								<span
									className="dashicons dashicons-category"
									aria-hidden="true"
								/>
								<span className="wpchill-folders-tree__label">
									{node.name}
								</span>
							</button>
							<FolderActions
								id={id}
								name={String(node.name || '')}
								onCreateChild={onCreateChild}
								onRename={onRename}
								onDelete={onDelete}
								onMoveSelected={onMoveSelected}
							/>
						</div>
						{children.length > 0 ? (
							<FolderTree
								nodes={children}
								selected={selected}
								onSelect={onSelect}
								onDrop={onDrop}
								dropTarget={dropTarget}
								onDropTarget={onDropTarget}
								onCreateChild={onCreateChild}
								onRename={onRename}
								onDelete={onDelete}
								onMoveSelected={onMoveSelected}
							/>
						) : null}
					</li>
				);
			})}
		</ul>
	);
}
