/*
 * Seam: the Modula logo the editors show while they load (editor-qa
 * tickets 22 and 23). The React fallback renders BrandLoader; the pre-React
 * boot shell draws the same mark and wordmark in PHP and CSS, read here as
 * source so the two stay in step.
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { existsSync, readFileSync } from 'fs';
import { dirname, relative, resolve } from 'path';
import { createElement, createRoot } from '@wordpress/element';
import {
	alignBrandLoaderToPageClock,
	BrandLoader,
	BRAND_MARK_BLADE_ANGLES,
	BRAND_MARK_BLADE_POINTS,
} from './BrandLoader';

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

const LITE = resolve(__dirname, '../../..');

/**
 * @param {string} path Relative to the plugin root.
 * @return {string} Source.
 */
function source(path) {
	return readFileSync(resolve(LITE, path), 'utf8');
}

/**
 * The animation timing a stylesheet gives the mark.
 *
 * @param {string} css    Stylesheet source.
 * @param {string} prefix Class/keyframe prefix (`modula-admin-brand-loader` or `modula-se-boot`).
 * @return {Object} Turn and breathe durations, keyframe ends and blade delays.
 */
function timing(css, prefix) {
	const match = (pattern) => css.match(pattern)?.[1];

	return {
		turn: match(new RegExp(`${prefix}-turn ([\\d.]+s) linear infinite`)),
		breathe: match(
			new RegExp(`${prefix}-breathe ([\\d.]+s) ease-in-out infinite`)
		),
		sweep: match(
			new RegExp(`${prefix}-sweep ([\\d.]+s) ease-in-out infinite`)
		),
		turnTo: match(
			new RegExp(
				`@keyframes ${prefix}-turn \\{\\s*to \\{\\s*transform: (rotate\\([^)]+\\))`
			)
		),
		breatheMid: match(
			new RegExp(
				`@keyframes ${prefix}-breathe \\{\\s*50% \\{\\s*transform: (translateY\\([^)]+\\))`
			)
		),
		sweepKeyframes: match(
			new RegExp(`@keyframes ${prefix}-sweep \\{([^@]*?\\})\\s*\\}`)
		)?.replace(/\s+/g, ' '),
	};
}

/**
 * How a stylesheet cuts and fills the wordmark.
 *
 * @param {string} path  Stylesheet, relative to the plugin root.
 * @param {string} block The wordmark rule's selector.
 * @return {Object} Mask image (relative to the plugin root) and placement, fill layers' size, faint share and ratio.
 */
function wordmark(path, block) {
	const css = source(path);
	const rule = css.match(
		new RegExp(`${block.replace(/[.]/g, '\\.')} \\{([^}]*)\\}`)
	)?.[1];
	const mask = rule?.match(/\n\tmask: url\(["']?([^"')]+)["']?\) ([^;]+);/);

	return {
		image:
			mask &&
			relative(
				LITE,
				resolve(
					LITE,
					dirname(path),
					mask[1].replace(/^~admin-ui\//, `${LITE}/apps/admin-ui/`)
				)
			),
		mask: mask?.[2],
		webkitMask: rule?.includes(`-webkit-mask: url(`),
		fill: rule?.match(/background-size: ([^;]+);/)?.[1],
		faint: rule?.match(
			/color-mix\(in srgb, [^)]+\) (\d+%), transparent\)/
		)?.[1],
		ratio: rule?.match(/aspect-ratio: ([^;]+);/)?.[1],
	};
}

describe('BrandLoader', () => {
	let mount;
	let root;

	beforeEach(() => {
		mount = document.createElement('div');
		root = createRoot(mount);
	});

	afterEach(() => {
		act(() => root.unmount());
	});

	function render(props) {
		act(() => {
			root.render(createElement(BrandLoader, props));
		});
		return mount.querySelector('.modula-admin-brand-loader');
	}

	it('draws six blades of the mark, hidden from assistive tech', () => {
		const loader = render({});
		const mark = loader.querySelector('svg');
		const blades = mark.querySelectorAll(
			'.modula-admin-brand-loader__blades > g'
		);

		expect(mark.getAttribute('aria-hidden')).toBe('true');
		expect(mark.getAttribute('viewBox')).toBe('-50 -50 100 100');
		expect(
			[...blades].map((blade) => blade.getAttribute('transform'))
		).toEqual(BRAND_MARK_BLADE_ANGLES.map((angle) => `rotate(${angle})`));
		blades.forEach((blade) => {
			expect(blade.querySelector('polygon').getAttribute('points')).toBe(
				BRAND_MARK_BLADE_POINTS
			);
		});
	});

	it('puts the wordmark after the mark, hidden from assistive tech', () => {
		const loader = render({});
		const word = loader.querySelector(
			'.modula-admin-brand-loader__wordmark'
		);

		expect(word.previousElementSibling).toBe(loader.querySelector('svg'));
		expect(word.getAttribute('aria-hidden')).toBe('true');
		expect(word.textContent).toBe('');
	});

	it('keeps the label for screen readers only, and nothing without one', () => {
		const label = render({ label: 'Loading editor…' }).querySelector(
			'.modula-admin-brand-loader__label'
		);

		expect(label.textContent).toBe('Loading editor…');
		expect(label.classList.contains('modula-admin-sr-only')).toBe(true);
		expect(
			render({}).querySelector('.modula-admin-brand-loader__label')
		).toBeNull();
	});

	it('runs its animations on the page clock from the first frame', () => {
		const animations = [{ startTime: 1234 }, { startTime: 5678 }];
		const getAnimations = jest.fn(() => animations);
		Element.prototype.getAnimations = getAnimations;
		try {
			render({});
		} finally {
			delete Element.prototype.getAnimations;
		}

		expect(getAnimations).toHaveBeenCalledWith({ subtree: true });
		expect(animations.map(({ startTime }) => startTime)).toEqual([0, 0]);
	});

	it('leaves environments without Web Animations alone', () => {
		expect(() => alignBrandLoaderToPageClock(mount)).not.toThrow();
		expect(() => alignBrandLoaderToPageClock(null)).not.toThrow();
	});

	it('takes its size in px, the wordmark half as tall', () => {
		const loader = render({ size: 64 });
		const mark = loader.querySelector('svg');

		expect(mark.getAttribute('width')).toBe('64');
		expect(mark.getAttribute('height')).toBe('64');
		expect(
			loader.querySelector('.modula-admin-brand-loader__wordmark').style
				.height
		).toBe('32px');
	});
});

