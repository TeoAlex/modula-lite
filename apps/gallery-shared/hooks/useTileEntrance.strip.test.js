/*
 * Seam: a strip's entrance (`data-modula-entrance-strip`, the Showcase
 * viewport). The slides shown when the strip enters view play the entrance
 * together, once; slides and clones that slide in later just show, rather
 * than each playing its own entrance as it arrives.
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot, useRef } from '@wordpress/element';
import { playEntrance } from '../motion/playEntrance';
import { useTileEntrance } from './useTileEntrance';

jest.mock('../motion/playEntrance', () => ({
	cancelEntrance: jest.fn(),
	playEntrance: jest.fn(),
}));

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

/** The test's IntersectionObserver: entries are pushed by `enterView`. */
let observer;
class FakeIntersectionObserver {
	constructor(callback) {
		this.callback = callback;
		this.observed = new Set();
		observer = this;
	}
	observe(tile) {
		this.observed.add(tile);
	}
	unobserve(tile) {
		this.observed.delete(tile);
	}
	disconnect() {
		this.observed.clear();
	}
}

/**
 * @param {HTMLElement[]} tiles Tiles entering view together.
 */
function enterView(tiles) {
	act(() => {
		observer.callback(
			tiles.map((target) => ({ target, isIntersecting: true }))
		);
	});
}

/**
 * @param {Object}  props
 * @param {boolean} props.strip Wrap the tiles in an entrance strip.
 * @return {import('react').ReactNode} A host with three tiles.
 */
function Host({ strip }) {
	const hostRef = useRef(null);
	useTileEntrance(hostRef, {
		presetId: 'rise',
		speedScale: 1,
		allowed: true,
		preview: false,
		resolveChoice: (choice) => choice,
		tileSelector: '.modula-item',
	});
	const tiles = [1, 2, 3].map((n) =>
		createElement('div', { key: n, className: 'modula-item' })
	);
	return createElement(
		'div',
		{ ref: hostRef },
		strip
			? createElement('div', { 'data-modula-entrance-strip': '' }, tiles)
			: tiles
	);
}

describe('useTileEntrance strips', () => {
	let mount;
	let root;

	/**
	 * @param {boolean} strip Wrap the tiles in an entrance strip.
	 * @return {HTMLElement[]} The tiles.
	 */
	function renderHost(strip) {
		act(() => {
			root.render(createElement(Host, { strip }));
		});
		return [...mount.querySelectorAll('.modula-item')];
	}

	beforeEach(() => {
		window.IntersectionObserver = FakeIntersectionObserver;
		playEntrance.mockClear();
		mount = document.createElement('div');
		document.body.appendChild(mount);
		root = createRoot(mount);
	});

	afterEach(() => {
		act(() => root.unmount());
		mount.remove();
		delete window.IntersectionObserver;
	});

	it('plays the strip once: later slides show without an entrance', () => {
		const [first, second, third] = renderHost(true);

		enterView([first, second]);

		expect(playEntrance).toHaveBeenCalledTimes(1);
		expect(playEntrance.mock.calls[0][0]).toEqual([first, second]);
		expect(third.getAttribute('data-modula-entrance')).toBe('played');

		enterView([third]);

		expect(playEntrance).toHaveBeenCalledTimes(2);
		expect(playEntrance.mock.calls[1][0]).toEqual([]);
	});

	it('shows a slide the played strip mounts later at once', () => {
		const [first] = renderHost(true);
		enterView([first]);

		const strip = mount.querySelector('[data-modula-entrance-strip]');
		const clone = document.createElement('div');
		clone.className = 'modula-item';
		act(() => {
			strip.appendChild(clone);
		});
		// MutationObserver callbacks run as a microtask.
		return Promise.resolve().then(() => {
			expect(clone.getAttribute('data-modula-entrance')).toBe('played');
			expect(observer.observed.has(clone)).toBe(false);
		});
	});

	it('plays each tile outside a strip as it enters view', () => {
		const [first, , third] = renderHost(false);

		enterView([first]);

		expect(third.getAttribute('data-modula-entrance')).toBe('pending');
		expect(observer.observed.has(third)).toBe(true);
	});
});
