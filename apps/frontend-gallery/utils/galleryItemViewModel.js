/**
 * Shared data for rendering a gallery tile (grid, slider, etc.).
 *
 * @package
 */

import { prepareItemData } from './prepareItemData';
import {
	mergeReactClassNameProps,
	normalizeReactDomProps,
	spreadAttrs,
} from './attributeUtils';
import { getMimeTypeFromUrl } from './imageMime';
import {
	getEffectiveSizes,
	useLegacyPlacement as getLegacyPlacementMode,
	getPictureSourcesForItem,
	getImgStyleForItem,
	buildImgAttrs,
} from './galleryItemImage';

/**
 * @typedef {Object} GalleryItemViewModelOptions
 * @property {Object|null} [style]           - Optional inline styles for outer wrapper.
 * @property {string}      [extraClassName]  - Extra class names for the tile.
 * @property {number}      [slotWidth]       - Tile width for legacy placement / sizes.
 * @property {number}      [slotHeight]      - Tile height for legacy placement.
 * @property {boolean}     [fillSlot]        - When true, image covers the slot.
 * @property {boolean}     [includeItemLink] - Empty anchor for slider / Fancybox (PHP parity).
 */

/**
 * Build everything needed to render a gallery item shell.
 *
 * @param {Object}                      itemData - Raw item from store.
 * @param {Object}                      config   - Gallery config.
 * @param {GalleryItemViewModelOptions} options  - Layout and link options.
 * @return {Object|null} View model or null if item should not render.
 */
export function getGalleryItemViewModel(itemData, config, options = {}) {
	const {
		style = null,
		extraClassName = '',
		slotWidth,
		slotHeight,
		fillSlot = false,
		includeItemLink = false,
	} = options;

	const imgAttrSource =
		itemData?.imgAttributes || itemData?.img_attributes || {};
	const intrinsicWidth =
		itemData?.width ?? imgAttrSource?.width ?? imgAttrSource?.dataWidth;
	const intrinsicHeight =
		itemData?.height ?? imgAttrSource?.height ?? imgAttrSource?.dataHeight;

	const legacyPlacement = getLegacyPlacementMode({
		slotWidth,
		slotHeight,
		intrinsicWidth,
		intrinsicHeight,
	});
	const useLegacy = !fillSlot && legacyPlacement;

	const item = prepareItemData(itemData, config);
	if (!item) {
		return null;
	}

	const imageSrc =
		itemData?.src || itemData?.thumbnail || itemData?.url || '';
	const imageSrcset = itemData?.srcset || '';
	const imageSizes = itemData?.sizes || '';

	const effectiveSizes = getEffectiveSizes({
		slotWidth,
		itemWidth: itemData?.width,
		imageSizes,
	});

	const valign =
		itemData?.valign ?? item.imgAttributes?.['data-valign'] ?? 'middle';
	const halign =
		itemData?.halign ?? item.imgAttributes?.['data-halign'] ?? 'center';

	const imgStyle = getImgStyleForItem({
		useLegacy,
		slotWidth,
		slotHeight,
		intrinsicWidth,
		intrinsicHeight,
		valign,
		halign,
	});

	const pictureSources = getPictureSourcesForItem({ itemData });

	const imgAttrs = buildImgAttrs({
		item,
		itemData,
		imageSrc,
		effectiveSizes,
		imgStyle,
		intrinsicWidth,
		intrinsicHeight,
		lazyLoad: item.lazyLoad,
		imageSrcset,
	});

	const itemClasses = [...(item.itemClasses || [])];
	if (extraClassName) {
		itemClasses.push(extraClassName);
	}
	const itemAttrs = mergeReactClassNameProps(
		normalizeReactDomProps(spreadAttrs(item.itemAttributes || {})),
		itemClasses
	);

	const linkAttrs = normalizeReactDomProps(
		spreadAttrs(item.linkAttributes || {})
	);
	const linkHref =
		linkAttrs.href !== undefined && linkAttrs.href !== null
			? linkAttrs.href
			: '#';
	const showLink =
		includeItemLink && item.lightbox && item.lightbox !== 'no-link';

	const fallbackSource =
		pictureSources.length === 0
			? [
					{
						type: getMimeTypeFromUrl(imageSrc),
						srcset: `${imageSrc} 1x`,
					},
				]
			: pictureSources;

	return {
		item,
		style,
		itemAttrs,
		itemClasses,
		linkAttrs,
		linkHref,
		showLink,
		linkClasses: item.linkClasses || [],
		imageSrc,
		effectiveSizes,
		useLegacy,
		fillSlot,
		fallbackSource,
		imgAttrs,
	};
}
