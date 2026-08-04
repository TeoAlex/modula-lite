import { useCallback, useState } from '@wordpress/element';

/**
 * Boolean open/close state for takeover import modals.
 *
 * @param {boolean} [initialOpen=false]
 */
export function useTakeoverModalOpenState(initialOpen = false) {
	const [isOpen, setIsOpen] = useState(initialOpen);

	const open = useCallback(() => setIsOpen(true), []);
	const close = useCallback(() => setIsOpen(false), []);

	return {
		isOpen,
		open,
		close,
		setIsOpen,
	};
}
