import { proofingSelectionSliderMax } from './proofingSelectionCoupling';

describe('proofingSelectionSliderMax', () => {
	it('caps the maximum at the gallery size', () => {
		expect(proofingSelectionSliderMax('proofing.maxSelection', 7, 3)).toBe(
			7
		);
	});

	it('caps the minimum at a finite maximum', () => {
		expect(proofingSelectionSliderMax('proofing.minSelection', 7, 3)).toBe(
			3
		);
	});

	it('caps the minimum at the gallery size when the maximum is unlimited', () => {
		expect(proofingSelectionSliderMax('proofing.minSelection', 7, 0)).toBe(
			7
		);
	});

	it('caps the minimum at the gallery size when the maximum is above it', () => {
		expect(proofingSelectionSliderMax('proofing.minSelection', 7, 20)).toBe(
			7
		);
	});

	it('reads unparseable counts as zero', () => {
		expect(
			proofingSelectionSliderMax('proofing.minSelection', 4, 'x')
		).toBe(4);
		expect(proofingSelectionSliderMax('proofing.maxSelection', -2, 3)).toBe(
			0
		);
	});
});
