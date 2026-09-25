/**
 * Seam: video main-player remount identity + in-place unmute/play.
 *
 * @jest-environment node
 */

import fs from 'fs';
import path from 'path';
import {
	getVideoGalleryPlayerRemountInputs,
	playVideoGalleryPlayer,
	resolveVideoGalleryStartMuted,
	shouldAdvancePlaylistOnVideoEnd,
} from './videoGalleryPlayerControls';

describe('getVideoGalleryPlayerRemountInputs', () => {
	it('keys remount off the active item identity, not user interaction', () => {
		const video = {
			playbackUrl: 'https://cdn.example/a.mp4',
			youtubeId: null,
			vimeoId: null,
			kind: 'html5',
			autoplayThumbnail: false,
			loopVideos: false,
			poster: 'https://cdn.example/a.jpg',
		};

		expect(getVideoGalleryPlayerRemountInputs(video)).toEqual({
			playbackUrl: 'https://cdn.example/a.mp4',
			youtubeId: null,
			vimeoId: null,
			kind: 'html5',
			autoplayThumbnail: false,
			loopVideos: false,
			poster: 'https://cdn.example/a.jpg',
		});
		expect(
			Object.keys(getVideoGalleryPlayerRemountInputs(video))
		).not.toContain('userHasInteracted');
	});

	it('changes when the playlist item changes', () => {
		const a = getVideoGalleryPlayerRemountInputs({
			playbackUrl: 'https://cdn.example/a.mp4',
			kind: 'html5',
			autoplayThumbnail: false,
			loopVideos: false,
			poster: 'https://cdn.example/a.jpg',
		});
		const b = getVideoGalleryPlayerRemountInputs({
			playbackUrl: 'https://cdn.example/b.mp4',
			kind: 'html5',
			autoplayThumbnail: false,
			loopVideos: false,
			poster: 'https://cdn.example/b.jpg',
		});
		expect(a).not.toEqual(b);
	});

	it('changes when loop-on-end toggles', () => {
		const off = getVideoGalleryPlayerRemountInputs({
			playbackUrl: 'https://cdn.example/a.mp4',
			kind: 'html5',
			autoplayThumbnail: false,
			loopVideos: false,
			poster: null,
		});
		const on = getVideoGalleryPlayerRemountInputs({
			playbackUrl: 'https://cdn.example/a.mp4',
			kind: 'html5',
			autoplayThumbnail: false,
			loopVideos: true,
			poster: null,
		});
		expect(off).not.toEqual(on);
	});
});

describe('shouldAdvancePlaylistOnVideoEnd', () => {
	it('advances the playlist when loop is off', () => {
		expect(shouldAdvancePlaylistOnVideoEnd(false)).toBe(true);
	});

	it('keeps the active clip when loop is on', () => {
		expect(shouldAdvancePlaylistOnVideoEnd(true)).toBe(false);
	});
});

describe('VideoGalleryMainPlayer remount wiring', () => {
	it('does not list userHasInteracted in the provider mount effect deps', () => {
		const src = fs.readFileSync(
			path.join(__dirname, 'VideoGalleryMainPlayer.jsx'),
			'utf8'
		);
		const mountDepsMatch = src.match(
			/\/\/ Remount only when the active item[\s\S]*?\}, \[([\s\S]*?)\]\);/
		);
		expect(mountDepsMatch).not.toBeNull();
		expect(mountDepsMatch[1]).not.toMatch(/userHasInteracted/);
		expect(mountDepsMatch[1]).toMatch(/remountInputs\.playbackUrl/);
	});
});

describe('resolveVideoGalleryStartMuted', () => {
	it('mutes only muted autoplay before the first gesture', () => {
		expect(resolveVideoGalleryStartMuted(true, false)).toBe(true);
		expect(resolveVideoGalleryStartMuted(true, true)).toBe(false);
		expect(resolveVideoGalleryStartMuted(false, false)).toBe(false);
		expect(resolveVideoGalleryStartMuted(false, true)).toBe(false);
	});
});

describe('playVideoGalleryPlayer', () => {
	it('unmutes and plays a YouTube player in place', () => {
		const player = {
			unMute: jest.fn(),
			playVideo: jest.fn(),
		};
		playVideoGalleryPlayer({ kind: 'youtube', player });
		expect(player.unMute).toHaveBeenCalledTimes(1);
		expect(player.playVideo).toHaveBeenCalledTimes(1);
	});

	it('unmutes and plays a Vimeo player in place', () => {
		const player = {
			setMuted: jest.fn(),
			play: jest.fn(),
		};
		playVideoGalleryPlayer({ kind: 'vimeo', player });
		expect(player.setMuted).toHaveBeenCalledWith(false);
		expect(player.play).toHaveBeenCalledTimes(1);
	});

	it('unmutes and plays an HTML5 element in place', () => {
		const html5El = {
			muted: true,
			play: jest.fn(() => Promise.resolve()),
		};
		playVideoGalleryPlayer({ kind: 'html5', html5El });
		expect(html5El.muted).toBe(false);
		expect(html5El.play).toHaveBeenCalledTimes(1);
	});
});
