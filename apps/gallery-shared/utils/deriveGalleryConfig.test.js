/**
 * Seam: grouped settings + extras → gallery config.
 *
 * @package
 */

import fs from 'fs';
import path from 'path';
import { deriveGalleryConfig } from './deriveGalleryConfig';

describe('deriveGalleryConfig', () => {
	it('puts gallery type from grouped settings on gallery config', () => {
		const config = deriveGalleryConfig({
			general: { type: 'uniform-grid' },
		});
		expect(config.type).toBe('uniform-grid');
	});

	it('puts preview viewport extra on gallery config', () => {
		const config = deriveGalleryConfig(
			{ general: { type: 'grid' } },
			{ previewViewport: 'mobile' }
		);
		expect(config.previewViewport).toBe('mobile');
	});

	it('uses legacy config when grouped settings are empty', () => {
		const config = deriveGalleryConfig(
			{},
			{ legacyConfig: { type: 'custom-grid', columns: 4 } }
		);
		expect(config.type).toBe('custom-grid');
		expect(config.columns).toBe(4);
	});

	it('is not re-exported from the public preview or runtime entry', () => {
		const previewSrc = fs.readFileSync(
			path.join(__dirname, '../preview.js'),
			'utf8'
		);
		const runtimeSrc = fs.readFileSync(
			path.join(__dirname, '../runtime.js'),
			'utf8'
		);
		expect(previewSrc).not.toMatch(/deriveGalleryConfig/);
		expect(runtimeSrc).not.toMatch(/deriveGalleryConfig/);
	});
});
