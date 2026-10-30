/*
 * Seam: the admin-ui section upsell as a Pro-only Content section shows it
 * without Pro (Content page ticket 04). The page passes the copy, images,
 * plan and upgrade URL.
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import { UpsellPanel } from './UpsellPanel';

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

const ALBUMS = {
	title: 'Group your galleries into albums',
	text: 'Put related galleries together and show them as one collection on your site.',
	benefits: [
		'Organize photos into albums',
		'Display Instagram feeds',
		'Password-protect galleries',
		'Unlimited image optimization & CDN',
	],
	images: [
		{ src: 'portraits.jpg', caption: 'Portraits' },
		{ src: 'nature.jpg', caption: 'Nature Escapes' },
		{ src: 'urban.jpg', caption: 'Urban & Architecture' },
	],
	plan: 'Trio',
	upgradeUrl: 'https://wp-modula.com/pricing/?utm_source=modula-lite',
};

describe('UpsellPanel', () => {
	let mount;
	let root;

	beforeEach(() => {
		mount = document.createElement('div');
		document.body.appendChild(mount);
		root = createRoot(mount);
	});

	afterEach(() => {
		act(() => root.unmount());
		mount.remove();
	});

	function render(props = {}) {
		act(() => {
			root.render(createElement(UpsellPanel, { ...ALBUMS, ...props }));
		});
	}

	const links = () => [...mount.querySelectorAll('a')];
	const text = (selector) => mount.querySelector(selector)?.textContent;

	it('is a section named by its title, after the PRO pill', () => {
		render();
		const section = mount.querySelector('section');
		const heading = mount.querySelector('h2');

		expect(heading.textContent).toBe('Group your galleries into albums');
		expect(section.getAttribute('aria-labelledby')).toBe(heading.id);
		expect(text('.modula-admin-plan-badge')).toBe('PRO');
		expect(text('.modula-admin-upsell-panel__text')).toBe(ALBUMS.text);
	});

	it('lists the benefits in order', () => {
		render();
		expect(
			[...mount.querySelectorAll('li')].map((item) => item.textContent)
		).toEqual(ALBUMS.benefits);
	});

	it('names the plan that includes it, without a price', () => {
		render({ plan: 'Business' });
		expect(text('.modula-admin-upsell-panel__plan')).toBe(
			'Included in Business'
		);
		expect(mount.textContent).not.toMatch(/\$|€|\/ year/);
	});

	it('opens the upgrade URL in a new tab from "Get <plan>"', () => {
		render();
		const [cta] = links();

		expect(cta.textContent).toBe('Get Trio(opens in a new tab)');
		expect(cta.getAttribute('href')).toBe(ALBUMS.upgradeUrl);
		expect(cta.getAttribute('target')).toBe('_blank');
		expect(cta.getAttribute('rel')).toBe('noopener noreferrer');
	});

	it('shows the license key link and the note only when given', () => {
		render();
		expect(links()).toHaveLength(1);
		expect(mount.querySelector('.modula-admin-upsell-panel__note')).toBe(
			null
		);

		render({
			licenseUrl: 'admin.php?page=modula-extensions',
			note: '14-day money-back guarantee',
		});
		const license = links()[1];
		expect(license.textContent).toBe('I already have a license key');
		expect(license.getAttribute('href')).toBe(
			'admin.php?page=modula-extensions'
		);
		expect(license.hasAttribute('target')).toBe(false);
		expect(text('.modula-admin-upsell-panel__note')).toBe(
			'14-day money-back guarantee'
		);
	});

	it('draws the example images as decoration, with their captions', () => {
		render();
		const images = mount.querySelector(
			'.modula-admin-upsell-panel__images'
		);

		expect(images.getAttribute('aria-hidden')).toBe('true');
		expect(
			[...images.querySelectorAll('img')].map((img) => [
				img.getAttribute('src'),
				img.getAttribute('alt'),
			])
		).toEqual([
			['portraits.jpg', ''],
			['nature.jpg', ''],
			['urban.jpg', ''],
		]);
		expect(
			[...images.querySelectorAll('figcaption')].map(
				(caption) => caption.textContent
			)
		).toEqual(['Portraits', 'Nature Escapes', 'Urban & Architecture']);
	});

	it('leaves an image bare without a caption and marks picked ones', () => {
		render({
			images: [
				{ src: 'a.jpg', picked: true },
				{ src: 'b.jpg' },
				{ src: 'a.jpg', picked: true },
			],
		});
		const figures = [
			...mount.querySelectorAll('.modula-admin-upsell-panel__image'),
		];

		expect(figures).toHaveLength(3);
		expect(mount.querySelectorAll('figcaption')).toHaveLength(0);
		expect(
			figures.map(
				(figure) =>
					null !==
					figure.querySelector('.modula-admin-upsell-panel__picked')
			)
		).toEqual([true, false, true]);
	});
});
