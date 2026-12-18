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

// A jQuery double with only what the script calls on a container holding `betaCount` Beta galleries.
function createJQueryDouble(betaCount = 0) {
	const triggered = [];
	const classicSet = { length: 0, each: () => classicSet };
	const gallerySet = {
		not: () => classicSet,
		filter: () => ({ length: betaCount }),
	};
	const $ = (subject) => ({
		find: () => gallerySet,
		trigger: (type, args) => triggered.push({ subject, type, args }),
	});
	$.fn = {};

	return { $, triggered };
}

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

test('a classic gallery alone gets no Beta styles, which would restyle its filter bar', () => {
	const { $ } = createJQueryDouble(0);
	loadScript($);

	window.ModulaBuilderPreview.init(document.createElement('div'));

	expect(betaStylesheetLinks()).toHaveLength(0);
	expect(document.head.querySelector('style')).toBeNull();
});

test('a Beta gallery mounts once its styles have loaded', async () => {
	const { $ } = createJQueryDouble(1);
	loadScript($);

	window.ModulaBuilderPreview.init(document.createElement('div'));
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
	const { $ } = createJQueryDouble(1);
	loadScript($);

	window.ModulaBuilderPreview.init(document.createElement('div'));
	betaStylesheetLinks()[0].dispatchEvent(new Event('error'));
	await flushPromises();

	expect(window.ModulaGalleryInit).toHaveBeenCalledTimes(1);
});

test('the Beta styles are added once for every Beta gallery the builder shows', async () => {
	const { $ } = createJQueryDouble(1);
	loadScript($);

	window.ModulaBuilderPreview.init(document.createElement('div'));
	betaStylesheetLinks()[0].dispatchEvent(new Event('load'));
	window.ModulaBuilderPreview.init(document.createElement('div'));
	await flushPromises();

	expect(betaStylesheetLinks()).toHaveLength(1);
	expect(document.head.querySelectorAll('style')).toHaveLength(1);
	expect(window.ModulaGalleryInit).toHaveBeenCalledTimes(2);
});
