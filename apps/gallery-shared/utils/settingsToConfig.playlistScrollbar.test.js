/**
 * Seam: settings→config — Video playlist scrollbar defaults hidden (drag on).
 *
 * @jest-environment node
 */

import { settingsToConfig } from './settingsToConfig';

describe('Video playlist scrollbar (settings→config)', () => {
	it('defaults to hidden when the key is missing', () => {
		const config = settingsToConfig({
			general: { type: 'video' },
		});
		expect(config.video.showPlaylistScrollbar).toBe(false);
	});

	it('maps on / off from video.showPlaylistScrollbar', () => {
		expect(
			settingsToConfig({
				general: { type: 'video' },
				video: { showPlaylistScrollbar: true },
			}).video.showPlaylistScrollbar
		).toBe(true);
		expect(
			settingsToConfig({
				general: { type: 'video' },
				video: { showPlaylistScrollbar: false },
			}).video.showPlaylistScrollbar
		).toBe(false);
		expect(
			settingsToConfig({
				general: { type: 'video' },
				video: { showPlaylistScrollbar: '1' },
			}).video.showPlaylistScrollbar
		).toBe(true);
	});
});
