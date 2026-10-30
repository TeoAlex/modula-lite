/*
 * Seam: the Modula mark the editors show while they load (editor-qa
 * ticket 22). The React fallback renders BrandLoader; the pre-React boot
 * shell draws the same mark in PHP and CSS, read here as source so the two
 * stay in step.
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { createElement, createRoot } from '@wordpress/element';
import {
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

	it('puts the label under the mark, and nothing without one', () => {
		expect(
			render({ label: 'Loading editor…' }).querySelector(
				'.modula-admin-brand-loader__label'
			).textContent
		).toBe('Loading editor…');
		expect(
			render({}).querySelector('.modula-admin-brand-loader__label')
		).toBeNull();
	});

	it('takes its size in px', () => {
		const mark = render({ size: 64 }).querySelector('svg');

		expect(mark.getAttribute('width')).toBe('64');
		expect(mark.getAttribute('height')).toBe('64');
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
			turnTo: 'rotate(60deg)',
			breatheMid: 'translateY(-7px)',
		});
		expect(boot).toEqual(react);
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
