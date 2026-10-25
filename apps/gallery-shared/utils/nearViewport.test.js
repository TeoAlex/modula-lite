/**
 * Seam: when a lazy visitor root mounts (the gallery loader, Pro's album
 * visitor). The root mounts at once when it is within 200px of the viewport,
 * else on the first intersection that finds it laid out there.
 *
 * @jest-environment jsdom
 */

import { observeNearViewport } from './nearViewport';

/**
 * @param {Partial<DOMRect>} rect Layout box of the element.
 * @return {HTMLElement} An element laid out at that box.
 */
function elementAt(rect) {
	const element = document.createElement('div');
	element.getBoundingClientRect = () => ({
		top: 0,
		bottom: 0,
		left: 0,
		right: 0,
		width: 0,
		height: 0,
		...rect,
	});
	return element;
}

describe('observeNearViewport', () => {
	/** @type {{ callback: Function, options: Object, observed: Element[], disconnect: jest.Mock }[]} */
	let observers;
	const originalObserver = window.IntersectionObserver;

	beforeEach(() => {
		observers = [];
		window.innerHeight = 800;
		window.IntersectionObserver = jest.fn(function (callback, options) {
			const observer = {
				callback,
				options,
				observed: [],
				observe: (element) => observer.observed.push(element),
				disconnect: jest.fn(),
			};
			observers.push(observer);
			return observer;
		});
	});

	afterEach(() => {
		window.IntersectionObserver = originalObserver;
	});

	it('runs at once for a root within 200px of the viewport', () => {
		const onNear = jest.fn();
		const below = elementAt({
			top: 950,
			bottom: 1200,
			right: 600,
			width: 600,
		});
		expect(observeNearViewport(below, onNear)).toBeNull();
		expect(onNear).toHaveBeenCalledTimes(1);
		expect(observers).toHaveLength(0);
	});

	it('waits for a far root to intersect, with a 200px margin, then runs once', () => {
		const onNear = jest.fn();
		const element = elementAt({
			top: 3000,
			bottom: 3400,
			right: 600,
			width: 600,
		});
		const observer = observeNearViewport(element, onNear);
		expect(onNear).not.toHaveBeenCalled();
		expect(observers[0].options).toEqual({
			rootMargin: '200px 0px',
			threshold: 0,
		});
		expect(observers[0].observed).toEqual([element]);

		observers[0].callback([{ isIntersecting: false, target: element }]);
		expect(onNear).not.toHaveBeenCalled();

		element.getBoundingClientRect = () => ({
			top: 700,
			bottom: 1100,
			right: 600,
			width: 600,
		});
		observers[0].callback([{ isIntersecting: true, target: element }]);
		expect(onNear).toHaveBeenCalledTimes(1);
		expect(observer.disconnect).toHaveBeenCalled();
	});

	it('does not run for a root that intersects without a layout box (hidden)', () => {
		const onNear = jest.fn();
		const hidden = elementAt({ top: 3000, bottom: 3000 });
		observeNearViewport(hidden, onNear);
		hidden.getBoundingClientRect = () => ({
			top: 100,
			bottom: 100,
			right: 0,
			width: 0,
		});
		observers[0].callback([{ isIntersecting: true, target: hidden }]);
		expect(onNear).not.toHaveBeenCalled();
	});

	it('runs at once without IntersectionObserver', () => {
		delete window.IntersectionObserver;
		const onNear = jest.fn();
		observeNearViewport(elementAt({ top: 3000, bottom: 3400 }), onNear);
		expect(onNear).toHaveBeenCalledTimes(1);
	});
});