describe('BrandLoader and the boot shell', () => {
	const php = source('includes/v2/admin/class-takeover-boot-shell.php');

	it('draws the same blade at the same angles', () => {
		expect(php).toContain(
			`const MARK_BLADE_POINTS = '${BRAND_MARK_BLADE_POINTS}';`
		);
		expect(php).toContain(
			`foreach ( array( ${BRAND_MARK_BLADE_ANGLES.join(', ')} ) as $angle )`
		);
		expect(php).toContain('viewBox="-50 -50 100 100"');
	});

	it('moves the same way', () => {
		const react = timing(
			source('apps/admin-ui/brand-loader/_brand-loader.scss') +
				source('apps/admin-ui/root/_root.scss'),
			'modula-admin-brand-loader'
		);
		const boot = timing(
			source('assets/css/admin/takeover-boot.css'),
			'modula-se-boot'
		);

		expect(react).toEqual({
			turn: '2.8s',
			breathe: '1.4s',
			sweep: '2s',
			turnTo: 'rotate(60deg)',
			breatheMid: 'translateY(-7px)',
			sweepKeyframes:
				' 0% { background-size: 0% 100%; } 80%, 100% { background-size: 100% 100%; }',
		});
		expect(boot).toEqual(react);
	});

	it('cuts the same wordmark from the same logo and fills it the same way', () => {
		const react = wordmark(
			'apps/admin-ui/brand-loader/_brand-loader.scss',
			'.modula-admin-brand-loader__wordmark'
		);
		const boot = wordmark(
			'assets/css/admin/takeover-boot.css',
			'.modula-takeover__boot-wordmark'
		);

		expect(existsSync(resolve(LITE, react.image))).toBe(true);
		expect(react).toEqual({
			image: 'assets/images/modula-logo-black.webp',
			mask: 'right 51.28% / 154.01% 195.12% no-repeat',
			webkitMask: true,
			fill: '100% 100%',
			faint: '20%',
			ratio: '187 / 41',
		});
		expect(boot).toEqual(react);
		expect(php).toContain(
			'<span class="modula-takeover__boot-wordmark" aria-hidden="true"></span>'
		);
	});

	it('shows the wordmark filled and still with reduced motion', () => {
		const reduced = source('assets/css/admin/takeover-boot.css').match(
			/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/
		)?.[1];

		expect(reduced).toMatch(
			/\.modula-takeover__boot-wordmark \{\s*animation: none;/
		);
		// The React side stops every animation under the admin-ui root.
		expect(source('apps/admin-ui/root/_root.scss')).toMatch(
			/prefers-reduced-motion: reduce[\s\S]*?animation: none !important;/
		);
	});

	it('runs the boot loader on the same page clock', () => {
		expect(php).toContain(
			'if(r&&r.getAnimations){r.getAnimations({subtree:true}).forEach(function(n){n.startTime=0;});}'
		);
	});

	it('keeps the label in the status region for screen readers only', () => {
		expect(php).toContain(
			"<span class=\"modula-takeover__boot-label\">' . esc_html__( 'Loading editor…'"
		);
		expect(source('assets/css/admin/takeover-boot.css')).toMatch(
			/\.modula-takeover__boot-label \{\s*position: absolute;\s*width: 1px;\s*height: 1px;\s*overflow: hidden;\s*clip: rect\(0 0 0 0\);/
		);
	});

	it('staggers the blades by 0.1s in both', () => {
		const bootDelays = [
			...source('assets/css/admin/takeover-boot.css').matchAll(
				/:nth-child\((\d)\) \.modula-takeover__boot-blade \{\s*animation-delay: ([\d.]+)s;/g
			),
		].map(([, child, delay]) => [Number(child), Number(delay)]);

		expect(bootDelays).toEqual([
			[2, 0.1],
			[3, 0.2],
			[4, 0.3],
			[5, 0.4],
			[6, 0.5],
		]);
		expect(source('apps/admin-ui/brand-loader/_brand-loader.scss')).toMatch(
			/@for \$blade from 2 through 6[\s\S]*animation-delay: \(\$blade - 1\) \* 0\.1s;/
		);
	});
});
