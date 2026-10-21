import {
	createContext,
	useContext,
	useEffect,
	useId,
	useLayoutEffect,
	useRef,
	useState,
} from '@wordpress/element';
import { placePopover } from './placePopover';

// Lets content inside a popover (MenuItem) close it and return focus.
const PopoverCloseContext = createContext(() => {});

/**
 * @param {import('./placePopover').PopoverPlacement|null} a
 * @param {import('./placePopover').PopoverPlacement}      b
 * @return {boolean} True when both place the panel the same way.
 */
function isSamePlacement(a, b) {
	return (
		a !== null &&
		a.top === b.top &&
		a.left === b.left &&
		a.maxHeight === b.maxHeight &&
		a.side === b.side
	);
}

/**
 * The panel's inline position. Before the first measure it is laid out but
 * hidden, so it never flashes at the window's corner. The room on its side
 * goes through a custom property, so a host's own `max-height` still caps it.
 *
 * @param {import('./placePopover').PopoverPlacement|null} placement
 * @return {Object} Inline style.
 */
function placementStyle(placement) {
	if (!placement) {
		return { visibility: 'hidden' };
	}
	return {
		top: `${placement.top}px`,
		left: `${placement.left}px`,
		'--modula-admin-popover-room': `${placement.maxHeight}px`,
	};
}

/**
 * Closes the enclosing Popover and returns focus to its trigger.
 *
 * @return {Function} Close callback.
 */
export function usePopoverClose() {
	return useContext(PopoverCloseContext);
}

/**
 * @typedef {Object} PopoverTriggerProps
 * @property {boolean}  'aria-expanded' Whether the panel is open.
 * @property {string}   'aria-haspopup' The panel role.
 * @property {string}   'aria-controls' The panel id; also how focus finds the trigger again.
 * @property {Function} onClick         Toggles the panel.
 * @property {Function} onKeyDown       Opens a menu with the Down arrow.
 */

/**
 * A panel anchored under its trigger (Embed, History, Status). `trigger`
 * receives the props that wire the button to the panel; spread them on a
 * button. Opening moves focus into the panel, to `[data-autofocus="true"]`
 * or else its first control. Escape closes it and returns focus to the
 * trigger; a click outside or Tab out of it closes it and leaves focus
 * where it went.
 *
 * The panel is fixed to the window (`placePopover`), so an ancestor with
 * `overflow: hidden` (a panel card, an accordion) cannot clip it. It opens
 * on `side` when it fits there, else on the other side, and scrolls inside
 * when it is taller than the room; it follows its trigger on scroll and
 * resize. An ancestor with a `transform` would become its frame, so none of
 * the editor's popover hosts has one. The caller owns `open`.
 *
 * @param {Object}                    props
 * @param {boolean}                   props.open
 * @param {Function}                  props.onOpenChange Receives the next boolean.
 * @param {Function}                  props.trigger      Receives PopoverTriggerProps, returns the button.
 * @param {string}                    props.label        Panel name.
 * @param {'dialog'|'menu'}           [props.role]
 * @param {'start'|'end'}             [props.align]      Panel edge lined up with the trigger.
 * @param {'bottom'|'top'}            [props.side]       The side it prefers (above for a trigger at the window's foot).
 * @param {Function}                  [props.onKeyDown]  Panel key handler (Menu's arrow keys).
 * @param {string}                    [props.className]  Added to the panel.
 * @param {import('react').ReactNode} props.children
 */
