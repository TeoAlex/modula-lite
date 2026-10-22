/**
 * One tile of the Reorder dialog's grid (canvas "1 · Editor", `he-ro`): the
 * thumbnail, its place, and the arrows that move it one place. The whole
 * tile drags; a content block also has its pencil.
 */
import { useRef } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { Icon, chevronLeft, chevronRight, pencil } from '@wordpress/icons';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

/**
 * @param {{
 *   item: { id: string, label: string, thumb: string, blockBg: string },
 *   position: number,
 *   isFirst: boolean,
 *   isLast: boolean,
 *   onMove: (offset: -1|1) => void,
 *   onEditBlock?: () => void,
 * }} props
 */
export default function GalleryReorderTile({
	item,
	position,
	isFirst,
	isLast,
	onMove,
	onEditBlock,
}) {
	const tileRef = useRef(null);
	const { listeners, setNodeRef, transform, transition, isDragging, isOver } =
		useSortable({ id: item.id });

	const setTileRef = (el) => {
		tileRef.current = el;
		setNodeRef(el);
	};

	// Moving the tile re-inserts it, which can drop the focus. It goes back
	// to the same arrow, or to the other one when the move reached the first
	// or last place, where that arrow is not drawn.
	const move = (offset) => {
		onMove(offset);
		window.requestAnimationFrame(() => {
			const tile = tileRef.current;
			if (!tile || tile.contains(tile.ownerDocument.activeElement)) {
				return;
			}
			const arrow =
				tile.querySelector(
					`.modula-gallery-reorder-tile__arrow[data-offset="${offset}"]`
				) ?? tile.querySelector('.modula-gallery-reorder-tile__arrow');
			arrow?.focus();
		});
	};

	const classes = [
		'modula-gallery-reorder-tile',
		isDragging ? 'is-dragging' : '',
		isOver && !isDragging ? 'is-over' : '',
	]
		.filter(Boolean)
		.join(' ');

	return (
		<li
			ref={setTileRef}
			className={classes}
			title={item.label}
			style={{
				transform: CSS.Transform.toString(transform),
				transition,
			}}
			{...listeners}
		>
			{item.blockBg ? (
				<span
					className="modula-gallery-reorder-tile__media modula-gallery-reorder-tile__media--block"
					style={{ backgroundColor: item.blockBg }}
				>
					<span className="modula-gallery-reorder-tile__block-label">
						{item.label}
					</span>
				</span>
			) : null}
			{!item.blockBg && item.thumb ? (
				<img
					className="modula-gallery-reorder-tile__media"
					src={item.thumb}
					alt={item.label}
					draggable={false}
					decoding="async"
					loading="lazy"
				/>
			) : null}
			{!item.blockBg && !item.thumb ? (
				<span className="modula-gallery-reorder-tile__media modula-gallery-reorder-tile__media--placeholder" />
			) : null}
			<span className="modula-gallery-reorder-tile__position">
				{position}
			</span>
			{onEditBlock ? (
				<button
					type="button"
					className="modula-gallery-reorder-tile__button modula-gallery-reorder-tile__edit"
					aria-label={__(
						'Edit content block',
						'modula-best-grid-gallery'
					)}
					onClick={onEditBlock}
				>
					<Icon icon={pencil} size={16} />
				</button>
			) : null}
			<span className="modula-gallery-reorder-tile__arrows">
				{isFirst ? null : (
					<button
						type="button"
						className="modula-gallery-reorder-tile__button modula-gallery-reorder-tile__arrow"
						data-offset="-1"
						aria-label={sprintf(
							/* translators: %s: image, video or content block title */
							__('Move %s backward', 'modula-best-grid-gallery'),
							item.label
						)}
						onClick={() => move(-1)}
					>
						<Icon icon={chevronLeft} size={16} />
					</button>
				)}
				{isLast ? null : (
					<button
						type="button"
						className="modula-gallery-reorder-tile__button modula-gallery-reorder-tile__arrow"
						data-offset="1"
						aria-label={sprintf(
							/* translators: %s: image, video or content block title */
							__('Move %s forward', 'modula-best-grid-gallery'),
							item.label
						)}
						onClick={() => move(1)}
					>
						<Icon icon={chevronRight} size={16} />
					</button>
				)}
			</span>
		</li>
	);
}
