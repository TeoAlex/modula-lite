/**
 * Seam: settings→config — gallery alignment defaults to Center when missing.
 *
 * @jest-environment node
 */

import { settingsToConfig } from './settingsToConfig';

describe('Gallery alignment (settings→config)', () => {
	it('defaults to center when the key is missing', () => {
		const config = settingsToConfig({
			general: { type: 'creative', width: '60%' },
		});
		expect(config.alignment).toBe('center');
	});

	it('maps left / center / right from general.alignment', () => {
		expect(
			settingsToConfig({
				general: { type: 'creative', alignment: 'left' },
			}).alignment
		).toBe('left');
		expect(
			settingsToConfig({
				general: { type: 'video', alignment: 'right' },
			}).alignment
		).toBe('right');
		expect(
			settingsToConfig({
				general: { type: 'grid', alignment: 'center' },
			}).alignment
		).toBe('center');
	});

	it('falls back to center for blank or invalid values', () => {
		expect(
			settingsToConfig({
				general: { type: 'creative', alignment: '' },
			}).alignment
		).toBe('center');
		expect(
			settingsToConfig({
				general: { type: 'creative', alignment: 'wide' },
			}).alignment
		).toBe('center');
	});
});
