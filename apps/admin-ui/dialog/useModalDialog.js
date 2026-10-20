import { useEffect, useRef } from '@wordpress/element';

/**
 * Keeps a native `<dialog>` in step with the caller's `open`. showModal()
 * makes the page behind it inert, so focus stays inside, and puts it in the
 * top layer. Focus returns to where it was when the dialog closes, also when
 * the caller unmounts it. Escape closes the native dialog first; its `close`
 * event is then reported as a cancel, so the caller updates `open`.
 *
 * @param {boolean}  open
 * @param {Function} onCancel     Escape (the caller closes the dialog).
 * @param {Function} focusInitial Receives the dialog element after it opens.
 * @return {{ dialogRef: Object, onClose: Function }} Ref and `onClose` handler for the `<dialog>`.
 */
export function useModalDialog(open, onCancel, focusInitial) {
	const dialogRef = useRef(null);
	// Set while the caller closes the dialog, so its `close` event is not
	// reported back as a cancel.
	const closingRef = useRef(false);
	const focusInitialRef = useRef(focusInitial);

	useEffect(() => {
		focusInitialRef.current = focusInitial;
	}, [focusInitial]);

	useEffect(() => {
		if (!open) {
			return undefined;
		}
		const dialog = dialogRef.current;
		const returnFocus = dialog.ownerDocument.activeElement;

		closingRef.current = false;
		dialog.showModal();
		focusInitialRef.current(dialog);

		return () => {
			closingRef.current = true;
			dialog.close();
			if (returnFocus?.isConnected) {
				returnFocus.focus();
			}
		};
	}, [open]);

	const onClose = () => {
		// Escape closed it natively: tell the caller.
		if (!closingRef.current) {
			onCancel();
		}
	};

	return { dialogRef, onClose };
}
