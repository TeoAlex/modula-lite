/**
 * Zoom on hover ↔ Hover card treatment.
 *
 * @jest-environment node
 */

import {
	isZoomOnHoverEnabled,
	nextCardTreatmentForZoomOnHoverToggle,
} from './zoomOnHoverToggle';

describe('isZoomOnHoverEnabled', () => {
	it('is on only for zoom treatment', () => {
		expect(isZoomOnHoverEnabled('zoom')).toBe(true);
		expect(isZoomOnHoverEnabled('none')).toBe(false);
		expect(isZoomOnHoverEnabled('lift')).toBe(false);
		expect(isZoomOnHoverEnabled('grayscale')).toBe(false);
		expect(isZoomOnHoverEnabled(undefined)).toBe(false);
	});
});

describe('nextCardTreatmentForZoomOnHoverToggle', () => {
	it('turns on by forcing zoom', () => {
		expect(nextCardTreatmentForZoomOnHoverToggle('none', true)).toBe(
			'zoom'
		);
		expect(nextCardTreatmentForZoomOnHoverToggle('lift', true)).toBe(
			'zoom'
		);
		expect(nextCardTreatmentForZoomOnHoverToggle('grayscale', true)).toBe(
			'zoom'
		);
	});

	it('turns off zoom to none without touching other treatments', () => {
		expect(nextCardTreatmentForZoomOnHoverToggle('zoom', false)).toBe(
			'none'
		);
		expect(nextCardTreatmentForZoomOnHoverToggle('lift', false)).toBe(
			'lift'
		);
		expect(nextCardTreatmentForZoomOnHoverToggle('grayscale', false)).toBe(
			'grayscale'
		);
		expect(nextCardTreatmentForZoomOnHoverToggle('none', false)).toBe(
			'none'
		);
	});
});
