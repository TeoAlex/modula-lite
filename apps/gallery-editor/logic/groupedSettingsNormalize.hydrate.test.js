/**
 * Seam: init/reset hydrate (`normalizeGroupedDefaults`) fills missing/empty
 * grouped keys from schema defaults; authored values stay.
 *
 * @jest-environment jsdom
 */

jest.mock('gallery-shared/preview', () => {
	/**
	 * Test stand-in for layout policy (width clamp used by normalize).
	 *
	 * @param {Record<string, unknown>|null|undefined} grouped
	 */
	function getLayoutPolicy(grouped) {
		return {
			derived: {
				fitGridAlign: grouped?.layout?.fitGridImageAlign || 'center',
			},
			clampWidth(raw) {
				return raw;
			},
		};
	}
	return {
		DEFAULT_GALLERY_TYPE: 'grid',
		DEFAULT_MASONRY_GRID_TYPE: '3',
		getLayoutPolicy,
		normalizeUniformGridColumnSetting(value) {
			return value;
		},
	};
});

import { normalizeGroupedDefaults } from './groupedSettingsNormalize';

describe('grouped settings hydrate fills missing keys from schema defaults', () => {
	it('fills omitted width, type, and enableResponsive at schema defaults', () => {
		const grouped = {};
		normalizeGroupedDefaults(grouped);

		expect(grouped.general?.width).toBe('100%');
		expect(grouped.general?.type).toBe('grid');
		expect(grouped.responsive?.enableResponsive).toBe(true);
	});

	it('fills empty-string width from the schema default', () => {
		const grouped = { general: { width: '' } };
		normalizeGroupedDefaults(grouped);

		expect(grouped.general.width).toBe('100%');
	});

	it('does not overwrite authored Off, custom width, or non-default type', () => {
		const grouped = {
			general: { type: 'slider', width: '800px' },
			responsive: { enableResponsive: false },
		};
		normalizeGroupedDefaults(grouped);

		expect(grouped.general.type).toBe('slider');
		expect(grouped.general.width).toBe('800px');
		expect(grouped.responsive.enableResponsive).toBe(false);
	});
});
