/**
 * Seam: Video playlist chrome — scrollbar visibility drives drag-to-scroll.
 *
 * @jest-environment node
 */

import {
	applyPlaylistPointerDrag,
	resolvePlaylistScrollbarChrome,
	shouldSuppressPlaylistThumbClick,
} from './playlistScrollbarChrome';

describe('resolvePlaylistScrollbarChrome', () => {
	it('hides the scrollbar and enables drag by default', () => {
		expect(resolvePlaylistScrollbarChrome({})).toEqual({
			showScrollbar: false,
			dragEnabled: true,
		});
		expect(
			resolvePlaylistScrollbarChrome({ video: {} })
		).toEqual({
			showScrollbar: false,
			dragEnabled: true,
		});
	});

	it('disables drag when the scrollbar is shown', () => {
		expect(
			resolvePlaylistScrollbarChrome({
				video: { showPlaylistScrollbar: true },
			})
		).toEqual({
			showScrollbar: true,
			dragEnabled: false,
		});
	});
});

describe('applyPlaylistPointerDrag', () => {
	it('scrolls the bottom strip on the horizontal axis', () => {
		expect(
			applyPlaylistPointerDrag({
				axis: 'x',
				startScrollLeft: 40,
				startScrollTop: 0,
				deltaX: 12,
				deltaY: 99,
			})
		).toEqual({ scrollLeft: 28, scrollTop: 0 });
	});

	it('scrolls the side strip on the vertical axis', () => {
		expect(
			applyPlaylistPointerDrag({
				axis: 'y',
				startScrollLeft: 0,
				startScrollTop: 80,
				deltaX: 99,
				deltaY: 20,
			})
		).toEqual({ scrollLeft: 0, scrollTop: 60 });
	});
});

describe('shouldSuppressPlaylistThumbClick', () => {
	it('keeps clicks when the pointer barely moved', () => {
		expect(shouldSuppressPlaylistThumbClick(0)).toBe(false);
		expect(shouldSuppressPlaylistThumbClick(4)).toBe(false);
	});

	it('suppresses clicks after a real drag', () => {
		expect(shouldSuppressPlaylistThumbClick(5)).toBe(true);
		expect(shouldSuppressPlaylistThumbClick(40)).toBe(true);
	});
});
