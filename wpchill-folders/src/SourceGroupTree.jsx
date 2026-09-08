import { DropdownMenu, MenuGroup, MenuItem } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { moreVertical } from '@wordpress/icons';
import {
	ROW_ACTION_EVENT,
	ROW_ACTION_SLOT_REMOTE_PREFIX,
	rowActionEventDetail,
} from './rowActions';
import {
	REMOTE_OBJECT_DRAG_TYPE,
	serializeRemoteObjectDrag,
} from './folderTreeDrag';
import { ingestedBadgeVisible, sourceGroupPrefixView } from './sourceGroups';

/**
 * @param {Object}                                   props            Props.
 * @param {string}                                   props.groupId    Source group id.
 * @param {string}                                   props.prefixKey  Remote prefix key.
 * @param {Array<{ id: string, label: string }>}      [props.hostActions] Host row actions.
 * @return {import('@wordpress/element').JSX.Element|null} Overflow menu, or null.
 */
function RemotePrefixActions({ groupId, prefixKey, hostActions = [] }) {
	if (!Array.isArray(hostActions) || hostActions.length === 0) {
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
					{hostActions.map((action) => (
						<MenuItem
							key={action.id}
							onClick={() => {
								window.dispatchEvent(
									new CustomEvent(ROW_ACTION_EVENT, {
										detail: rowActionEventDetail({
											actionId: action.id,
											slot: ROW_ACTION_SLOT_REMOTE_PREFIX,
											targetId: sourceGroupPrefixView(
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
					))}
				</MenuGroup>
			)}
		</DropdownMenu>
	);
}

/**
 * @param {Object}   props          Props.
 * @param {string}   props.groupId  Source group id.
 * @param {string}   props.objectKey Remote object key.
 * @param {boolean}  props.ingested Whether already ingested.
 * @param {(args: { groupId: string, key: string }) => void} props.onIngest Ingest handler.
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
 * @param {Object}                                   props                Props.
 * @param {string}                                   props.groupId        Source group id.
 * @param {Array<{ key: string, name: string, kind: 'prefix'|'object', ingested: boolean }>} props.nodes Children.
 * @param {unknown}                                 props.selected        Selected view.
 * @param {(view: string) => void}                   props.onSelect      Select handler.
 * @param {Object<string, Array>}                   props.childrenByParent Loaded children keyed by remote prefix.
 * @param {Object<string, boolean>}                 props.expandedKeys  Expanded remote prefixes.
 * @param {(prefixKey: string) => void}             props.onTogglePrefix Expand/collapse a remote prefix.
 * @param {(args: { groupId: string, key: string }) => void} [props.onIngest] Explicit ingest.
 * @param {Array<{ id: string, label: string }>}   [props.hostActions]  Host row actions.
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
	hostActions = [],
}) {
	if (!Array.isArray(nodes) || nodes.length === 0) {
		return null;
	}

	return (
		<ul className="wpchill-folders-tree wpchill-folders-source-group-tree">
			{nodes.map((node) => {
				const isPrefix = node.kind === 'prefix';
				const view = isPrefix
					? sourceGroupPrefixView(groupId, node.key)
					: '';
				const isSelected = isPrefix && selected === view;
				const isExpanded = isPrefix && expandedKeys[node.key] === true;
				const nested = isPrefix ? childrenByParent[node.key] || [] : [];
				const showBadge =
					node.kind === 'object' &&
					ingestedBadgeVisible(node.ingested);

				return (
					<li key={node.key} className="wpchill-folders-tree__node">
						<div className="wpchill-folders-tree__row">
							{isPrefix ? (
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
							{isPrefix ? (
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
										const payload = serializeRemoteObjectDrag(
											{
												groupId,
												key: node.key,
											}
										);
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
							{isPrefix ? (
								<RemotePrefixActions
									groupId={groupId}
									prefixKey={node.key}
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
						{isPrefix && isExpanded ? (
							<SourceGroupTree
								groupId={groupId}
								nodes={nested}
								selected={selected}
								onSelect={onSelect}
								childrenByParent={childrenByParent}
								expandedKeys={expandedKeys}
								onTogglePrefix={onTogglePrefix}
								onIngest={onIngest}
								hostActions={hostActions}
							/>
						) : null}
					</li>
				);
			})}
		</ul>
	);
}
