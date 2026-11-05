/**
 * Seam: buildLightboxV6OptsFromFlat — inline container custom properties.
 *
 * Fancybox 6 slide keyframes compute `calc(-100% - var(--f-carousel-gap, 0))`.
 * A unitless `0` makes that calc invalid, the transform resolves to `none`, and
 * outgoing/incoming slides overlap instead of animating.
 *
 * @jest-environment jsdom
 */

import { buildLightboxV6OptsFromFlat } from './buildLightboxV6Opts';

describe('buildLightboxV6OptsFromFlat mainStyle', () => {
	it('sets --f-carousel-gap as a length so slide keyframes stay valid', () => {
		const { mainStyle } = buildLightboxV6OptsFromFlat({ gallery_id: 7 });

		expect(mainStyle['--f-carousel-gap']).toBe('0px');
	});

	it('never sets a carousel custom property to a unitless zero', () => {
		const { mainStyle } = buildLightboxV6OptsFromFlat({ gallery_id: 7 });
		const unitlessZero = Object.entries(mainStyle).filter(
			([name, value]) =>
				name.startsWith('--f-carousel-') && String(value).trim() === '0'
		);

		expect(unitlessZero).toEqual([]);
	});
});
