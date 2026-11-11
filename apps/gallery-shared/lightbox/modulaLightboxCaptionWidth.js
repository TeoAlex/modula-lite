/**
 * The Beta lightbox caption takes the width of its slide's image.
 *
 * Fancybox v6's Zoomable wraps an image slide in a Panzoom wrapper sized to the
 * fitted image; zooming transforms the viewport inside it, so the wrapper keeps
 * the unzoomed width. The caption takes that width (200px at least) and the
 * stylesheet centres it under the image, without the viewport gutters, and
 * caps it at the slide's width.
 * Slides without a Panzoom wrapper (video, iframe, HTML) keep the
 * viewport-based caption.
 *
 * @package
 */

/** Narrowest caption under a very narrow image. */
const MODULA_LIGHTBOX_CAPTION_MIN_WIDTH = 200;

/** Marks a caption sized to its image; the stylesheet centres it. */
const MODULA_LIGHTBOX_CAPTION_FITS_IMAGE_CLASS =
	'modula-lightbox-caption-fits-image';

/**
 * @param {number|undefined} imageWidth Rendered width of the fitted image, in px.
 * @return {number|null} Caption width in px; null while the image has no size.
 */
export function resolveLightboxCaptionWidth(imageWidth) {
	if (!Number.isFinite(imageWidth) || imageWidth <= 0) {
		return null;
	}
	return Math.max(MODULA_LIGHTBOX_CAPTION_MIN_WIDTH, imageWidth);
}

/**
 * Size a slide's caption to its image. Called whenever the image's displayed
 * size can change: on attach (an image already loaded, a slide shown again),
 * when Panzoom is ready (image decoded) and on Panzoom refresh (its
 * ResizeObserver: window resize, rotation, fullscreen).
 *
 * @param {{ captionEl?: HTMLElement, panzoomRef?: { getWrapper?: Function } }} slide Fancybox slide.
 */
export function fitModulaLightboxCaptionToImage(slide) {
	const captionEl = slide?.captionEl;
	const wrapperEl = slide?.panzoomRef?.getWrapper?.();
	if (
		!(captionEl instanceof HTMLElement) ||
		!(wrapperEl instanceof HTMLElement)
	) {
		return;
	}
	const width = resolveLightboxCaptionWidth(
		wrapperEl.getBoundingClientRect().width
	);
	if (width === null) {
		return;
	}
	captionEl.style.width = `${width}px`;
	captionEl.classList.add(MODULA_LIGHTBOX_CAPTION_FITS_IMAGE_CLASS);
}
