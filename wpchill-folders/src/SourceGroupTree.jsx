import { DropdownMenu, MenuGroup, MenuItem } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { moreVertical } from '@wordpress/icons';
import {
	ROW_ACTION_EVENT,
	ROW_ACTION_SLOT_REMOTE_PREFIX,
	rowActionEventDetail,
} from './rowActions';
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
								<span className="wpchill-folders-tree__button wpchill-folders-tree__object">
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
								hostActions={hostActions}
							/>
						) : null}
					</li>
				);
			})}
		</ul>
	);
}
