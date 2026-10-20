import {
	createContext,
	useContext,
	useEffect,
	useId,
	useRef,
} from '@wordpress/element';

// Lets content inside a popover (MenuItem) close it and return focus.
const PopoverCloseContext = createContext(() => {});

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
 * The panel is positioned absolutely, so an ancestor with `overflow: hidden`
 * clips it. The caller owns `open`.
 *
 * @param {Object}                    props
 * @param {boolean}                   props.open
 * @param {Function}                  props.onOpenChange Receives the next boolean.
 * @param {Function}                  props.trigger      Receives PopoverTriggerProps, returns the button.
 * @param {string}                    props.label        Panel name.
 * @param {'dialog'|'menu'}           [props.role]
 * @param {'start'|'end'}             [props.align]      Panel edge lined up with the trigger.
 * @param {'bottom'|'top'}            [props.side]       Opens below the trigger, or above it when the trigger sits at the window's foot.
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

	useEffect(() => {
		onOpenChangeRef.current = onOpenChange;
	}, [onOpenChange]);

	useEffect(() => {
		if (!open) {
			return undefined;
		}
		const panel = panelRef.current;
		const initial =
			panel.querySelector('[data-autofocus="true"]') ??
			panel.querySelector(
				'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
			) ??
			panel;
		initial.focus();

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
							`is-side-${side}`,
							className,
						]
							.filter(Boolean)
							.join(' ')}
						onKeyDown={onPanelKeyDown}
					>
						{children}
					</div>
				</PopoverCloseContext.Provider>
			) : null}
		</span>
	);
}