export function Popover({
	open,
	onOpenChange,
	trigger,
	label,
	role = 'dialog',
	align = 'start',
	side = 'bottom',
	onKeyDown,
	className = '',
	children,
}) {
	const anchorRef = useRef(null);
	const panelRef = useRef(null);
	const panelId = `modula-admin-popover-${useId()}`;
	// The outside-click listener lives as long as the panel is open; it
	// reads the latest callback instead of re-subscribing on each render.
	const onOpenChangeRef = useRef(onOpenChange);
	const [placement, setPlacement] = useState(null);

	useEffect(() => {
		onOpenChangeRef.current = onOpenChange;
	}, [onOpenChange]);

	// Placed before paint, then kept on the trigger while the page scrolls,
	// the window resizes or the panel's content changes size.
	useLayoutEffect(() => {
		if (!open) {
			return undefined;
		}
		const panel = panelRef.current;
		const view = panel.ownerDocument.defaultView;
		const place = () => {
			const borders = panel.offsetHeight - panel.clientHeight;
			const next = placePopover(
				anchorRef.current.getBoundingClientRect(),
				{
					width: panel.offsetWidth,
					height: panel.scrollHeight + borders,
				},
				{ width: view.innerWidth, height: view.innerHeight },
				{ align, side }
			);
			setPlacement((current) =>
				isSamePlacement(current, next) ? current : next
			);
		};
		place();
		view.addEventListener('resize', place);
		view.addEventListener('scroll', place, true);
		const resizeObserver = view.ResizeObserver
			? new view.ResizeObserver(place)
			: null;
		resizeObserver?.observe(panel);

		return () => {
			view.removeEventListener('resize', place);
			view.removeEventListener('scroll', place, true);
			resizeObserver?.disconnect();
		};
	}, [open, align, side]);

	// Focus moves in once the panel is placed: before its first measure it
	// is hidden, and a hidden element cannot take focus.
	const placed = placement !== null;
	useEffect(() => {
		if (!open || !placed) {
			return;
		}
		const panel = panelRef.current;
		// A disabled checked option (a select's "Custom") cannot take focus.
		const initial =
			panel.querySelector('[data-autofocus="true"]:not(:disabled)') ??
			panel.querySelector(
				'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
			) ??
			panel;
		initial.focus();
	}, [open, placed]);

	useEffect(() => {
		if (!open) {
			return undefined;
		}
		const panel = panelRef.current;
		const closeOnOutsidePointer = (event) => {
			if (!anchorRef.current.contains(event.target)) {
				onOpenChangeRef.current(false);
			}
		};
		const doc = panel.ownerDocument;
		doc.addEventListener('pointerdown', closeOnOutsidePointer);

		return () =>
			doc.removeEventListener('pointerdown', closeOnOutsidePointer);
	}, [open]);

	const closeAndReturnFocus = () => {
		onOpenChange(false);
		anchorRef.current
			.querySelector(`[aria-controls="${panelId}"]`)
			?.focus();
	};

	const onPanelKeyDown = (event) => {
		if ('Escape' === event.key) {
			// Only this popover closes, not a dialog around it.
			event.preventDefault();
			event.stopPropagation();
			closeAndReturnFocus();
			return;
		}
		onKeyDown?.(event);
	};

	const onAnchorBlur = (event) => {
		const next = event.relatedTarget;
		// A null target (click on plain page) is left to the pointer listener.
		if (open && next && !anchorRef.current.contains(next)) {
			onOpenChange(false);
		}
	};

	const triggerProps = {
		'aria-expanded': open,
		'aria-haspopup': role,
		'aria-controls': panelId,
		onClick: () => onOpenChange(!open),
		onKeyDown: (event) => {
			// Menu buttons also open with the Down arrow.
			if ('menu' === role && 'ArrowDown' === event.key && !open) {
				event.preventDefault();
				onOpenChange(true);
			}
		},
	};

	return (
		<span
			ref={anchorRef}
			className="modula-admin-popover-anchor"
			onBlur={onAnchorBlur}
		>
			{trigger(triggerProps)}
			{open ? (
				<PopoverCloseContext.Provider value={closeAndReturnFocus}>
					<div
						ref={panelRef}
						id={panelId}
						role={role}
						aria-label={label}
						tabIndex={-1}
						className={[
							'modula-admin-popover',
							`is-align-${align}`,
							`is-side-${placement?.side ?? side}`,
							className,
						]
							.filter(Boolean)
							.join(' ')}
						style={placementStyle(placement)}
						onKeyDown={onPanelKeyDown}
					>
						{children}
					</div>
				</PopoverCloseContext.Provider>
			) : null}
		</span>
	);
}
