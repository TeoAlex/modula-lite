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

	it('ignores clicks on an inline share link above the tile link', () => {
		document.body.innerHTML = `
			<div class="host">
				<div class="modula-item">
					<a class="modula-item-link tile-inner" id="tile-link" href="#"></a>
					<div class="modula-item-hover-media">
						<div class="modula-item-content"><div class="figc"><div class="modula-social">
							<a class="modula-icon-facebook" href="https://example.com/share"><svg><path /></svg></a>
						</div></div></div>
					</div>
				</div>
			</div>
		`;
		const host = document.querySelector('.host');
		const link = document.querySelector('#tile-link');
		const icon = document.querySelector('path');
		document.elementFromPoint = jest.fn(() => link);

		expect(
			resolveModulaLightboxClickLink(
				{ target: icon, clientX: 10, clientY: 20 },
				host
			)
		).toBeNull();
		expect(document.elementFromPoint).not.toHaveBeenCalled();
	});

	it('ignores clicks on a caption link or button inside the tile', () => {
		document.body.innerHTML = `
			<div class="host">
				<div class="modula-item">
					<a class="modula-item-link tile-inner" id="tile-link" href="#"></a>
					<div class="figc">
						<a id="caption-link" href="https://example.com">More</a>
						<button type="button" id="caption-button">Copy</button>
					</div>
				</div>
			</div>
		`;
		const host = document.querySelector('.host');
		const link = document.querySelector('#tile-link');
		document.elementFromPoint = jest.fn(() => link);

		for (const id of ['caption-link', 'caption-button']) {
			expect(
				resolveModulaLightboxClickLink(
					{
						target: document.getElementById(id),
						clientX: 10,
						clientY: 20,
					},
					host
				)
			).toBeNull();
		}
	});

	it('still resolves caption text that is not a link', () => {
		document.body.innerHTML = `
			<div class="host">
				<div class="modula-item">
					<a class="modula-item-link tile-inner" id="tile-link" href="#"></a>
					<div class="figc"><div class="modula-title">Title</div></div>
				</div>
			</div>
		`;
		const host = document.querySelector('.host');
		const link = document.querySelector('#tile-link');
		document.elementFromPoint = jest.fn(() => link);

		expect(
			resolveModulaLightboxClickLink(
				{
					target: document.querySelector('.modula-title'),
					clientX: 10,
					clientY: 20,
				},
				host
			)
		).toBe(link);
	});

	it('resolves hit-testable overlay caption text to its tile link', () => {
		// Hover-builder slots re-enable pointer events on title / caption / share row.
		document.body.innerHTML = `
			<div class="host">
				<div class="modula-item">
					<a class="modula-item-link tile-inner" id="tile-link" href="#"></a>
					<div class="modula-item-hover-media">
						<div class="modula-item-content"><div class="figc">
							<div class="modula-title">Title</div>
							<div class="modula-social" id="share-row"><a href="#">f</a></div>
						</div></div>
					</div>
				</div>
			</div>
		`;
		const host = document.querySelector('.host');
		const link = document.querySelector('#tile-link');
		for (const target of [
			document.querySelector('.modula-title'),
			document.querySelector('#share-row'),
		]) {
			document.elementFromPoint = jest.fn(() => target);
			expect(
				resolveModulaLightboxClickLink(
					{ target, clientX: 10, clientY: 20 },
					host
				)
			).toBe(link);
		}
	});

	it('resolves below-image overlay content to the image-area link', () => {
		document.body.innerHTML = `
			<div class="host">
				<div class="modula-item modula-caption-below-image">
					<div class="modula-item-image-area">
						<a class="modula-item-link tile-inner" id="tile-link" href="#"></a>
						<div class="modula-item-hover-media">
							<div class="modula-item-content"><div class="figc"><div class="modula-social" id="share-row"></div></div></div>
						</div>
					</div>
					<div class="modula-item-below-caption" id="below">Caption</div>
				</div>
			</div>
		`;
		const host = document.querySelector('.host');
		const shareRow = document.querySelector('#share-row');
		const below = document.querySelector('#below');
		document.elementFromPoint = jest.fn((x) =>
			x === 1 ? shareRow : below
		);

		expect(
			resolveModulaLightboxClickLink(
				{ target: shareRow, clientX: 1, clientY: 1 },
				host
			)
		).toBe(document.querySelector('#tile-link'));
		expect(
			resolveModulaLightboxClickLink(
				{ target: below, clientX: 2, clientY: 2 },
				host
			)
		).toBeNull();
	});

	it('ignores a control when the gallery host sits inside a page link', () => {
		document.body.innerHTML = `
			<a href="/promo"><div class="host">
				<a class="modula-item-link" id="tile-link" href="#"><img class="pic" /></a>
			</div></a>
		`;
		const host = document.querySelector('.host');
		expect(
			resolveModulaLightboxClickLink(
				{ target: document.querySelector('img') },
				host
			)
		).toBe(document.querySelector('#tile-link'));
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
