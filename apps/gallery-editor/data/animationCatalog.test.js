/**
 * Seam: the editor's read of the Motion recommendation (generated catalog).
 * It must resolve `auto` as Motion_Settings::resolve() does in PHP
 * (tests/test-motion-settings.php covers the full table).
 */

import {
	getMotionRecommendation,
	resolveMotionChoice,
} from './animationCatalog';

describe('Motion recommendation', () => {
	it('reads the design table, with the others row for unlisted types', () => {
		expect(getMotionRecommendation('entrance', 'grid')).toBe('develop');
		expect(getMotionRecommendation('hover', 'fit-grid')).toBe('spot');
		expect(getMotionRecommendation('entrance', 'freeform')).toBe('rise');
		expect(getMotionRecommendation('hover', 'template')).toBe('zoom');
		expect(getMotionRecommendation('unknown', 'grid')).toBe('');
	});

	it('resolves auto to the recommendation once the catalog has it', () => {
		expect(resolveMotionChoice('hover', 'auto', 'polaroid')).toBe('none');
		expect(resolveMotionChoice('entrance', 'auto', 'grid')).toBe('develop');
	});

	it('resolves auto to custom while the recommended preset is pending', () => {
		expect(resolveMotionChoice('hover', 'auto', 'grid')).toBe('custom');
	});

	it('keeps an explicit choice whatever the gallery type', () => {
		expect(resolveMotionChoice('hover', 'center-hero', 'polaroid')).toBe(
			'center-hero'
		);
		expect(resolveMotionChoice('entrance', 'none', 'grid')).toBe('none');
		expect(resolveMotionChoice('hover', 'custom', 'grid')).toBe('custom');
	});
});
