/**
 * Seam: dynamic pagination/filter color CSS still emits when theme inherit is on.
 *
 * @jest-environment node
 */

import { buildFilterBarDynamicCss } from './buildFilterBarDynamicCss';
import { buildPaginationDynamicCss } from './buildPaginationDynamicCss';

describe('theme-inherited visitor controls — color overrides still apply', () => {
	it('emits pagination colors regardless of themeInheritControls', () => {
		const css = buildPaginationDynamicCss('#modula-1', {
			paginationColor: '#112233',
			activePaginationColor: '#445566',
			themeInheritControls: true,
		});
		expect(css).toContain('#112233');
		expect(css).toContain('#445566');
	});

	it('emits filter link colors regardless of themeInheritControls on config', () => {
		const css = buildFilterBarDynamicCss(
			'#modula-1',
			{
				filterLinkColor: '#aabbcc',
				filterLinkHoverColor: '#ddeeff',
			},
			{ themeInheritControls: true }
		);
		expect(css).toContain('#aabbcc');
		expect(css).toContain('#ddeeff');
	});
});
