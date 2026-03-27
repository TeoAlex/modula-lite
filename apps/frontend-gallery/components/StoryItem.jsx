/**
 * Single story slide: full-bleed media via GalleryItemMarkup + optional bottom caption.
 * Video items (Modula Video Pro): inline HTML5 / YouTube / Vimeo via StoryVideoSlide.
 *
 * @package
 */

import { getGalleryItemViewModel } from '../utils/galleryItemViewModel';
import { isStoryVideoItem } from '../utils/storyVideo';
import GalleryItemMarkup from './GalleryItemMarkup';
import StoryVideoSlide from './StoryVideoSlide';

/**
 * @param {Object} props
 * @param {Object} props.itemData
 * @param {Object} props.config
 * @param {boolean} [props.isActive]
 * @param {Function} [props.onVideoEnded]
 * @param {number} [props.videoIframeFallbackMs]
 */
export default function StoryItem({
	itemData,
	config,
	isActive = false,
	onVideoEnded,
	videoIframeFallbackMs = 45000,
}) {
	const vm = getGalleryItemViewModel(itemData, config, {
		includeItemLink: true,
		fillSlot: true,
	});

	if (!vm) {
		return null;
	}

	const item = vm.item;
	const showTitle =
		!item.hideTitle && String(item.title || '').trim() !== '';
	const showDesc =
		!item.hideDescription &&
		String(item.description || '').trim() !== '';

	let captionNode = null;
	if (showTitle || showDesc) {
		captionNode = (
			<div className="modula-story-caption">
				{showTitle && (
					<div className="modula-story-caption__title">{item.title}</div>
				)}
				{showDesc && (
					<div className="modula-story-caption__desc">
						{item.description}
					</div>
				)}
			</div>
		);
	}

	// isStoryVideoItem includes videoUrl, video_url, and videoSrc (adapter / Pro).
	if (isStoryVideoItem(itemData)) {
		return (
			<StoryVideoSlide
				vm={vm}
				itemData={itemData}
				isActive={isActive}
				onPlaybackEnded={onVideoEnded}
				iframeFallbackMs={videoIframeFallbackMs}
			>
				{captionNode}
			</StoryVideoSlide>
		);
	}

	return (
		<GalleryItemMarkup
			vm={vm}
			imageWrapperClass="modula-story-image-wrapper"
			afterImage={captionNode}
		/>
	);
}
