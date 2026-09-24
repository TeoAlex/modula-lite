/**
 * Drag-to-scroll for the Beta Video playlist strip when the scrollbar is hidden.
 *
 * @package
 */

import { useEffect } from '@wordpress/element';
import {
	applyPlaylistPointerDrag,
	shouldSuppressPlaylistThumbClick,
} from '../video/playlistScrollbarChrome';

/**
 * @param {import('react').RefObject<HTMLElement|null>} ref Overflow strip element.
 * @param {Object} options
 * @param {boolean} options.enabled
 * @param {'x'|'y'} options.axis
 */
export default function usePlaylistDragScroll(ref, { enabled, axis }) {
	useEffect(() => {
		const el = ref.current;
		if (!el || !enabled) {
			return undefined;
		}

		let activePointerId = null;
		let startX = 0;
		let startY = 0;
		let startScrollLeft = 0;
		let startScrollTop = 0;
		let dragDistance = 0;
		let suppressClick = false;

		const onPointerDown = (event) => {
			if (event.button !== 0) {
				return;
			}
			activePointerId = event.pointerId;
			startX = event.clientX;
			startY = event.clientY;
			startScrollLeft = el.scrollLeft;
			startScrollTop = el.scrollTop;
			dragDistance = 0;
			suppressClick = false;
			if (typeof el.setPointerCapture === 'function') {
				el.setPointerCapture(event.pointerId);
			}
		};

		const onPointerMove = (event) => {
			if (activePointerId !== event.pointerId) {
				return;
			}
			const deltaX = event.clientX - startX;
			const deltaY = event.clientY - startY;
			dragDistance = Math.hypot(deltaX, deltaY);
			if (!shouldSuppressPlaylistThumbClick(dragDistance)) {
				return;
			}
			suppressClick = true;
			const next = applyPlaylistPointerDrag({
				axis,
				startScrollLeft,
				startScrollTop,
				deltaX,
				deltaY,
			});
			el.scrollLeft = next.scrollLeft;
			el.scrollTop = next.scrollTop;
		};

		const endPointer = (event) => {
			if (activePointerId !== event.pointerId) {
				return;
			}
			if (
				typeof el.releasePointerCapture === 'function' &&
				el.hasPointerCapture?.(event.pointerId)
			) {
				el.releasePointerCapture(event.pointerId);
			}
			activePointerId = null;
			/*
			 * Eat the click that belongs to this gesture (if any), then unlock
			 * so a later thumb click is not cancelled when no click was synthesized.
			 */
			if (suppressClick) {
				window.setTimeout(() => {
					suppressClick = false;
				}, 0);
			}
		};

		const onClickCapture = (event) => {
			if (!suppressClick) {
				return;
			}
			event.preventDefault();
			event.stopPropagation();
		};

		el.addEventListener('pointerdown', onPointerDown);
		el.addEventListener('pointermove', onPointerMove);
		el.addEventListener('pointerup', endPointer);
		el.addEventListener('pointercancel', endPointer);
		el.addEventListener('click', onClickCapture, true);

		return () => {
			el.removeEventListener('pointerdown', onPointerDown);
			el.removeEventListener('pointermove', onPointerMove);
			el.removeEventListener('pointerup', endPointer);
			el.removeEventListener('pointercancel', endPointer);
			el.removeEventListener('click', onClickCapture, true);
		};
	}, [ref, enabled, axis]);
}
