/**
 * Seam: settings→config — Video max-height defaults to 100vh.
 *
 * @jest-environment node
 */

import { settingsToConfig } from './settingsToConfig';

describe('Video max-height (settings→config)', () => {
	it('defaults to 100vh when the key is missing', () => {
		const config = settingsToConfig({
			general: { type: 'video' },
		});
		expect(config.video.maxHeight).toBe('100vh');
	});

	it('maps author vh / px strings from video.maxHeight', () => {
		expect(
			settingsToConfig({
				general: { type: 'video' },
				video: { maxHeight: '80vh' },
			}).video.maxHeight
		).toBe('80vh');
		expect(
			settingsToConfig({
				general: { type: 'video' },
				video: { maxHeight: '720px' },
			}).video.maxHeight
		).toBe('720px');
	});
});
