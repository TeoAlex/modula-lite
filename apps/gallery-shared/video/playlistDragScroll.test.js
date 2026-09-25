/**
 * Seam: playlist strip drag-scroll vs thumb click (pointer capture timing).
 *
 * @jest-environment jsdom
 */

import { attachPlaylistDragScroll } from './playlistDragScroll';
import { PLAYLIST_DRAG_CLICK_THRESHOLD_PX } from './playlistScrollbarChrome';

/**
 * jsdom does not implement PointerEvent; mirror the fields our handlers read.
 */
class TestPointerEvent extends Event {
	/**
	 * @param {string} type
	 * @param {Object} [props]
	 */
	constructor(type, props = {}) {
		super(type, props);
		this.pointerId = props.pointerId ?? 0;
		this.button = props.button ?? 0;
		this.clientX = props.clientX ?? 0;
		this.clientY = props.clientY ?? 0;
	}
}

function createStrip() {
	const el = document.createElement('div');
	el.scrollLeft = 0;
	el.scrollTop = 0;
	el.setPointerCapture = jest.fn();
	el.releasePointerCapture = jest.fn();
	el.hasPointerCapture = jest.fn(() => false);
	document.body.appendChild(el);
	return el;
}

function dispatchPointer(el, type, props) {
	el.dispatchEvent(
		new TestPointerEvent(type, {
			bubbles: true,
			cancelable: true,
			pointerId: 1,
			button: 0,
			clientX: 0,
			clientY: 0,
			...props,
		})
	);
}

describe('attachPlaylistDragScroll', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('does not capture the pointer on pointerdown (keeps thumb click target)', () => {
		const el = createStrip();
		const detach = attachPlaylistDragScroll(el, { axis: 'x' });

		dispatchPointer(el, 'pointerdown', { clientX: 40, clientY: 10 });

		expect(el.setPointerCapture).not.toHaveBeenCalled();
		detach();
	});

	it('captures only after the pointer moves past the click threshold', () => {
		const el = createStrip();
		const detach = attachPlaylistDragScroll(el, { axis: 'x' });

		dispatchPointer(el, 'pointerdown', { clientX: 40, clientY: 10 });
		dispatchPointer(el, 'pointermove', {
			clientX: 40 + PLAYLIST_DRAG_CLICK_THRESHOLD_PX - 1,
			clientY: 10,
		});
		expect(el.setPointerCapture).not.toHaveBeenCalled();

		dispatchPointer(el, 'pointermove', {
			clientX: 40 + PLAYLIST_DRAG_CLICK_THRESHOLD_PX,
			clientY: 10,
		});
		expect(el.setPointerCapture).toHaveBeenCalledWith(1);
		expect(el.scrollLeft).toBe(-PLAYLIST_DRAG_CLICK_THRESHOLD_PX);
		detach();
	});

	it('does not suppress a click when the gesture stayed under the threshold', () => {
		const el = createStrip();
		const detach = attachPlaylistDragScroll(el, { axis: 'x' });
		const click = new Event('click', {
			bubbles: true,
			cancelable: true,
		});
		const stopSpy = jest.spyOn(click, 'stopPropagation');

		dispatchPointer(el, 'pointerdown', { clientX: 40, clientY: 10 });
		dispatchPointer(el, 'pointermove', { clientX: 42, clientY: 10 });
		dispatchPointer(el, 'pointerup', { clientX: 42, clientY: 10 });
		el.dispatchEvent(click);

		expect(click.defaultPrevented).toBe(false);
		expect(stopSpy).not.toHaveBeenCalled();
		detach();
	});

	it('suppresses the synthetic click after a real drag', () => {
		const el = createStrip();
		const detach = attachPlaylistDragScroll(el, { axis: 'x' });
		const click = new Event('click', {
			bubbles: true,
			cancelable: true,
		});

		dispatchPointer(el, 'pointerdown', { clientX: 40, clientY: 10 });
		dispatchPointer(el, 'pointermove', {
			clientX: 40 + PLAYLIST_DRAG_CLICK_THRESHOLD_PX + 10,
			clientY: 10,
		});
		dispatchPointer(el, 'pointerup', {
			clientX: 40 + PLAYLIST_DRAG_CLICK_THRESHOLD_PX + 10,
			clientY: 10,
		});
		el.dispatchEvent(click);

		expect(click.defaultPrevented).toBe(true);
		detach();
	});
});
