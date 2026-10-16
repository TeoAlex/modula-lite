import { useEffect, useRef } from '@wordpress/element';
import { CheckIcon } from '../icons/icons';

const DISMISS_AFTER_MS = 3500;

/**
 * Confirmation at the bottom of the viewport ("Settings saved"). The live
 * region stays mounted so each message is announced politely; the toast
 * calls `onDismiss` after a few seconds, and the parent clears `message`.
 * A message is announced when it changes, so clear it before repeating
 * the same text (start of a new save).
 *
 * @param {Object}   props
 * @param {string}   props.message   Empty for no toast.
 * @param {Function} props.onDismiss Called when the message should go.
 */
export function Toast({ message, onDismiss }) {
	// The timer restarts per message, not whenever the parent re-renders
	// with a new callback.
	const dismissRef = useRef(onDismiss);

	useEffect(() => {
		dismissRef.current = onDismiss;
	}, [onDismiss]);

	useEffect(() => {
		if ('' === message) {
			return undefined;
		}
		const timer = window.setTimeout(
			() => dismissRef.current(),
			DISMISS_AFTER_MS
		);

		return () => window.clearTimeout(timer);
	}, [message]);

	return (
		<div className="modula-admin-toast-region" role="status">
			{'' !== message ? (
				<div className="modula-admin-toast">
					<CheckIcon size={15} />
					{message}
				</div>
			) : null}
		</div>
	);
}
