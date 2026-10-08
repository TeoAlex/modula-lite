/**
 * Seam: embedded content block tiles inside slider carousel.
 *
 * @jest-environment node
 */

import { resolveEmbeddedCarouselSlideLayout } from './embeddedCarouselSlideLayout';
import { sliderSettingsToCarousel } from './sliderSettingsToCarousel';

describe('embedded carousel slide layout (content block parity)', () => {
	it('fixed-height slider gives embedded slides a flow aspect box', () => {
		const layout = resolveEmbeddedCarouselSlideLayout(
			{
				type: 'slider',
				sliderCarousel: {
					adaptiveHeight: false,
					slideAspectRatio: '16 / 9',
				},
			},
			true
		);
		expect(layout).toEqual({
			rootFlexSizing: {
				height: 'auto',
				minWidth: 0,
				minHeight: 0,
				aspectRatio: '16 / 9',
			},
			contentUsesFlowLayout: true,
		});
	});

	it('does not set inline slide width (peek uses --f-carousel-slide-width)', () => {
		const layout = resolveEmbeddedCarouselSlideLayout(
			{
				type: 'slider',
				sliderCarousel: {
					adaptiveHeight: false,
					slideAspectRatio: '16 / 9',
				},
			},
			true
		);
		expect(layout?.rootFlexSizing).not.toHaveProperty('width');
	});

	it('adaptive-height slider leaves embedded layout to existing path', () => {
		expect(
			resolveEmbeddedCarouselSlideLayout(
				{
					type: 'slider',
					sliderCarousel: { adaptiveHeight: true },
				},
				true
			)
		).toBeNull();
	});

	it('non-carousel contexts do not apply slider embedded sizing', () => {
		expect(
			resolveEmbeddedCarouselSlideLayout(
				{ type: 'justified-grid' },
				false
			)
		).toBeNull();
	});
});

describe('slider carousel settings (layout-agnostic catalog)', () => {
	it('peek side slides narrows single-slide width for center mode', () => {
		const { carouselOptions } = sliderSettingsToCarousel({
			general: { type: 'slider' },
			slider: {
				slidesToShow: 1,
				slidesToScroll: 1,
				centerMode: true,
				centerPadding: '40px',
			},
			layout: { gutter: 10 },
		});
		expect(carouselOptions.center).toBe(true);
		expect(carouselOptions.style['--f-carousel-slide-width']).toContain(
			'calc(100% - 80px'
		);
	});

	it('visible at once packs N equal slide widths', () => {
		const { carouselOptions } = sliderSettingsToCarousel({
			general: { type: 'slider' },
			slider: {
				slidesToShow: 3,
				slidesToScroll: 1,
				centerMode: false,
			},
			layout: { gutter: 10 },
		});
		expect(carouselOptions.center).toBe(false);
		expect(carouselOptions.slidesPerPage).toBe('auto');
		expect(carouselOptions.style['--f-carousel-slide-width']).toBe(
			'calc((100% - var(--f-carousel-gap, 0px) * (3 - 1)) / 3)'
		);
	});

	it('advance by exposes a navigation step when scroll differs from visible count', () => {
		const { navigationSteps, navigationStepBySlide } =
			sliderSettingsToCarousel({
				general: { type: 'slider' },
				slider: {
					slidesToShow: 3,
					slidesToScroll: 2,
					centerMode: false,
				},
				layout: { gutter: 10 },
			});
		expect(navigationStepBySlide).toBe(2);
		expect(navigationSteps.desktop).toBe(2);
	});

	it('keeps multi-slide packing when autoplay is enabled', () => {
		const { carouselOptions, useAutoplayPlugin } = sliderSettingsToCarousel(
			{
				general: { type: 'slider' },
				slider: {
					slidesToShow: 3,
					slidesToScroll: 1,
					autoplay: true,
					autoplaySpeed: 2500,
					pauseOnHover: true,
				},
				layout: { gutter: 10 },
			}
		);
		expect(useAutoplayPlugin).toBe(true);
		expect(carouselOptions.slidesPerPage).toBe('auto');
		expect(carouselOptions.Autoplay).toEqual({
			autoStart: true,
			timeout: 2500,
			pauseOnHover: true,
		});
		expect(carouselOptions.style['--f-carousel-slide-width']).toBe(
			'calc((100% - var(--f-carousel-gap, 0px) * (3 - 1)) / 3)'
		);
	});
});
