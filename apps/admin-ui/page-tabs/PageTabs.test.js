/*
 * Seam: the tab row under the page header, with the four Modula pages by
 * default and a page's own tabs (the Content page's sections, ticket 06).
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import { PageTabs } from './PageTabs';

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

describe('PageTabs', () => {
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

	function render(props) {
		act(() => root.render(createElement(PageTabs, props)));
	}

	function tab(name) {
		return Array.from(
			mount.querySelectorAll('.modula-admin-page-tabs__tab')
		).find((element) => element.textContent.startsWith(name));
	}

	it('links the four Modula pages by default and marks the current one', () => {
		render({ current: 'extensions' });

		expect(mount.querySelector('nav').getAttribute('aria-label')).toBe(
			'Modula pages'
		);
		expect(
			Array.from(mount.querySelectorAll('a')).map((a) => a.textContent)
		).toEqual(['Getting Started', 'About us', 'Partners', 'Extensions']);
		expect(tab('Extensions').getAttribute('aria-current')).toBe('page');
		expect(tab('Partners').hasAttribute('aria-current')).toBe(false);
	});

	it('renders own tabs: buttons that call onSelect, links for href, counts and badges', () => {
		const onSelect = jest.fn();
		render({
			current: 'galleries',
			label: 'Content sections',
			onSelect,
			tabs: [
				{ slug: 'all', label: 'All', count: 33 },
				{ slug: 'galleries', label: 'Galleries', count: 30 },
				{
					slug: 'albums',
					label: 'Albums',
					badge: createElement('span', { className: 'pill' }, 'PRO'),
				},
				{
					slug: 'presets',
					label: 'Presets',
					href: 'edit.php?post_type=modula-defaults',
					count: 0,
				},
			],
		});

		expect(mount.querySelector('nav').getAttribute('aria-label')).toBe(
			'Content sections'
		);
		expect(tab('All').tagName).toBe('BUTTON');
		expect(tab('All').textContent).toBe('All(33)');
		expect(tab('Galleries').getAttribute('aria-current')).toBe('page');
		expect(tab('Albums').querySelector('.pill').textContent).toBe('PRO');
		expect(
			tab('Albums').querySelector('.modula-admin-page-tabs__count')
		).toBeNull();
		expect(tab('Presets').tagName).toBe('A');
		expect(tab('Presets').getAttribute('href')).toBe(
			'edit.php?post_type=modula-defaults'
		);
		expect(tab('Presets').textContent).toBe('Presets(0)');

		act(() => tab('Albums').click());
		expect(onSelect).toHaveBeenCalledWith('albums');
	});
});
