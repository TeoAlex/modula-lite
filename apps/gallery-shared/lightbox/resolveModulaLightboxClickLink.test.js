/**
 * Seam: lightbox open facade click target (Showcase pointer-capture retarget).
 *
 * @jest-environment jsdom
 */

import {
	resolveModulaLightboxClickLink,
	resolveLightboxStartIndex,
} from '../lightbox/modulaGalleryLightbox';
import { buildModulaLightboxSlidesFromItems } from './buildModulaLightboxSlidesFromItems';

describe('resolveModulaLightboxClickLink', () => {
	it('opens a duplicate at its catalog occurrence after excluded rows', () => {
		const image = { id: 11, src: 'https://example.com/image.jpg' };
		const slides = buildModulaLightboxSlidesFromItems(
			[image, { ...image, id: 12, togglelightbox: 1 }, { ...image }],
			{},
			{ lightbox: 'fancybox' }
		);
		document.body.innerHTML = `<div class="host">
			<div data-modula-catalog-index="2"><a class="modula-item-link" data-image-id="11"></a></div>
		</div>`;
		expect(
			resolveLightboxStartIndex(
				document.querySelector('a'),
				slides,
				document.querySelector('.host')
			)
		).toBe(1);
	});
	it('resolves a direct .modula-item-link target', () => {
		document.body.innerHTML = `
			<div class="host">
				<a class="modula-item-link" href="#"><img class="pic" /></a>
			</div>
		`;
		const host = document.querySelector('.host');
		const link = document.querySelector('.modula-item-link');
		const img = document.querySelector('img');
		expect(resolveModulaLightboxClickLink({ target: img }, host)).toBe(
			link
		);
	});

	it('ignores simple links', () => {
		document.body.innerHTML = `
			<div class="host">
				<a class="modula-item-link modula-simple-link" href="#"><img /></a>
			</div>
		`;
		const host = document.querySelector('.host');
		const img = document.querySelector('img');
		expect(
			resolveModulaLightboxClickLink({ target: img }, host)
		).toBeNull();
	});

	it('falls back to elementFromPoint when click is retargeted to the viewport', () => {
		document.body.innerHTML = `
			<div class="host">
				<div class="modula-showcase__viewport"></div>
				<a class="modula-item-link" id="tile-link" href="#"><img class="pic" /></a>
			</div>
		`;
		const host = document.querySelector('.host');
		const viewport = document.querySelector('.modula-showcase__viewport');
		const link = document.querySelector('#tile-link');
		document.elementFromPoint = jest.fn(() => link);

		expect(
			resolveModulaLightboxClickLink(
				{ target: viewport, clientX: 10, clientY: 20 },
				host
			)
		).toBe(link);
		expect(document.elementFromPoint).toHaveBeenCalledWith(10, 20);
	});
});
