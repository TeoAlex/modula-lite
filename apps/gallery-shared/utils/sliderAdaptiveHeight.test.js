/*
 * Slider Height follows slide: the viewport follows the layout height.
 *
 * @jest-environment jsdom
 */

import {
	slideLayoutHeight,
	syncSliderAdaptiveHeight,
} from './sliderAdaptiveHeight';

/**
 * A slide whose measured box (its last child) has the given computed style.
 * jsdom has no layout, so the computed values are what a browser would give.
 *
 * @param {Object} boxStyle Inline style of the measured box.
 * @return {HTMLElement} The slide.
 */
function slideWithBox(boxStyle) {
	const slide = document.createElement('div');
	slide.appendChild(document.createElement('span'));
	const box = document.createElement('div');
	Object.assign(box.style, boxStyle);
	slide.appendChild(box);
	return slide;
}

function carousel(slideEls) {
	const viewport = document.createElement('div');
	viewport.style.height = '100px';
	return {
		viewport,
		api: {
			getViewport: () => viewport,
			getPage: () => ({ slides: slideEls.map((el) => ({ el })) }),
		},
	};
}

describe('slider adaptive height', () => {
	it('measures the layout height, not the transformed box', () => {
		// Rise scales the slide to .96; its bounding box would read 432.
		const slide = slideWithBox({ height: '450px' });
		slide.style.transform = 'translateY(40px) scale(.96)';
		slide.getBoundingClientRect = () => ({ height: 432 });

		expect(slideLayoutHeight(slide)).toBe(450);
	});

	it('keeps fractional heights', () => {
		expect(slideLayoutHeight(slideWithBox({ height: '408.375px' }))).toBe(
			408.375
		);
	});

	it('adds padding and border to a content-box height', () => {
		const slide = slideWithBox({
			height: '400px',
			paddingTop: '10px',
			paddingBottom: '6px',
			borderTop: '2px solid',
			borderBottom: '2px solid',
		});
		expect(slideLayoutHeight(slide)).toBe(420);

		slide.lastElementChild.style.boxSizing = 'border-box';
		expect(slideLayoutHeight(slide)).toBe(400);
	});

	it('falls back to the offset height without a computed height', () => {
		const slide = slideWithBox({});
		Object.defineProperty(slide.lastElementChild, 'offsetHeight', {
			value: 300,
		});
		expect(slideLayoutHeight(slide)).toBe(300);
	});

	it('measures the slide itself when it has no child', () => {
		const slide = document.createElement('div');
		slide.style.height = '250px';
		expect(slideLayoutHeight(slide)).toBe(250);
	});

	it('sizes the viewport to the tallest selected slide', () => {
		const { api, viewport } = carousel([
			slideWithBox({ height: '450px' }),
			slideWithBox({ height: '968px' }),
		]);
		syncSliderAdaptiveHeight(api);
		expect(viewport.style.height).toBe('968px');
	});

	it('leaves the height alone when no selected slide has a box', () => {
		const { api, viewport } = carousel([slideWithBox({})]);
		syncSliderAdaptiveHeight(api);
		expect(viewport.style.height).toBe('100px');
	});

	it('does nothing before the carousel has a viewport or page', () => {
		expect(() =>
			syncSliderAdaptiveHeight({
				getViewport: () => null,
				getPage: () => undefined,
			})
		).not.toThrow();
	});
});
