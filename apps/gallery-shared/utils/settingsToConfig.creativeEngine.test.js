/**
 * Seam: settings→config carries the Creative tile engine; a gallery saved
 * before the key reads as packery, so its look does not change.
 *
 * @jest-environment node
 */

import { settingsToConfig } from './settingsToConfig';

describe('Creative tile engine (settings→config)', () => {
	it('defaults to packery when the key is missing', () => {
		const config = settingsToConfig({
			general: { type: 'creative-gallery' },
		});
		expect(config.creativeEngine).toBe('packery');
	});

	it('maps mosaic and normalises anything else to packery', () => {
		expect(
			settingsToConfig({
				general: { type: 'creative-gallery', creativeEngine: 'mosaic' },
			}).creativeEngine
		).toBe('mosaic');
		expect(
			settingsToConfig({
				general: { type: 'creative-gallery', creativeEngine: 'tiled' },
			}).creativeEngine
		).toBe('packery');
	});
});
