import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Button, Dropdown } from '@wordpress/components';
import {
	Icon,
	copy,
	download,
	edit,
	moreVertical,
	pages,
	seen,
	trash,
	undo,
} from '@wordpress/icons';
import { copyText } from './copyText';
import { getListingRowMenuGroups } from './listingRowActions';
import { quickEditActionIcon } from './quickEditActionIcon';

/** @type {Record<string, import('@wordpress/icons').IconType>} */
const ACTION_ICONS = {
	edit,
	'quick-edit': quickEditActionIcon,
	view: seen,
	'copy-shortcode': copy,
	duplicate: pages,
	export: download,
	trash,
	restore: undo,
	'delete-permanently': trash,
};

/**
 * @param {Object} props
 * @param {Object} props.item
 * @param {(item: Object) => Promise<{ id: number, editUrl?: string }>} [props.duplicateListingRow]
 * @param {(items: Object[]) => Promise<unknown>} [props.trashListingRows]
 * @param {(items: Object[]) => Promise<unknown>} [props.restoreListingRows]
 * @param {(items: Object[]) => Promise<unknown>} [props.deleteListingRows]
 */
export function ListingRowActionsMenu({
	item,
	duplicateListingRow,
	trashListingRows,
	restoreListingRows,
	deleteListingRows,
}) {
	const [busyId, setBusyId] = useState(/** @type {string|null} */ (null));
	const groups = getListingRowMenuGroups(item);

	if (groups.length === 0) {
		return null;
	}

	const runAction = async (actionId, onClose) => {
		if (busyId) {
			return;
		}

		const def = groups.flat().find((entry) => entry.id === actionId);
		if (def?.isStub) {
			onClose();
			return;
		}

		setBusyId(actionId);
		try {
			switch (actionId) {
				case 'edit':
					if (item.editUrl) {
						window.location.href = item.editUrl;
					}
					break;
				case 'view':
					if (item.viewUrl) {
						window.open(item.viewUrl, '_blank', 'noopener,noreferrer');
					}
					break;
				case 'copy-shortcode':
					if (item.shortcode) {
						await copyText(item.shortcode);
					}
					break;
				case 'duplicate':
					if (typeof duplicateListingRow === 'function') {
						const result = await duplicateListingRow(item);
						if (result?.editUrl) {
							window.location.href = result.editUrl;
						}
					}
					break;
				case 'trash':
					if (typeof trashListingRows === 'function') {
						await trashListingRows([item]);
					}
					break;
				case 'restore':
					if (typeof restoreListingRows === 'function') {
						await restoreListingRows([item]);
					}
					break;
				case 'delete-permanently':
					if (typeof deleteListingRows === 'function') {
						await deleteListingRows([item]);
					}
					break;
				default:
					break;
			}
		} catch (e) {
			// Leave the user on the listing; toast comes later.
		} finally {
			setBusyId(null);
			onClose();
		}
	};

	return (
		<div
			className="modula-gallery-listing__row-actions"
			onClick={(event) => event.stopPropagation()}
			onMouseDown={(event) => event.stopPropagation()}
		>
			<Dropdown
				popoverProps={{
					placement: 'bottom-start',
					className: 'modula-gallery-listing__row-actions-popover',
				}}
				renderToggle={({ isOpen, onToggle }) => (
					<Button
						className="modula-gallery-listing__row-actions-toggle"
						icon={moreVertical}
						label={__('Actions', 'modula-best-grid-gallery')}
						onClick={onToggle}
						aria-expanded={isOpen}
						aria-haspopup="menu"
					/>
				)}
				renderContent={({ onClose }) => (
					<div
						className="modula-gallery-listing__row-actions-menu"
						role="menu"
					>
						{groups.map((group, groupIndex) => (
							<div
								key={group.map((action) => action.id).join('-')}
								className="modula-gallery-listing__row-actions-group"
							>
								{groupIndex > 0 ? (
									<div
										className="modula-gallery-listing__row-actions-divider"
										role="separator"
									/>
								) : null}
								{group.map((action) => {
									const icon = ACTION_ICONS[action.id];
									const description = action.getDescription?.(
										item
									);
									return (
										<button
											key={action.id}
											type="button"
											role="menuitem"
											className={[
												'modula-gallery-listing__row-actions-item',
												action.isDestructive
													? 'is-destructive'
													: '',
												busyId === action.id
													? 'is-busy'
													: '',
											]
												.filter(Boolean)
												.join(' ')}
											disabled={Boolean(busyId)}
											onClick={() =>
												runAction(action.id, onClose)
											}
										>
											{icon ? (
												<span
													className="modula-gallery-listing__row-actions-item-icon"
													aria-hidden="true"
												>
													<Icon icon={icon} size={20} />
												</span>
											) : null}
											<span className="modula-gallery-listing__row-actions-item-text">
												<span className="modula-gallery-listing__row-actions-item-label">
													{action.getLabel(item)}
												</span>
												{description ? (
													<span className="modula-gallery-listing__row-actions-item-description">
														{description}
													</span>
												) : null}
											</span>
										</button>
									);
								})}
							</div>
						))}
					</div>
				)}
			/>
		</div>
	);
}
