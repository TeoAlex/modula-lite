/**
 * @jest-environment jsdom
 */
/* eslint-env jest */
const fs = require('fs');
const path = require('path');

const script = fs.readFileSync(path.join(__dirname, 'modula-builder-preview.js'), 'utf8');

const BETA_STYLES = {
	href: 'https://example.test/modula-gallery.css?ver=1',
	inlineCss: '.modula .filters{margin-bottom:1rem}',
};

// A jQuery double over real DOM elements, with only what the script calls.
function createJQueryDouble() {
	const triggered = [];
	const wrap = (elements) => ({
		length: elements.length,
		find: (selector) =>
			wrap(elements.flatMap((element) => Array.from(element.querySelectorAll(selector)))),
		not: (selector) => wrap(elements.filter((element) => !element.matches(selector))),
		filter: (selector) => wrap(elements.filter((element) => element.matches(selector))),
		is: (selector) => elements.some((element) => element.matches(selector)),
		each(callback) {
			elements.forEach((element, index) => callback.call(element, index, element));
			return this;
		},
		data: () => undefined,
		trigger: (type, args) => triggered.push({ subject: elements[0], type, args }),
	});
	const $ = (subject) => wrap(Array.isArray(subject) ? subject : [subject]);
	$.fn = {};

	return { $, triggered };
}

// A builder container holding one gallery root.
function containerWith(rootClasses) {
	const container = document.createElement('div');
	container.innerHTML = `<div class="${rootClasses}"></div>`;
	return container;
}

const CLASSIC_ROOT = 'modula modula-gallery';
const BETA_ROOT = 'modula modula-gallery modula-gallery-modern';

function loadScript($) {
	new Function('jQuery', 'window', script)($, window);
}

function betaStylesheetLinks() {
	return document.head.querySelectorAll(`link[rel="stylesheet"][href="${BETA_STYLES.href}"]`);
}

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
	document.head.innerHTML = '';
	window.modulaBuilderPreviewBetaStyles = BETA_STYLES;
	window.ModulaGalleryInit = jest.fn();
});

test('init() announces the started container on the document, for add-ons that start their own galleries', () => {
	const { $, triggered } = createJQueryDouble();
	loadScript($);
	const container = document.createElement('div');

	window.ModulaBuilderPreview.init(container);

	expect(triggered).toHaveLength(1);
	expect(triggered[0].subject).toBe(document);
	expect(triggered[0].type).toBe('modula_builder_preview_init');
	expect(triggered[0].args).toHaveLength(1);
	expect(triggered[0].args[0]).toBe(container);
});

// Dispatch a click on `target` and report whether the page stopped it.
function clickIsBlocked(target) {
	const click = new MouseEvent('click', { bubbles: true, cancelable: true });
	target.dispatchEvent(click);
	return click.defaultPrevented;
}

test('a click on a gallery in the builder neither opens the lightbox nor follows the link', () => {
	const { $ } = createJQueryDouble();
	loadScript($);
	const container = document.body.appendChild(containerWith(CLASSIC_ROOT));
	const tile = container.querySelector('.modula').appendChild(document.createElement('a'));

	window.ModulaBuilderPreview.init(container);

	expect(clickIsBlocked(tile)).toBe(true);
	container.remove();
});

test("a click on the builder's own controls in the container still reaches the builder", () => {
	const { $ } = createJQueryDouble();
	loadScript($);
	const container = document.body.appendChild(containerWith(CLASSIC_ROOT));
	// Divi 4 puts the module's toolbar, settings button included, inside the module.
	const settings = container.appendChild(document.createElement('button'));

	window.ModulaBuilderPreview.init(container);

	expect(clickIsBlocked(settings)).toBe(false);
	container.remove();
});

test('a classic gallery alone gets no Beta styles, which would restyle its filter bar', () => {
	const { $ } = createJQueryDouble();
	loadScript($);

	window.ModulaBuilderPreview.init(containerWith(CLASSIC_ROOT));

	expect(betaStylesheetLinks()).toHaveLength(0);
	expect(document.head.querySelector('style')).toBeNull();
});

test('a Beta gallery mounts once its styles have loaded', async () => {
	const { $ } = createJQueryDouble();
	loadScript($);

	window.ModulaBuilderPreview.init(containerWith(BETA_ROOT));
	await flushPromises();

	const links = betaStylesheetLinks();
	expect(links).toHaveLength(1);
	expect(document.head.querySelector('style').textContent).toBe(BETA_STYLES.inlineCss);
	expect(window.ModulaGalleryInit).not.toHaveBeenCalled();

	links[0].dispatchEvent(new Event('load'));
	await flushPromises();

	expect(window.ModulaGalleryInit).toHaveBeenCalledTimes(1);
});

test('a Beta gallery still mounts when its stylesheet fails to load', async () => {
	const { $ } = createJQueryDouble();
	loadScript($);

	window.ModulaBuilderPreview.init(containerWith(BETA_ROOT));
	betaStylesheetLinks()[0].dispatchEvent(new Event('error'));
	await flushPromises();

	expect(window.ModulaGalleryInit).toHaveBeenCalledTimes(1);
});

