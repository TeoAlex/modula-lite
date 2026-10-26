/**
 * Slider slide tile: same media shell as GalleryItem. A gallery slider has no
 * tile link (its click mode is always "No link": the slider is the viewer); a
 * Pro Slider album asks for "Go to URL", so its member slides link.
 *
 * @package
 */

import { useContext } from '@wordpress/element';
import { useSelector } from 'react-redux';
import { GalleryItemChromeContext } from '../context/GalleryItemChromeContext';
import { GalleryPreviewAdminActionsContext } from '../context/GalleryPreviewAdminActionsContext';
import { getGalleryItemViewModel } from '../utils/galleryItemViewModel';
import { getTileLinkRenderOptions } from '../utils/resolveGalleryItemLink';
import { isEmbeddedGalleryItemRow } from '../utils/embeddedGalleryItemKinds';
import {
	normalizeSliderCaptionPosition,
	sliderCaptionElementId,
} from '../utils/sliderCaptionPosition';
import GalleryPreviewAdminToolbarSlot from './GalleryPreviewAdminToolbarSlot';
import GalleryItemMarkup from './GalleryItemMarkup';
import EmbeddedGalleryItem from './EmbeddedGalleryItem';
import SliderSlideCaption from './SliderSlideCaption';

/**
 * @param {Object} props
 * @param {Object} props.itemData
 * @param {Object} props.config
 */
export default function SliderItem({ itemData, config }) {
	const isSettingsEditorPreview = useSelector(
		(s) =>
			s.gallery.metadata?.displayContext === 'settings-editor-preview' ||
			s.gallery.metadata?.staticStoryLayout === true
	);
	// A host that edits its slides draws its chrome on every one (Lite ticket 92).
	const slideChrome =
		useContext(GalleryPreviewAdminActionsContext)?.slideChrome === true;
	const renderItemChrome = useContext(GalleryItemChromeContext);

	if (isEmbeddedGalleryItemRow(itemData)) {
		return <EmbeddedGalleryItem itemData={itemData} config={config} />;
	}

	const linkRender = getTileLinkRenderOptions(isSettingsEditorPreview);
	const vm = getGalleryItemViewModel(itemData, config, {
		stripHoverBuilderClasses: isSettingsEditorPreview,
		renderLinks: linkRender.renderLinks,
		forceLinkNewTab: linkRender.forceLinkNewTab,
	});

	if (!vm) {
		return null;
	}

	const showInfo = !!config.sliderImageInfo;
	const position = normalizeSliderCaptionPosition(
		config.sliderImageInfoPosition
	);
	const item = vm.item;
	const imgAttrSource =
		itemData?.imgAttributes || itemData?.img_attributes || {};
	const slideTitle =
		String(item.title || imgAttrSource.title || '').trim() ||
		String(item.alt || imgAttrSource.alt || '').trim();

	const captionNode = showInfo ? (
		<SliderSlideCaption
			position={position}
			title={slideTitle}
			description={item.description}
			hideTitle={item.hideTitle}
			hideDescription={item.hideDescription}
			imageId={item.id}
		/>
	) : null;

	const captionDescribedById = captionNode
		? sliderCaptionElementId(item.id)
		: '';

	const previewAdminToolbar = isSettingsEditorPreview ? (
		<GalleryPreviewAdminToolbarSlot itemData={itemData} />
	) : null;

	return (
		<GalleryItemMarkup
			vm={vm}
			imageWrapperClass="modula-slider-image-wrapper"
			sliderCaptionPosition={captionNode ? position : null}
			sliderCaptionNode={captionNode}
			sliderCaptionDescribedById={captionDescribedById || undefined}
			/*
			 * Slider opts out of hover-v2 classes (GALLERY_TYPES_WITHOUT_HOVER_EFFECTS),
			 * so overlay .figc title/caption would stay opacity:1 forever. Only
			 * SliderSlideCaption (slider.imageInfo) may show copy on slides.
			 */
			suppressOverlayText
			previewAdminToolbar={previewAdminToolbar}
			slideChrome={slideChrome}
			itemChrome={renderItemChrome ? renderItemChrome(itemData) : null}
			eagerImageMount
		/>
	);
}
