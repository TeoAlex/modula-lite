/**
 * Seam: the hover builder a Motion hover choice plays in the editor preview,
 * the mirror of `Motion_Settings::played_hover_builder()` (tests/test-motion-settings.php
 * covers the PHP side with the same cases), and which gallery types play the
 * "This layout" options. Data only, no animation output.
 *
 * @jest-environment node
 */

import motionRuntime from './modula-motion-runtime.json';
import {
	getPlayedHoverBuilder,
	playsLayoutMotion,
	resolveGalleryHoverBuilder,
} from './motionRuntime';

const cinematic = {
	...motionRuntime.hoverBuilders['cinematic-dark'],
	sourcePresetId: 'cinematic-dark',
};
const own = { ...cinematic, dimOverlay: false, titleEnter: 'scale' };

describe('resolveGalleryHoverBuilder', () => {
	it('plays the stored builder for custom, an unknown value or no choice', () => {
		for (const hover of ['custom', 'not-a-preset', undefined]) {
			expect(
				resolveGalleryHoverBuilder({
					general: { type: 'grid' },
					motion: { hover, speed: 'slow' },
					hover: { builder: own },
				})
			).toBe(own);
		}
	});

	it('plays the recommendation for auto, keeping Darken on hover and the stamp', () => {
		expect(
			resolveGalleryHoverBuilder({
				general: { type: 'grid' },
				motion: { hover: 'auto', speed: 'normal' },
				hover: { builder: own },
			})
		).toEqual({
			...motionRuntime.hoverBuilders.zoom,
			dimOverlay: false,
			sourcePresetId: 'cinematic-dark',
		});
	});

	it('scales every preset timing by the speed, rounded', () => {
		const slow = resolveGalleryHoverBuilder({
			general: { type: 'grid' },
			motion: { hover: 'cinematic-dark', speed: 'slow' },
			hover: { builder: cinematic },
		});
		const fast = resolveGalleryHoverBuilder({
			general: { type: 'grid' },
			motion: { hover: 'cinematic-dark', speed: 'fast' },
			hover: { builder: cinematic },
		});

		expect([
			slow.cardEnterDurationMs,
			slow.titleEnterDelayMs,
			slow.socialEnterStaggerMs,
		]).toEqual([588, 70, 112]);
		expect([fast.cardEnterDurationMs, fast.cardEnterDelayMs]).toEqual([
			273, 33,
		]);
		expect(slow.cardTreatment).toBe('lift');
	});

	it('plays a preset without a stored builder (the Pro Albums canvas), without Darken on hover or the stamp', () => {
		const played = getPlayedHoverBuilder('cinematic-dark', 'slow');

		expect(played.cardEnterDurationMs).toBe(588);
		expect(played.cardTreatment).toBe('lift');
		for (const key of motionRuntime.storedBuilderKeys) {
			expect(played).not.toHaveProperty(key);
		}
		expect(getPlayedHoverBuilder('custom', 'normal')).toBeUndefined();
	});

	it('plays a migrated preset at normal pace exactly as stored', () => {
		expect(
			resolveGalleryHoverBuilder({
				general: { type: 'grid' },
				motion: { hover: 'cinematic-dark', speed: 'normal' },
				hover: { builder: cinematic },
			})
		).toEqual(cinematic);
	});

	it('leaves a gallery without a builder without one', () => {
		expect(
			resolveGalleryHoverBuilder({ motion: { hover: 'zoom' } })
		).toBeUndefined();
	});
});

describe('playsLayoutMotion', () => {
	const gallery = (type, motion) => ({ general: { type }, motion });

	it('plays each "This layout" option on its own gallery type only', () => {
		const on = { widen: true, movePrints: true };
		expect(playsLayoutMotion(gallery('justified-grid', on), 'widen')).toBe(
			true
		);
		expect(playsLayoutMotion(gallery('polaroid', on), 'movePrints')).toBe(
			true
		);
		expect(playsLayoutMotion(gallery('polaroid', on), 'widen')).toBe(false);
		expect(playsLayoutMotion(gallery('grid', on), 'movePrints')).toBe(
			false
		);
	});

	it('plays nothing when the option is off, missing or unknown', () => {
		expect(
			playsLayoutMotion(
				gallery('justified-grid', { widen: false }),
				'widen'
			)
		).toBe(false);
		expect(playsLayoutMotion(gallery('polaroid', {}), 'movePrints')).toBe(
			false
		);
		expect(
			playsLayoutMotion(gallery('polaroid', { phones: true }), 'phones')
		).toBe(false);
	});
});
