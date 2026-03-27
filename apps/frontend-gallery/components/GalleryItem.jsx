/**
 * Single gallery item: image, overlay, optional caption/link.
 * Layouts use this for grids; slider uses SliderItem (Fancybox empty-anchor behavior).
 *
 * @package
 */

import { getGalleryItemViewModel } from '../utils/galleryItemViewModel';
import GalleryItemMarkup from './GalleryItemMarkup';

export default function GalleryItem({
	itemData,
	config,
	style = null,
	className: extraClassName = '',
	slotWidth,
	slotHeight,
	/** When true, image fills the slot (object-fit: cover). Used by custom grid. */
	fillSlot = false,
}) {
	const vm = getGalleryItemViewModel(itemData, config, {
		style,
		extraClassName,
		slotWidth,
		slotHeight,
		fillSlot,
		includeItemLink: false,
	});

	if (!vm) {
		return null;
	}

	return <GalleryItemMarkup vm={vm} />;
}
