/**
 * Safari keeps a thumbnail-sized decoded copy of the shared grid/lightbox URL;
 * the lightbox then displays the slide from a fresh URL (support #51396).
 *
 * @jest-environment jsdom
 */
import {
	MODULA_FRESH_DECODE_PARAM,
	bypassUndersizedDecodedImage,
	withFreshDecodeParam,
} from './bypassUndersizedDecodedImage';

const FULL_URL = 'https://example.com/uploads/seeds-02.jpg';

/**
 * One gallery with a single tile.
 *
 * @param {Object}  [img]
 * @param {string}  [img.src]
 * @param {?string} [img.width]        Server-rendered width attribute; null for unknown.
 * @param {number}  [img.naturalWidth]
 * @param {boolean} [img.complete]
 * @return {HTMLElement} Gallery root.
 */
function renderGallery({
	src = FULL_URL,
	width = '1200',
	naturalWidth = 255,
	complete = true,
} = {}) {
	document.body.innerHTML = `
		<div class="modula modula-gallery">
			<div class="modula-items">
				<div class="modula-item">
					<a class="tile-inner modula-item-link" data-image-id="42"></a>
					<img class="pic wp-image-42" />
				</div>
			</div>
		</div>`;
	const img = document.querySelector('img.pic');
	img.setAttribute('src', src);
	if (width !== null) {
		img.setAttribute('width', width);
	}
	Object.defineProperty(img, 'naturalWidth', { value: naturalWidth });
	Object.defineProperty(img, 'complete', { value: complete });
	return document.querySelector('.modula-gallery');
}

/**
 * @param {Object} [overrides]
 * @return {Object} Sanitized-shape image slide for attachment 42.
 */
function imageSlide(overrides = {}) {
	return {
		src: FULL_URL,
		image_id: '42',
		thumbSrc: FULL_URL,
		opts: { image_id: '42', thumb: FULL_URL },
		...overrides,
	};
}

describe('bypassUndersizedDecodedImage', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('displays an undersized shared-URL image from a fresh URL and keeps its thumb', () => {
		const root = renderGallery();
		const slide = imageSlide();

		const [result] = bypassUndersizedDecodedImage([slide], root);

		expect(result.src).toBe(`${FULL_URL}?${MODULA_FRESH_DECODE_PARAM}=1`);
		expect(result.thumbSrc).toBe(FULL_URL);
		expect(result.opts.thumb).toBe(FULL_URL);
		expect(result.image_id).toBe('42');
		expect(slide.src).toBe(FULL_URL);
	});

	it('keeps downloads and sharing on the original URL', () => {
		const root = renderGallery();

		const [result] = bypassUndersizedDecodedImage([imageSlide()], root);

		expect(result.downloadSrc).toBe(FULL_URL);
		expect(result.opts.image_src).toBe(FULL_URL);
	});

	it('keeps an existing download URL and deep-link hash', () => {
		const root = renderGallery();
		const slide = imageSlide({
			downloadSrc: `${FULL_URL}?dl=1`,
			modulaDeeplinkHash: 'modula-7-seeds',
		});

		const [result] = bypassUndersizedDecodedImage([slide], root);

		expect(result.downloadSrc).toBe(`${FULL_URL}?dl=1`);
		expect(result.modulaDeeplinkHash).toBe('modula-7-seeds');
	});

	it('preserves an Image Guardian query and appends the parameter with &', () => {
		const guarded = `${FULL_URL}?mip=1`;
		const root = renderGallery({ src: guarded });

		const [result] = bypassUndersizedDecodedImage(
			[imageSlide({ src: guarded })],
			root
		);

		expect(result.src).toBe(`${guarded}&${MODULA_FRESH_DECODE_PARAM}=1`);
	});

	it.each([
		['the decoded width matches the file', { naturalWidth: 1200 }],
		['the decoded width is within tolerance', { naturalWidth: 1100 }],
		['the grid uses a different URL', { src: `${FULL_URL}-300x225.jpg` }],
		['the expected width is unknown', { width: null }],
		['the grid image is still loading', { complete: false }],
		['the grid image has no decoded width', { naturalWidth: 0 }],
	])('returns the same slides when %s', (_label, gallery) => {
		const root = renderGallery(gallery);
		const slides = [imageSlide()];

		expect(bypassUndersizedDecodedImage(slides, root)).toBe(slides);
	});

	it('leaves video slides unchanged', () => {
		const root = renderGallery();
		const slides = [
			imageSlide({
				autoplay: false,
				modulaVideoLoop: 0,
				opts: { image_id: '42', modulaVideoLoop: 0 },
			}),
		];

		expect(bypassUndersizedDecodedImage(slides, root)).toBe(slides);
	});

	it('leaves slides unchanged when no grid image matches the slide', () => {
		const root = renderGallery();
		const slides = [imageSlide({ image_id: '7', opts: { image_id: '7' } })];

		expect(bypassUndersizedDecodedImage(slides, root)).toBe(slides);
	});

	it('leaves slides unchanged without a gallery root', () => {
		const slides = [imageSlide()];

		expect(bypassUndersizedDecodedImage(slides, null)).toBe(slides);
	});

	it('returns untouched slides by reference next to a rewritten one', () => {
		const root = renderGallery();
		const other = imageSlide({ image_id: '7', opts: { image_id: '7' } });

		const result = bypassUndersizedDecodedImage(
			[imageSlide(), other],
			root
		);

		expect(result[0].src).toContain(MODULA_FRESH_DECODE_PARAM);
		expect(result[1]).toBe(other);
	});
});

describe('withFreshDecodeParam', () => {
	it('keeps the hash after the query', () => {
		expect(withFreshDecodeParam('https://example.com/a.jpg?mip=1#x')).toBe(
			`https://example.com/a.jpg?mip=1&${MODULA_FRESH_DECODE_PARAM}=1#x`
		);
	});
});
