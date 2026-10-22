/**
 * Reorder dialog (canvas "1 · Editor", `reorder.open`), opened from the Sort
 * popover's "Open drag-and-drop reorder" (Pro): a grid of the gallery's
 * items to drag, or move with the arrows, then Save order. Cancel, Close
 * and Escape drop the draft.
 */
import { __, _n, sprintf } from '@wordpress/i18n';
import { Button, Dialog } from 'admin-ui';
import { AdminUiScope } from 'editor-shell';
import {
	DndContext,
	PointerSensor,
	closestCenter,
	useSensor,
	useSensors,
} from '@dnd-kit/core';
import { SortableContext, rectSortingStrategy } from '@dnd-kit/sortable';
import GalleryReorderTile from './GalleryReorderTile';
import { useGalleryReorderController } from '../../hooks/useGalleryReorderController';
import { useModulaSettingsEditorConfig } from '../../hooks/useModulaSettingsEditorConfig';
import '../../styles/takeover/preview/_reorder-dialog.scss';

/**
 * @param {string} postTitle
 * @param {number} galleryId
 * @return {string} Dialog title, "Reorder · Slider 3.0" in the canvas.
 */
function reorderTitle(postTitle, galleryId) {
	if (postTitle) {
		return sprintf(
			/* translators: %s: gallery title */
			__('Reorder · %s', 'modula-best-grid-gallery'),
			postTitle
		);
	}
	return sprintf(
		/* translators: %d: gallery id */
		__('Reorder · Gallery #%d', 'modula-best-grid-gallery'),
		galleryId
	);
}

/**
 * @param {number} count
 * @return {string} "12 photos · drag a photo to its new place, or use the arrows."
 */
function reorderSubtitle(count) {
	return sprintf(
		/* translators: %d: number of items in the gallery */
		_n(
			'%d photo · drag a photo to its new place, or use the arrows.',
			'%d photos · drag a photo to its new place, or use the arrows.',
			count,
			'modula-best-grid-gallery'
		),
		count
	);
}

/**
 * @param {{ galleryId: number, onClose: () => void }} props
 */
function GalleryReorderDialogContent({ galleryId, onClose }) {
	const editor = useModulaSettingsEditorConfig();
	const {
		orderKeys,
		orderedRows,
		openContentBlockEdit,
		onDragEnd,
		moveOrderKey,
		applyManualOrder,
		canApplyOrder,
	} = useGalleryReorderController({ galleryId, onClose });
	const sensors = useSensors(
		useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
	);

	// The save runs after the dialog closes; a failure shows in the save
	// status and the Sort popover.
	const saveOrder = () => {
		applyManualOrder();
		onClose();
	};

	return (
		<AdminUiScope>
			<Dialog
				open
				onClose={onClose}
				title={reorderTitle(editor.postTitle || '', galleryId)}
				subtitle={reorderSubtitle(orderedRows.length)}
				closeLabel={__('Close reorder', 'modula-best-grid-gallery')}
				className="modula-gallery-reorder-dialog"
			>
				<div className="modula-gallery-reorder-dialog__scroll">
					{orderedRows.length ? (
						<DndContext
							sensors={sensors}
							collisionDetection={closestCenter}
							onDragEnd={onDragEnd}
						>
							<SortableContext
								items={orderKeys}
								strategy={rectSortingStrategy}
							>
								<ul className="modula-gallery-reorder-dialog__grid">
									{orderedRows.map((row, index) => (
										<GalleryReorderTile
											key={row.sortKey}
											item={{
												id: row.sortKey,
												label: row.label,
												thumb: row.thumb,
												blockBg: row.blockBg,
											}}
											position={index + 1}
											isFirst={index === 0}
											isLast={
												index === orderedRows.length - 1
											}
											onMove={(offset) =>
												moveOrderKey(
													row.sortKey,
													offset
												)
											}
											onEditBlock={
												row.rowType === 'content_block'
													? () =>
															openContentBlockEdit(
																row.rawRow
															)
													: undefined
											}
										/>
									))}
								</ul>
							</SortableContext>
						</DndContext>
					) : (
						<p className="modula-gallery-reorder-dialog__empty">
							{__(
								'No items in this gallery yet.',
								'modula-best-grid-gallery'
							)}
						</p>
					)}
				</div>
				<div className="modula-gallery-reorder-dialog__footer">
					<Button variant="link" onClick={onClose}>
						{__('Cancel', 'modula-best-grid-gallery')}
					</Button>
					<Button
						variant="primary"
						disabled={!canApplyOrder}
						onClick={saveOrder}
					>
						{__('Save order', 'modula-best-grid-gallery')}
					</Button>
				</div>
			</Dialog>
		</AdminUiScope>
	);
}

/**
 * Mounted only while open, so each opening starts from the saved order.
 * The key remounts it when the gallery changes.
 *
 * @param {{ galleryId: number, open: boolean, onClose: () => void }} props
 */
export default function GalleryReorderDialog({ galleryId, open, onClose }) {
	if (!open || !galleryId) {
		return null;
	}
	return (
		<GalleryReorderDialogContent
			key={galleryId}
			galleryId={galleryId}
			onClose={onClose}
		/>
	);
}
