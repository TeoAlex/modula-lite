/*
 * Seam: the slider caption's description is caption HTML, as on grid tiles
 * and classic galleries (stored through post kses). The canvas renders an
 * unsaved description before kses sees it, so the caption sanitizes it too.
 * The title stays plain text.
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import SliderSlideCaption from './SliderSlideCaption';

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

const LINKED_CAPTION =
	'Photo by <a href="https://unsplash.com/@x" target="_blank">Name</a> on <a href="https://unsplash.com/">Unsplash</a>';

/**
 * @param {Object} props SliderSlideCaption props.
 * @return {{ host: HTMLElement, unmount: Function }} The rendered caption.
 */
function renderCaption(props) {
	const host = document.createElement('div');
	document.body.appendChild(host);
	const root = createRoot(host);
	act(() => {
		root.render(createElement(SliderSlideCaption, props));
	});
	return {
		host,
		unmount: () => {
			act(() => root.unmount());
			host.remove();
		},
	};
}

describe('SliderSlideCaption description HTML', () => {
	it('renders a linked description as links', () => {
		const { host, unmount } = renderCaption({
			title: 'Sea',
			description: LINKED_CAPTION,
		});
		const links = host.querySelectorAll('.description a');
		expect(links).toHaveLength(2);
		expect(links[0].getAttribute('href')).toBe('https://unsplash.com/@x');
		expect(links[0].getAttribute('target')).toBe('_blank');
		expect(host.querySelector('.description').textContent).toBe(
			'Photo by Name on Unsplash'
		);
		unmount();
	});

	it('drops script and event handlers from an unsaved description', () => {
		const { host, unmount } = renderCaption({
			description:
				'Hi<script>window.pwned = 1</script><img src="x" onerror="window.pwned = 1">',
		});
		const description = host.querySelector('.description');
		expect(description.querySelector('script')).toBeNull();
		expect(description.querySelector('img').hasAttribute('onerror')).toBe(
			false
		);
		unmount();
	});

	it('keeps the title as text', () => {
		const { host, unmount } = renderCaption({
			title: '<b>Sea</b>',
		});
		const title = host.querySelector('figcaption > div');
		expect(title.querySelector('b')).toBeNull();
		expect(title.textContent).toBe('<b>Sea</b>');
		unmount();
	});
});
