/**
 * Gallery item image: sizes, picture sources, and img attributes.
 * Uses WordPress srcset/sizes (from item processor) for responsive images; legacy vs cover style for layout.
 */

import {
	mergeReactClassNameProps,
	normalizeReactDomProps,
	spreadAttrs,
} from './attributeUtils';
import { getMimeTypeFromUrl } from './imageMime';
import { getPictureSources } from './pictureSources';
import { computeLegacyImageStyle } from './legacyImagePlacement';

function isDefined(value) {
	return value !== null && value !== undefined;
}

function isValidPositiveNumber(value) {
	const n = Number(value);
	return isDefined(value) && !Number.isNaN(n) && n > 0;
}

/**
 * Compute effective sizes attribute for <img>/<source>.
 * Uses slot width when valid (per-tile); else item width or server sizes.
 *
 * @param {Object} params
 * @param {number|null|undefined} params.slotWidth
 * @param {number|null|undefined} params.itemWidth
 * @param {string} params.imageSizes - Server-provided sizes string
 * @return {string|undefined}
 */
export function getEffectiveSizes({ slotWidth, itemWidth, imageSizes }) {
	if (isValidPositiveNumber(slotWidth)) {
		return `${Math.round(Number(slotWidth))}px`;
	}
	if (itemWidth !== null && itemWidth !== undefined) {
		return `${Number(itemWidth)}px`;
	}
	return imageSizes || undefined;
}

/**
 * Whether to use legacy image placement (tile + image dimensions available).
 *
 * @param {Object} params
 * @return {boolean}
 */
export function useLegacyPlacement({
	slotWidth,
	slotHeight,
	intrinsicWidth,
	intrinsicHeight,
}) {
	return (
		isValidPositiveNumber(slotWidth) &&
		isValidPositiveNumber(slotHeight) &&
		Number(intrinsicWidth) > 0 &&
		Number(intrinsicHeight) > 0
	);
}

/**
 * Picture sources from item data. Uses WordPress srcset (from item processor via wp_calculate_image_srcset)
 * when present; otherwise a single source from item src. The browser picks the right candidate using
 * the sizes attribute (e.g. slot width from getEffectiveSizes).
 *
 * @param {Object} params
 * @param {Object} params.itemData - Item with src, srcset, pictureSources from server
 * @return {{ type: string, srcset: string }[]}
 */
export function getPictureSourcesForItem({ itemData }) {
	return getPictureSources(itemData, getMimeTypeFromUrl);
}

/**
 * Img style: legacy placement (position + top/left/width/height) or object-fit cover.
 *
 * @param {Object} params
 * @return {Object} React style object
 */
export function getImgStyleForItem({
	useLegacy,
	slotWidth,
	slotHeight,
	intrinsicWidth,
	intrinsicHeight,
	valign,
	halign,
}) {
	if (!useLegacy) {
		return {
			width: '100%',
			height: '100%',
			objectFit: 'cover',
			objectPosition: 'center',
			// Prefer smooth scaling to avoid oversharpened look when image fills the slot
			imageRendering: 'smooth',
		};
	}
	return computeLegacyImageStyle(
		Math.round(Number(slotWidth)),
		Math.round(Number(slotHeight)),
		Number(intrinsicWidth),
		Number(intrinsicHeight),
		valign,
		halign
	);
}

/**
 * Build img element attributes (src, sizes, dimensions, style, etc.).
 *
 * @param {Object} params
 * @param {Object} params.item - Prepared item (prepareItemData)
 * @param {Object} params.itemData - Raw item data
 * @param {string} params.imageSrc
 * @param {string} params.effectiveSizes
 * @param {Object} params.imgStyle - From getImgStyleForItem
 * @param {number|null} params.intrinsicWidth
 * @param {number|null} params.intrinsicHeight
 * @param {boolean} params.lazyLoad
 * @param {string} params.imageSrcset
 * @return {Object} Props for <img>
 */
export function buildImgAttrs({
	item,
	itemData,
	imageSrc,
	effectiveSizes,
	imgStyle,
	intrinsicWidth,
	intrinsicHeight,
	lazyLoad,
	imageSrcset,
}) {
	const imgAttrs = {
		...mergeReactClassNameProps(
			normalizeReactDomProps(spreadAttrs(item.imgAttributes)),
			item.imgClasses || []
		),
		loading: 'lazy',
		decoding: 'async',
		alt: itemData?.alt || item?.title || '',
		src: imageSrc,
		style: imgStyle,
	};
	delete imgAttrs.srcset;
	delete imgAttrs.srcSet;
	if (intrinsicWidth && intrinsicHeight) {
		imgAttrs.width = Number(intrinsicWidth);
		imgAttrs.height = Number(intrinsicHeight);
	}
	if (effectiveSizes) {
		imgAttrs.sizes = effectiveSizes;
	}
	if (lazyLoad && imageSrc) {
		imgAttrs['data-src'] = imageSrc;
	}
	if (lazyLoad && imageSrcset) {
		imgAttrs['data-srcset'] = imageSrcset;
	}
	const fullUrl =
		itemData?.image_full ||
		itemData?.imageFull ||
		item?.imgAttributes?.['data-full'] ||
		itemData?.img_attributes?.['data-full'];
	if (fullUrl) {
		imgAttrs['data-full'] = fullUrl;
	}
	return imgAttrs;
}
