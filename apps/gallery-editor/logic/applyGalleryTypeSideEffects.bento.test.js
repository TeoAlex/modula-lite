/**
 * Seam: choosing Bento in the type select stamps the Bento look (columns per
 * breakpoint, gutter, rounded corners) over the gallery's current values;
 * leaving Bento writes nothing back (ADR 0058).
 */

// The `preview` barrel loads components; route it to the real modules the side effects read.
jest.mock('gallery-shared/preview', () => ({
	...jest.requireActual('gallery-shared/constants/galleryLayoutDefaults'),
	...jest.requireActual('gallery-shared/utils/getLayoutPolicy'),
}));

import { applyGalleryTypeSideEffects } from './applyGalleryTypeSideEffects';

/**
 * TanStack Form stand-in: grouped values and `setFieldValue` by dotted path.
 *
 * @param {Record<string, Record<string, unknown>>} initial
 * @return {{ state: { values: Object }, setFieldValue: Function }} Form stand-in.
 */
function createForm(initial) {
	const values = structuredClone(initial);
	return {
		state: { values },
		setFieldValue(path, value) {
			const [group, key] = String(path).split('.');
			values[group] = { ...(values[group] ?? {}), [key]: value };
		},
	};
}

/** A Masonry gallery with its own columns, spacing and square corners. */
const MASONRY_VALUES = {
	general: { type: 'grid' },
	layout: { gridType: '6', gutter: 30, tabletGutter: 20, mobileGutter: 0 },
	responsive: { enableResponsive: true, tabletColumns: 5, mobileColumns: 1 },
	style: { borderRadius: 0, borderSize: 2 },
	pagination: { enablePagination: true },
	filters: { filters: ['weddings'] },
};

describe('Choosing the Bento gallery type', () => {
	it('stamps 4 / 3 / 2 columns, a 12px gutter everywhere and 16px corners over the current values', () => {
		const form = createForm(MASONRY_VALUES);

		applyGalleryTypeSideEffects(form, 'grid', 'bento');

		const { layout, responsive, style } = form.state.values;
		expect(layout.gridType).toBe('4');
		expect(responsive.tabletColumns).toBe(3);
		expect(responsive.mobileColumns).toBe(2);
		expect(layout.gutter).toBe(12);
		expect(layout.tabletGutter).toBe(12);
		expect(layout.mobileGutter).toBe(12);
		expect(style.borderRadius).toBe(16);
	});

	it('leaves the settings Bento does not stamp, and keeps pagination and filters', () => {
		const form = createForm(MASONRY_VALUES);

		applyGalleryTypeSideEffects(form, 'grid', 'bento');

		const { responsive, style, pagination, filters } = form.state.values;
		expect(responsive.enableResponsive).toBe(true);
		expect(style.borderSize).toBe(2);
		expect(pagination.enablePagination).toBe(true);
		expect(filters.filters).toEqual(['weddings']);
	});

	it('writes nothing back when switching from Bento to another type', () => {
		const bento = createForm(MASONRY_VALUES);
		applyGalleryTypeSideEffects(bento, 'grid', 'bento');
		const stamped = structuredClone(bento.state.values);

		applyGalleryTypeSideEffects(bento, 'bento', 'uniform-grid');

		const { layout, responsive, style } = bento.state.values;
		expect(layout).toEqual(stamped.layout);
		expect(responsive).toEqual(stamped.responsive);
		expect(style).toEqual(stamped.style);
	});
});
