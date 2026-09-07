import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import {
	arrowRight,
	copy,
	edit,
	layout,
	moreVertical,
	pages,
	seen,
	trash,
	undo,
} from '@wordpress/icons';
import { copyText } from './copyText';
import { getGalleryListingConfig } from './config';
import {
	ListingDropdown,
	ListingDropdownActionItem,
	ListingDropdownDivider,
	ListingDropdownIconToggle,
} from './ListingDropdown';
import { getListingRowMenuGroups } from './listingRowActions';
import { getViewOnSiteClickTarget, isStandaloneEntitled } from './listingStandaloneGate';

/** @type {Record<string, import('@wordpress/icons').IconType>} */
const ACTION_ICONS = {
	edit,
	'try-new-editor': layout,
	'convert-new-editor': arrowRight,
	view: seen,
	'copy-shortcode': copy,
	duplicate: pages,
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
 * @param {(item: Object) => void} [props.requestGalleryEdit]
 * @param {(item: Object) => Promise<{ id: number, editUrl?: string }>} [props.tryBetaGallery]
 * @param {(item: Object) => Promise<{ id: number, editUrl?: string }>} [props.convertBetaGallery]
 */
export function ListingRowActionsMenu({
	item,
	duplicateListingRow,
	trashListingRows,
	restoreListingRows,
	deleteListingRows,
	requestGalleryEdit,
	tryBetaGallery,
	convertBetaGallery,
}) {
	const [busyId, setBusyId] = useState(/** @type {string|null} */ (null));
	const listingConfig = getGalleryListingConfig();
	const canUseStandalone = isStandaloneEntitled(listingConfig);
	const groups = getListingRowMenuGroups(item, { canUseStandalone });

	if (groups.length === 0) {
		return null;
	}

	const runAction = async (actionId, onClose) => {
		if (busyId) {
			return;
		}

		const def = groups.flat().find((entry) => entry.id === actionId);
		if (!def) {
			onClose();
			return;
		}

		setBusyId(actionId);
		try {
			switch (actionId) {
				case 'edit':
					if (typeof requestGalleryEdit === 'function') {
						requestGalleryEdit(item);
					} else if (item.editUrl) {
						window.location.href = item.editUrl;
					}
					break;
				case 'try-new-editor':
					if (typeof tryBetaGallery === 'function') {
						const result = await tryBetaGallery(item);
						if (result?.editUrl) {
							window.location.href = result.editUrl;
						}
					}
					break;
				case 'convert-new-editor':
					if (typeof convertBetaGallery === 'function') {
						const result = await convertBetaGallery(item);
						if (result?.editUrl) {
							window.location.href = result.editUrl;
						}
					}
					break;
				case 'view': {
					const target = getViewOnSiteClickTarget(
						listingConfig,
						item.viewUrl
					);
					if (target.url) {
						window.open(
							target.url,
							'_blank',
							'noopener,noreferrer'
						);
					}
					break;
				}
				case 'copy-shortcode':
					if (item.shortcode) {
						await copyText(item.shortcode);
					}
					break;
				case 'duplicate':
					if (typeof duplicateListingRow === 'function') {
						await duplicateListingRow(item);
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
			<ListingDropdown
				className="modula-listing-dropdown__menu--actions"
				placement="bottom-start"
				renderToggle={({ isOpen, onToggle }) => (
					<ListingDropdownIconToggle
						className="modula-gallery-listing__row-actions-toggle"
						icon={moreVertical}
						label={__('Actions', 'modula-best-grid-gallery')}
						isOpen={isOpen}
						onToggle={onToggle}
					/>
				)}
				renderContent={({ onClose }) => (
					<>
						{groups.map((group, groupIndex) => (
							<div
								key={group.map((action) => action.id).join('-')}
							>
								{groupIndex > 0 ? (
									<ListingDropdownDivider />
								) : null}
								{group.map((action) => {
									const icon = ACTION_ICONS[action.id];
									const description =
										action.getDescription?.(item);
									return (
										<ListingDropdownActionItem
											key={action.id}
											icon={icon}
											label={action.getLabel(item)}
											description={description}
											showProBadge={Boolean(
												action.showProBadge
											)}
											isDestructive={Boolean(
												action.isDestructive
											)}
											disabled={Boolean(busyId)}
											onClick={() =>
												runAction(action.id, onClose)
											}
										/>
									);
								})}
							</div>
						))}
					</>
				)}
			/>
		</div>
	);
}