test('the Beta styles are added once for every Beta gallery the builder shows', async () => {
	const { $ } = createJQueryDouble();
	loadScript($);

	window.ModulaBuilderPreview.init(containerWith(BETA_ROOT));
	betaStylesheetLinks()[0].dispatchEvent(new Event('load'));
	window.ModulaBuilderPreview.init(containerWith(BETA_ROOT));
	await flushPromises();

	expect(betaStylesheetLinks()).toHaveLength(1);
	expect(document.head.querySelectorAll('style')).toHaveLength(1);
	expect(window.ModulaGalleryInit).toHaveBeenCalledTimes(2);
});

describe('observe(): a builder that injects gallery HTML without calling init(), such as Divi 4', () => {
	const MODULE = '.et_pb_module.modula_gallery';
	let observer;

	// A Divi 4 module element whose computed field holds `html`.
	function diviModule(html = '') {
		const module = document.createElement('div');
		module.className = 'et_pb_module modula_gallery';
		module.innerHTML = `<div>${html}</div>`;
		return module;
	}

	const started = (triggered) =>
		triggered
			.filter(({ type }) => 'modula_builder_preview_init' === type)
			.map(({ args }) => args[0]);

	beforeEach(() => {
		document.body.innerHTML = '';
	});

	afterEach(() => {
		observer?.disconnect();
	});

	test('a builder that names its containers before the script loads gets them observed', async () => {
		const { $, triggered } = createJQueryDouble();
		const module = document.body.appendChild(diviModule());
		// Divi 4 copies the page's scripts into its app frame, where an inline script runs before
		// the external script it follows has loaded: the setting comes first.
		window.modulaBuilderPreviewContainers = MODULE;
		loadScript($);

		module.firstElementChild.innerHTML = `<div class="${CLASSIC_ROOT}"></div>`;
		await flushPromises();
		delete window.modulaBuilderPreviewContainers;
		// The observer started on load watches this body; later tests get a new one.
		document.documentElement.replaceChild(document.createElement('body'), document.body);

		expect(started(triggered)).toEqual([module]);
	});

	test('a gallery already in a module when observing starts is started: the first render', () => {
		const { $, triggered } = createJQueryDouble();
		loadScript($);
		const module = document.body.appendChild(diviModule(`<div class="${CLASSIC_ROOT}"></div>`));

		observer = window.ModulaBuilderPreview.observe(MODULE);

		expect(started(triggered)).toEqual([module]);
	});

	test('gallery HTML the builder injects into a module later is started', async () => {
		const { $, triggered } = createJQueryDouble();
		loadScript($);
		const module = document.body.appendChild(diviModule());
		observer = window.ModulaBuilderPreview.observe(MODULE);

		module.firstElementChild.innerHTML = `<div class="${BETA_ROOT}"></div>`;
		await flushPromises();

		expect(started(triggered)).toEqual([module]);
	});

	test('a module the builder adds inside a new column, gallery included, is started', async () => {
		const { $, triggered } = createJQueryDouble();
		loadScript($);
		observer = window.ModulaBuilderPreview.observe(MODULE);
		const column = document.createElement('div');
		const module = column.appendChild(diviModule(`<div class="${CLASSIC_ROOT}"></div>`));
		column.appendChild(diviModule());

		document.body.appendChild(column);
		await flushPromises();

		expect(started(triggered)).toEqual([module]);
	});

	test('markup a gallery adds while laying itself out does not start it again', async () => {
		const { $, triggered } = createJQueryDouble();
		loadScript($);
		const module = document.body.appendChild(diviModule(`<div class="${CLASSIC_ROOT}"></div>`));
		observer = window.ModulaBuilderPreview.observe(MODULE);

		module.querySelector('.modula').innerHTML = '<div class="modula-items"><div class="modula-item"></div></div>';
		await flushPromises();

		expect(started(triggered)).toEqual([module]);
	});

	test('controls the builder adds to a module on hover do not start its gallery again', async () => {
		const { $, triggered } = createJQueryDouble();
		loadScript($);
		const module = document.body.appendChild(diviModule(`<div class="${CLASSIC_ROOT}"></div>`));
		observer = window.ModulaBuilderPreview.observe(MODULE);

		module.appendChild(document.createElement('div')).className = 'et-fb-mousetrap';
		await flushPromises();

		expect(started(triggered)).toEqual([module]);
	});

	test('gallery HTML outside the builder containers is left alone', async () => {
		const { $, triggered } = createJQueryDouble();
		loadScript($);
		observer = window.ModulaBuilderPreview.observe(MODULE);

		document.body.innerHTML = `<div class="${CLASSIC_ROOT}"></div>`;
		await flushPromises();

		expect(started(triggered)).toEqual([]);
	});

	test('a Beta gallery the builder replaces is destroyed', async () => {
		const { $ } = createJQueryDouble();
		loadScript($);
		window.ModulaGalleryDestroy = jest.fn();
		const module = document.body.appendChild(diviModule(`<div class="${BETA_ROOT}"></div>`));
		const root = module.querySelector('.modula');
		observer = window.ModulaBuilderPreview.observe(MODULE);

		module.firstElementChild.textContent = 'Please select a Modula gallery.';
		await flushPromises();

		expect(window.ModulaGalleryDestroy).toHaveBeenCalledTimes(1);
		expect(window.ModulaGalleryDestroy).toHaveBeenCalledWith(root);
	});
});
