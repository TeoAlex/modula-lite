import { __ } from '@wordpress/i18n';
import { Button, Notice } from '@wordpress/components';
import { closeSmall } from '@wordpress/icons';
import {
	DndContext,
	KeyboardSensor,
	PointerSensor,
	closestCenter,
	useSensor,
	useSensors,
} from '@dnd-kit/core';
import {
	SortableContext,
	sortableKeyboardCoordinates,
	verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import ContentBlockEditModal from '../modals/ContentBlockEditModal';
import GalleryReorderSortableRow from './GalleryReorderSortableRow';
import { REORDER_DND_MODIFIERS } from './galleryReorderUtils';

/**
 * @param {{
 *   closePanel: () => void,
 *   errorMessage: string,
 *   clearError: () => void,
 *   orderKeys: string[],
 *   orderedRows: Array<{
 *     sortKey: string,
 *     label: string,
 *     thumb: string,
 *     blockBg: string,
 *     rowType: string,
 *     rawRow: Record<string, unknown>,
 *   }>,
 *   reorderBlockEdit: Record<string, unknown> | null,
 *   onCloseBlockEdit: () => void,
 *   onSaveBlockEdit: (fields: Record<string, unknown>) => Promise<void>,
 *   onEditBlock: (rawRow: Record<string, unknown>) => void,
 *   registerReorderHandleRef: (id: string, el: Element | null) => void,
 *   onDragEnd: import('@dnd-kit/core').DragEndEvent => void,
 *   onBackToSetup: () => void,
 *   onApplyOrder: () => void,
 *   canApplyOrder: boolean,
 * }} props
 */
export default function GalleryReorderListStep({
	closePanel,
	errorMessage,
	clearError,
	orderKeys,
	orderedRows,
	reorderBlockEdit,
	onCloseBlockEdit,
	onSaveBlockEdit,
	onEditBlock,
	registerReorderHandleRef,
	onDragEnd,
	onBackToSetup,
	onApplyOrder,
	canApplyOrder,
}) {
	const sensors = useSensors(
		useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
		useSensor(KeyboardSensor, {
			coordinateGetter: sortableKeyboardCoordinates,
		})
	);

	return (
		<div className="modula-gallery-takeover__reorder-panel">
			<ContentBlockEditModal
				isOpen={reorderBlockEdit !== null}
				onClose={onCloseBlockEdit}
				initialRow={reorderBlockEdit}
				onSave={onSaveBlockEdit}
			/>
			<header className="modula-gallery-takeover__reorder-head">
				<div className="modula-gallery-takeover__reorder-head-text">
					<h2 className="modula-gallery-takeover__reorder-title">
						{__('Reorder gallery', 'modula-best-grid-gallery')}
					</h2>
					<p className="modula-gallery-takeover__reorder-hint">
						{__(
							'Drag rows to change order (images, videos, and content blocks). Use the pencil to edit a block, then apply.',
							'modula-best-grid-gallery'
						)}
					</p>
				</div>
				<Button
					type="button"
					variant="tertiary"
					className="modula-gallery-takeover__reorder-head-close"
					icon={closeSmall}
					aria-label={__('Close panel', 'modula-best-grid-gallery')}
					onClick={() => closePanel()}
				/>
			</header>
			{errorMessage ? (
				<Notice
					className="modula-gallery-takeover__reorder-notice"
					status="error"
					isDismissible
					onRemove={clearError}
				>
					{errorMessage}
				</Notice>
			) : null}
			<div className="modula-gallery-takeover__reorder-body">
				{orderedRows.length ? (
					<DndContext
						modifiers={REORDER_DND_MODIFIERS}
						sensors={sensors}
						collisionDetection={closestCenter}
						onDragEnd={onDragEnd}
					>
						<SortableContext
							items={orderKeys}
							strategy={verticalListSortingStrategy}
						>
							<ul className="modula-gallery-takeover__reorder-list">
								{orderedRows.map((r, idx) => (
									<GalleryReorderSortableRow
										key={r.sortKey}
										item={{
											id: r.sortKey,
											label: r.label,
											thumb: r.thumb,
											blockBg: r.blockBg,
										}}
										rowIndex={idx}
										registerHandleRef={
											registerReorderHandleRef
										}
										onEditBlock={
											r.rowType === 'content_block'
												? () => onEditBlock(r.rawRow)
												: undefined
										}
									/>
								))}
							</ul>
						</SortableContext>
					</DndContext>
				) : (
					<p className="modula-gallery-takeover__reorder-empty">
						{__(
							'No items in this gallery yet.',
							'modula-best-grid-gallery'
						)}
					</p>
				)}
			</div>
			<footer className="modula-gallery-takeover__reorder-foot modula-gallery-takeover__reorder-foot--split">
				<Button
					type="button"
					variant="tertiary"
					onClick={onBackToSetup}
				>
					{__('Back', 'modula-best-grid-gallery')}
				</Button>
				<div className="modula-gallery-takeover__reorder-foot-end">
					<Button
						type="button"
						variant="tertiary"
						onClick={() => closePanel()}
					>
						{__('Close', 'modula-best-grid-gallery')}
					</Button>
					<Button
						type="button"
						variant="primary"
						disabled={!canApplyOrder}
						onClick={onApplyOrder}
					>
						{__('Apply order', 'modula-best-grid-gallery')}
					</Button>
				</div>
			</footer>
		</div>
	);
}
