/**
 * Seam: Play icon resolve helpers — presets + custom without useCustomIcon gate.
 *
 * @jest-environment node
 */

import {
	resolveVideoPlayIconAttachmentId,
	resolveVideoPlayIconCustomSrc,
	resolveVideoPlayIconPresetPath,
} from './videoPlayIconResolve';

describe('resolveVideoPlayIconCustomSrc', () => {
	it('returns enriched URL when attachment URL is set even if useCustomIcon is false', () => {
		expect(
			resolveVideoPlayIconCustomSrc({
				useCustomIcon: false,
				customVideoIconUrl: 'https://example.com/icon.png',
				customVideoIcon: 0,
			})
		).toBe('https://example.com/icon.png');
	});

	it('returns http(s) string stored on customVideoIcon', () => {
		expect(
			resolveVideoPlayIconCustomSrc({
				useCustomIcon: false,
				customVideoIcon: 'https://cdn.example.com/play.svg',
			})
		).toBe('https://cdn.example.com/play.svg');
	});

	it('returns empty when no URL and no usable attachment', () => {
		expect(
			resolveVideoPlayIconCustomSrc({
				useCustomIcon: true,
				customVideoIcon: 0,
			})
		).toBe('');
	});
});

describe('resolveVideoPlayIconAttachmentId', () => {
	it('returns attachment id when set even if useCustomIcon is false', () => {
		expect(
			resolveVideoPlayIconAttachmentId({
				useCustomIcon: false,
				customVideoIcon: 42,
			})
		).toBe(42);
	});

	it('returns 0 when id is missing', () => {
		expect(
			resolveVideoPlayIconAttachmentId({
				useCustomIcon: true,
				customVideoIcon: 0,
			})
		).toBe(0);
	});
});

describe('resolveVideoPlayIconPresetPath', () => {
	it('returns Classic-catalog path for simple_solid (distinct from default)', () => {
		const solid = resolveVideoPlayIconPresetPath('simple_solid');
		const def = resolveVideoPlayIconPresetPath('default');
		expect(solid).toBe('M3 22v-20l18 10-18 10z');
		expect(def).toContain('17.421875');
		expect(solid).not.toBe(def);
	});

	it('falls back to default path for unknown keys', () => {
		expect(resolveVideoPlayIconPresetPath('not-a-real-icon')).toBe(
			resolveVideoPlayIconPresetPath('default')
		);
	});
});
