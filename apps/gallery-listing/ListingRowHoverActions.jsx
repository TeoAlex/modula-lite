import { useState } from '@wordpress/element';
import { __experimentalConfirmDialog as ConfirmDialog } from '@wordpress/components';
import {
	getListingDestructiveConfirmButtonLabel,
	getListingDestructiveConfirmMessage,
} from './listingDestructiveConfirm';
import { openListingBulkEditor } from './listingBulkEditor';
import { getListingRowHoverActions } from './listingHoverActions';

/**
 * Classic hover links under a listing row title
 * (Edit / Quick Edit / Bulk Editor / Trash).
 *
 * @param {Object}                                props
 * @param {Object}                                props.item
 * @param {boolean}                               [props.canUseBulkEditor]
 * @param {(item: Object) => void}                [props.requestGalleryEdit]
 * @param {(item: Object) => void}                [props.requestQuickEdit]
 * @param {(items: Object[]) => Promise<unknown>} [props.trashListingRows]
 */
export function ListingRowHoverActions({
	item,
	canUseBulkEditor = false,
	requestGalleryEdit,
	requestQuickEdit,
	trashListingRows,
}) {
	const [pendingTrash, setPendingTrash] = useState(false);
	const [confirmBusy, setConfirmBusy] = useState(false);
	const actions = getListingRowHoverActions(item, { canUseBulkEditor });

	if (actions.length === 0 && !pendingTrash) {
		return null;
	}

	const runAction = (actionId) => {
		if (pendingTrash || confirmBusy) {
			return;
		}

		switch (actionId) {
			case 'edit':
				if (typeof requestGalleryEdit === 'function') {
					requestGalleryEdit(item);
				} else if (item.editUrl) {
					window.location.href = item.editUrl;
				}
				break;
			case 'quick-edit':
				if (typeof requestQuickEdit === 'function') {
					requestQuickEdit(item);
				}
				break;
			case 'bulk-editor':
				openListingBulkEditor(item.id);
				break;
			case 'trash':
				setPendingTrash(true);
				break;
			default:
				break;
		}
	};

	const cancelTrashConfirm = () => {
		if (confirmBusy) {
			return;
		}
		setPendingTrash(false);
	};

	const confirmTrash = async () => {
		if (!pendingTrash || confirmBusy) {
			return;
		}

		setConfirmBusy(true);
		try {
			if (typeof trashListingRows === 'function') {
				await trashListingRows([item]);
			}
			setPendingTrash(false);
		} catch (e) {
			// Keep the dialog open; toast comes later.
		} finally {
			setConfirmBusy(false);
		}
	};

	return (
		<>
			{actions.length > 0 ? (
				<div className="modula-gallery-listing__row-hover-actions">
					{actions.map((action, index) => (
						<span
							key={action.id}
							className="modula-gallery-listing__row-hover-action-wrap"
						>
							{index > 0 ? (
								<span
									className="modula-gallery-listing__row-hover-separator"
									aria-hidden="true"
								>
									{' | '}
								</span>
							) : null}
							<button
								type="button"
								className={
									action.isDestructive
										? 'modula-gallery-listing__row-hover-action is-destructive'
										: 'modula-gallery-listing__row-hover-action'
								}
								onClick={(event) => {
									event.preventDefault();
									event.stopPropagation();
									runAction(action.id);
								}}
							>
								{action.label}
							</button>
						</span>
					))}
				</div>
			) : null}
			<ConfirmDialog
				isOpen={pendingTrash}
				isBusy={confirmBusy}
				confirmButtonText={getListingDestructiveConfirmButtonLabel(
					'trash',
					item
				)}
				onConfirm={() => {
					void confirmTrash();
				}}
				onCancel={cancelTrashConfirm}
			>
				{getListingDestructiveConfirmMessage('trash', item)}
			</ConfirmDialog>
		</>
	);
}
