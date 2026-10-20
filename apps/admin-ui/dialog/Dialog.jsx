import { useId } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { CloseIcon } from '../icons/icons';
import { focusTrapTarget } from '../notification-center/focusTrapTarget';
import { useModalDialog } from './useModalDialog';

// Candidates for Tab inside the dialog; hidden ones are filtered out below.
const FOCUSABLE =
	'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Keeps Tab cycling inside the dialog: the inert page already blocks the
 * page behind, but without this Tab would leave for the browser's own UI.
 *
 * @param {import('react').KeyboardEvent} event
 */
function cycleTab(event) {
	if ('Tab' !== event.key) {
		return;
	}
	const focusables = [
		...event.currentTarget.querySelectorAll(FOCUSABLE),
	].filter((node) => node.tabIndex >= 0 && node.getClientRects().length > 0);
	const target = focusTrapTarget(
		event.shiftKey,
		focusables.indexOf(event.target.ownerDocument.activeElement),
		focusables.length
	);
	if (null === target) {
		return;
	}
	event.preventDefault();
	focusables[target].focus();
}

/**
 * Focuses `[data-autofocus="true"]` inside the dialog, or else Close.
 *
 * @param {HTMLDialogElement} dialog
 */
function focusInitialControl(dialog) {
	(
		dialog.querySelector('[data-autofocus="true"]') ??
		dialog.querySelector('[data-dialog="close"]')
	).focus();
}

/**
 * A large modal panel (the editor's Add media dialog): a header with the
 * title, optional header content (a tab list) and Close, then the body,
 * which fills the rest and decides what scrolls. It is a native modal
 * `<dialog>`; the body renders only while it is open. The page behind
 * it is inert and Tab cycles through the dialog's visible controls, so
 * focus stays inside; Escape and Close call `onClose`, and focus returns to
 * where it was when the dialog opened (the button that opened it). The
 * caller owns `open`.
 *
 * @param {Object}                    props
 * @param {boolean}                   props.open
 * @param {Function}                  props.onClose         Close, Escape.
 * @param {string}                    props.title
 * @param {import('react').ReactNode} [props.headerContent] After the title, e.g. a TabList.
 * @param {string}                    [props.className]
 * @param {import('react').ReactNode} props.children        The body.
 */
export function Dialog({
	open,
	onClose,
	title,
	headerContent = null,
	className = '',
	children,
}) {
	const { dialogRef, onClose: onNativeClose } = useModalDialog(
		open,
		onClose,
		focusInitialControl
	);
	const titleId = `modula-admin-dialog-title-${useId()}`;

	return (
		<dialog
			ref={dialogRef}
			className={['modula-admin-dialog', className]
				.filter(Boolean)
				.join(' ')}
			aria-labelledby={titleId}
			onClose={onNativeClose}
			onKeyDown={cycleTab}
		>
			<div className="modula-admin-dialog__header">
				<h2 id={titleId} className="modula-admin-dialog__title">
					{title}
				</h2>
				{headerContent}
				<button
					type="button"
					className="modula-admin-dialog__close"
					data-dialog="close"
					aria-label={__('Close', 'modula-best-grid-gallery')}
					onClick={onClose}
				>
					<CloseIcon size={16} />
				</button>
			</div>
			<div className="modula-admin-dialog__body">
				{open ? children : null}
			</div>
		</dialog>
	);
}
