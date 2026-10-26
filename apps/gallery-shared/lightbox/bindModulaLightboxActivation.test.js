/**
 * Seam: a host's pointer, touch and keyboard activation of its lightbox
 * links, with the "Mobile requires double-tap" gate (`config.doubleClick`).
 * The gallery's tiles and the Pro album's member tiles bind it.
 *
 * @jest-environment jsdom
 */
import { bindModulaLightboxActivation } from './bindModulaLightboxActivation';

/**
 * @param {Object} [config] Flat lightbox config.
 * @return {{ host: HTMLElement, link: HTMLElement, other: HTMLElement, activate: jest.Mock, unbind: () => void }} A bound host with a lightbox link and another link.
 */
function bound(config = { lightbox: 'fancybox' }) {
	const host = document.createElement('div');
	host.innerHTML =
		'<a class="tile" href="#"><img alt=""></a><a class="other" href="/elsewhere/">Other</a>';
	document.body.appendChild(host);
	const link = host.querySelector('.tile');
	const activate = jest.fn();
	const unbind = bindModulaLightboxActivation(host, {
		config: () => config,
		resolveLink: (event) =>
			event.target instanceof window.Element
				? event.target.closest('.tile')
				: null,
		activate,
	});
	return {
		host,
		link,
		other: host.querySelector('.other'),
		activate,
		unbind,
	};
}

/**
 * @param {HTMLElement} target
 * @param {number}      detail Click count, 0 for a click from the keyboard.
 * @return {MouseEvent} The dispatched click.
 */
function click(target, detail = 1) {
	const event = new window.MouseEvent('click', {
		bubbles: true,
		cancelable: true,
		detail,
	});
	target.dispatchEvent(event);
	return event;
}

/**
 * @param {HTMLElement} target
 * @return {Event} The dispatched touchend.
 */
function touchEnd(target) {
	const event = new Event('touchend', { bubbles: true, cancelable: true });
	event.touches = [];
	target.dispatchEvent(event);
	return event;
}

describe('bindModulaLightboxActivation', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('opens a lightbox link on the first click and keeps the page', () => {
		const { link, activate } = bound();
		const event = click(link.querySelector('img'));

		expect(event.defaultPrevented).toBe(true);
		expect(activate).toHaveBeenCalledTimes(1);
		expect(activate).toHaveBeenCalledWith(link, {
			openedViaKeyboard: false,
		});
	});

	it('leaves any other link to the browser', () => {
		const { other, activate } = bound();
		const event = click(other);

		expect(event.defaultPrevented).toBe(false);
		expect(activate).not.toHaveBeenCalled();
	});

	it('opens with a mouse double-click only, while double-tap is required', () => {
		const { link, activate } = bound({
			lightbox: 'fancybox',
			doubleClick: 1,
		});

		expect(click(link, 1).defaultPrevented).toBe(true);
		expect(activate).not.toHaveBeenCalled();
		click(link, 2);
		expect(activate).toHaveBeenCalledTimes(1);
	});

	it('opens on the second tap, while double-tap is required', () => {
		const { link, activate } = bound({
			lightbox: 'fancybox',
			doubleClick: 1,
		});

		expect(touchEnd(link).defaultPrevented).toBe(true);
		expect(activate).not.toHaveBeenCalled();
		touchEnd(link);
		expect(activate).toHaveBeenCalledTimes(1);
		expect(activate).toHaveBeenCalledWith(link, {
			openedViaKeyboard: false,
		});
	});

	it('leaves taps to the click, while one tap opens', () => {
		const { link, activate } = bound();

		expect(touchEnd(link).defaultPrevented).toBe(false);
		expect(activate).not.toHaveBeenCalled();
	});

	it('opens on the first Enter, even while double-tap is required', () => {
		const { link, activate } = bound({
			lightbox: 'fancybox',
			doubleClick: 1,
		});
		const event = new window.KeyboardEvent('keydown', {
			key: 'Enter',
			bubbles: true,
			cancelable: true,
		});
		link.dispatchEvent(event);

		expect(event.defaultPrevented).toBe(true);
		expect(activate).toHaveBeenCalledWith(link, {
			openedViaKeyboard: true,
		});
	});

	it('keeps the mouse from focusing a lightbox link', () => {
		const { link } = bound();
		const event = new window.MouseEvent('mousedown', {
			bubbles: true,
			cancelable: true,
			button: 0,
		});
		link.dispatchEvent(event);

		expect(event.defaultPrevented).toBe(true);
	});

	it('stops listening once unbound', () => {
		const { link, activate, unbind } = bound();
		unbind();

		expect(click(link).defaultPrevented).toBe(false);
		expect(activate).not.toHaveBeenCalled();
	});
});
