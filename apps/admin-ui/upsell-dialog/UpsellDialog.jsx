import { useId } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Button } from '../button/Button';
import { CloseIcon, LockIcon } from '../icons/icons';
import { useModalDialog } from '../dialog/useModalDialog';

/**
 * Starts on Close, as in the canvas.
 *
 * @param {HTMLDialogElement} dialog
 */
function focusClose(dialog) {
	dialog.querySelector('[data-upsell-dialog="close"]').focus();
}

/**
 * The small upsell a locked option opens: a lock, what the option needs and
 * why, then "Not now" and the call to action, a link that opens in a new
 * tab. It is a modal `<dialog>`: the page behind it is inert, focus starts
 * on Close and returns to the opener when it closes. Escape, Close and
 * "Not now" call `onClose`; the caller owns `open`.
 *
 * @param {Object}   props
 * @param {boolean}  props.open
 * @param {string}   props.title    What is locked, e.g. "Slider is a PRO gallery type".
 * @param {string}   [props.message] Why to upgrade.
 * @param {string}   props.ctaLabel
 * @param {string}   props.ctaHref
 * @param {Function} props.onClose  Close, "Not now", Escape.
 */
export function UpsellDialog({
	open,
	title,
	message = '',
	ctaLabel,
	ctaHref,
	onClose,
}) {
	const { dialogRef, onClose: onNativeClose } = useModalDialog(
		open,
		onClose,
		focusClose
	);
	const id = useId();
	const titleId = `modula-admin-upsell-title-${id}`;
	const messageId = `modula-admin-upsell-message-${id}`;

	return (
		<dialog
			ref={dialogRef}
			className="modula-admin-upsell-dialog"
			aria-labelledby={titleId}
			aria-describedby={message ? messageId : undefined}
			onClose={onNativeClose}
		>
			<div className="modula-admin-upsell-dialog__head">
				<span
					className="modula-admin-upsell-dialog__lock"
					aria-hidden="true"
				>
					<LockIcon />
				</span>
				<div className="modula-admin-upsell-dialog__text">
					<h2
						id={titleId}
						className="modula-admin-upsell-dialog__title"
					>
						{title}
					</h2>
					{message ? (
						<p
							id={messageId}
							className="modula-admin-upsell-dialog__message"
						>
							{message}
						</p>
					) : null}
				</div>
				<button
					type="button"
					className="modula-admin-upsell-dialog__close"
					data-upsell-dialog="close"
					aria-label={__('Close', 'modula-best-grid-gallery')}
					onClick={onClose}
				>
					<CloseIcon size={16} />
				</button>
			</div>
			<div className="modula-admin-upsell-dialog__actions">
				<Button variant="link" onClick={onClose}>
					{__('Not now', 'modula-best-grid-gallery')}
				</Button>
				<Button
					variant="primary"
					href={ctaHref}
					target="_blank"
					rel="noopener noreferrer"
				>
					{ctaLabel}
					<span className="modula-admin-sr-only">
						{__('(opens in a new tab)', 'modula-best-grid-gallery')}
					</span>
				</Button>
			</div>
		</dialog>
	);
}
