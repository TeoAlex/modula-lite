/**
 * Selected Freeform tile chrome from the canvas "Canvas" gallery (artboard
 * "16 · Editor – Canvas gallery"): outline and resize handles, the size badge
 * while resizing, and the floating toolbar. Rendered beside the tiles, not in
 * them: a tile clips its content to the tile radius, which would cut the
 * handles that sit across its edge.
 */
import { useLayoutEffect, useRef } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Button } from 'admin-ui';
import { AdminUiScope } from 'editor-shell';
import { freeformRectangle } from 'gallery-shared/preview';
import { freeformToolbarPosition } from '../../utils/freeformToolbarPosition';

const HANDLES = ['nw', 'ne', 'sw', 'se', 'n', 's', 'w', 'e'];

function ToolbarIcon({ d }) {
	return (
		<svg
			width="17"
			height="17"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.7"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
			focusable="false"
		>
			<path d={d} />
		</svg>
	);
}

/** Toolbar order and wording follow the canvas; `action` is a `changeFreeformStacking` step. */
export const FREEFORM_TOOLBAR_STACKING = [
	{
		action: 'front',
		label: __('Bring to front', 'modula-best-grid-gallery'),
		icon: 'M4 4h11v11H4zM9 9h11v11H9z',
	},
	{
		action: 'forward',
		label: __('Move forward', 'modula-best-grid-gallery'),
		icon: 'M4 9h11v11H4zM9 4h11v11',
	},
	{
		action: 'backward',
		label: __('Move backward', 'modula-best-grid-gallery'),
		icon: 'M9 4h11v11H9zM4 9v11h11',
	},
];

/**
 * @param {Object}   props
 * @param {Object}   props.rectangle           Painted tile box (`left`, `top`, `width`, `height`).
 * @param {Function} props.onHandlePointerDown `(event, handle)`; starts the resize gesture.
 */
export function FreeformSelectionFrame({ rectangle, onHandlePointerDown }) {
	return (
		<div
			className="modula-freeform-selection"
			style={rectangle}
			aria-hidden="true"
		>
			{HANDLES.map((handle) => (
				<span
					key={handle}
					className={`modula-freeform-selection__handle is-${handle}`}
					onPointerDown={(event) =>
						onHandlePointerDown(event, handle)
					}
				/>
			))}
		</div>
	);
}

/**
 * Cell span of the tile being resized, under it ("8 × 6").
 *
 * @param {Object} props
 * @param {Object} props.placement Live cell rectangle.
 * @param {Object} props.metrics   Freeform cell metrics.
 */
export function FreeformSizeBadge({ placement, metrics }) {
	const { left, top, width, height } = freeformRectangle(placement, metrics);
	return (
		<span
			className="modula-freeform-selection__size"
			style={{ left: left + width / 2, top: top + height }}
			aria-hidden="true"
		>
			{`${placement.w} × ${placement.h}`}
		</span>
	);
}

/**
 * @param {Object}                     props
 * @param {Object}                     props.rectangle    Painted tile box.
 * @param {number}                     props.surfaceWidth Painted surface width.
 * @param {Function}                   props.onLeave      `(toolbar)`; called on unmount while focus is inside, to put focus back on the tile.
 * @param {{expanded: boolean, onToggle: Function}|null} props.editImage Image focus view toggle; null for tiles without one.
 * @param {Array<{action: string, label: string, icon: string, disabled: boolean, onClick: Function}>} props.stacking
 * @param {Function|null}              props.onRemove     Remove with undo; null for tiles the tile trash skips.
 */
export function FreeformSelectionToolbar({
	rectangle,
	surfaceWidth,
	onLeave,
	editImage,
	stacking,
	onRemove,
}) {
	const toolbarRef = useRef(null);
	const onLeaveRef = useRef(onLeave);
	useLayoutEffect(() => {
		onLeaveRef.current = onLeave;
	});
	// Escape deselects from anywhere, this toolbar included; focus must not drop to the page.
	useLayoutEffect(() => {
		const toolbar = toolbarRef.current;
		return () => {
			if (toolbar?.contains(toolbar.ownerDocument.activeElement)) {
				onLeaveRef.current(toolbar);
			}
		};
	}, []);
	return (
		<AdminUiScope>
			<div
				ref={toolbarRef}
				className="modula-freeform-selection__toolbar"
				role="toolbar"
				aria-label={__('Image', 'modula-best-grid-gallery')}
				style={freeformToolbarPosition(rectangle, surfaceWidth)}
			>
				{editImage ? (
					<>
						<Button
							variant="ghost"
							className="modula-freeform-selection__edit"
							aria-expanded={editImage.expanded}
							onClick={editImage.onToggle}
						>
							{__('Edit image', 'modula-best-grid-gallery')}
						</Button>
						<span
							className="modula-freeform-selection__divider"
							aria-hidden="true"
						/>
					</>
				) : null}
				{stacking.map(({ action, label, icon, disabled, onClick }) => (
					<Button
						key={action}
						variant="ghost"
						className="modula-freeform-selection__icon"
						icon={<ToolbarIcon d={icon} />}
						title={label}
						aria-label={label}
						disabled={disabled}
						onClick={onClick}
					/>
				))}
				{onRemove ? (
					<Button
						variant="ghost"
						className="modula-freeform-selection__icon"
						icon={
							<ToolbarIcon d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
						}
						title={__(
							'Remove from gallery',
							'modula-best-grid-gallery'
						)}
						aria-label={__(
							'Remove from gallery',
							'modula-best-grid-gallery'
						)}
						onClick={onRemove}
					/>
				) : null}
			</div>
		</AdminUiScope>
	);
}
