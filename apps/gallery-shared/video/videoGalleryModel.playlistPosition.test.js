/**
 * Seam: a Video playlist set to the right moves under the player in a narrow
 * gallery, and the strip's scroll axis follows the position that is drawn.
 *
 * @jest-environment node
 */

import {
	resolveEffectivePlaylistPosition,
	resolvePlaylistPosition,
	resolvePlaylistScrollAxis,
} from './videoGalleryModel';

const rightPlaylist = { video: { playlistPosition: 'right' } };
const bottomPlaylist = { video: { playlistPosition: 'bottom' } };

describe('resolveEffectivePlaylistPosition', () => {
	it('keeps a right playlist beside the player in a wide gallery', () => {
		expect(resolveEffectivePlaylistPosition(rightPlaylist, 1200)).toBe(
			'right'
		);
		expect(resolveEffectivePlaylistPosition(rightPlaylist, 601)).toBe(
			'right'
		);
	});

	it('moves a right playlist under the player in a phone-width gallery', () => {
		expect(resolveEffectivePlaylistPosition(rightPlaylist, 375)).toBe(
			'bottom'
		);
		expect(resolveEffectivePlaylistPosition(rightPlaylist, 600)).toBe(
			'bottom'
		);
	});

	it('treats a gallery with no saved position as a right playlist', () => {
		expect(resolveEffectivePlaylistPosition({}, 375)).toBe('bottom');
		expect(resolveEffectivePlaylistPosition({}, 1200)).toBe('right');
		expect(resolveEffectivePlaylistPosition(undefined, 1200)).toBe('right');
	});

	it('keeps the saved position until the gallery has been measured', () => {
		expect(resolveEffectivePlaylistPosition(rightPlaylist, 0)).toBe(
			'right'
		);
		expect(resolveEffectivePlaylistPosition(rightPlaylist, undefined)).toBe(
			'right'
		);
	});

	it('follows the gallery phone breakpoint', () => {
		const config = { ...rightPlaylist, treatAsPhoneUnder: 480 };
		expect(resolveEffectivePlaylistPosition(config, 600)).toBe('right');
		expect(resolveEffectivePlaylistPosition(config, 480)).toBe('bottom');
	});

	it('leaves a bottom playlist under the player at every width', () => {
		expect(resolveEffectivePlaylistPosition(bottomPlaylist, 375)).toBe(
			'bottom'
		);
		expect(resolveEffectivePlaylistPosition(bottomPlaylist, 1200)).toBe(
			'bottom'
		);
	});

	it('follows the device chosen in the editor preview, not the canvas width', () => {
		expect(
			resolveEffectivePlaylistPosition(
				{ ...rightPlaylist, previewViewport: 'mobile' },
				1200
			)
		).toBe('bottom');
		expect(
			resolveEffectivePlaylistPosition(
				{ ...rightPlaylist, previewViewport: 'tablet' },
				375
			)
		).toBe('right');
		expect(
			resolveEffectivePlaylistPosition(
				{ ...rightPlaylist, previewViewport: 'desktop' },
				375
			)
		).toBe('right');
	});

	it('does not change the saved position', () => {
		expect(resolvePlaylistPosition(rightPlaylist)).toBe('right');
		expect(resolvePlaylistPosition(bottomPlaylist)).toBe('bottom');
	});
});

describe('resolvePlaylistScrollAxis', () => {
	it('scrolls a playlist under the player sideways', () => {
		expect(resolvePlaylistScrollAxis('bottom')).toBe('x');
	});

	it('scrolls a playlist beside the player up and down', () => {
		expect(resolvePlaylistScrollAxis('right')).toBe('y');
	});

	it('scrolls a stacked right playlist sideways', () => {
		expect(
			resolvePlaylistScrollAxis(
				resolveEffectivePlaylistPosition(rightPlaylist, 375)
			)
		).toBe('x');
	});
});
