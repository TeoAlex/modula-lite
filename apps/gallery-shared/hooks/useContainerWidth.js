/**
 * Modula Gallery - Container width hook
 *
 * Measures the width of a DOM node with ResizeObserver and returns a callback ref
 * and the current width. Port of react-grid-gallery's useContainerWidth.
 *
 * @package
 */

import { useRef, useCallback, useState } from '@wordpress/element';

/**
 * @param {number} defaultContainerWidth - Initial width (e.g. 0 until measured)
 * @return {{ containerRef: (node: HTMLElement | null) => void, containerWidth: number }}
 */
export function useContainerWidth(defaultContainerWidth = 0) {
	const ref = useRef(null);
	const observerRef = useRef();

	const [containerWidth, setContainerWidth] = useState(defaultContainerWidth);

	const containerRef = useCallback((node) => {
		observerRef.current?.disconnect();
		observerRef.current = undefined;

		ref.current = node;

		const updateWidth = () => {
			if (!ref.current) {
				return;
			}
			let width = ref.current.clientWidth;
			try {
				width = ref.current.getBoundingClientRect().width;
			} catch (err) {}
			const floored = Math.floor(width);
			setContainerWidth(floored);
			// If we got 0 (e.g. node not laid out yet), re-measure after paint
			if (floored <= 0 && node && typeof requestAnimationFrame !== 'undefined') {
				requestAnimationFrame(() => {
					if (ref.current) {
						const w = ref.current.clientWidth || ref.current.getBoundingClientRect().width;
						if (w > 0) {
							setContainerWidth(Math.floor(w));
						}
					}
				});
			}
		};

		updateWidth();

		if (node && typeof ResizeObserver !== 'undefined') {
			observerRef.current = new ResizeObserver(updateWidth);
			observerRef.current.observe(node);
		}
	}, []);

	return { containerRef, containerWidth };
}
