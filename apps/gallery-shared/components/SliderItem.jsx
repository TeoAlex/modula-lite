/**
 * Slider slide tile: same media shell as GalleryItem plus empty lightbox anchor when enabled.
 *
 * @package
 */

import { useSelector } from 'react-redux';
import { getGalleryItemViewModel } from '../utils/galleryItemViewModel';
import { isEmbeddedGalleryItemRow } from '../utils/embeddedGalleryItemKinds';
import GalleryPreviewItemAdminToolbar from './GalleryPreviewItemAdminToolbar';
import GalleryItemMarkup from './GalleryItemMarkup';
import EmbeddedGalleryItem from './EmbeddedGalleryItem';

const SLIDER_IMAGE_INFO_POSITIONS = [
	'top_outside',
	'top_inside',
	'bot_outside',
	'bot_inside',
];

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

	if (isEmbeddedGalleryItemRow(itemData)) {
		return (
			<EmbeddedGalleryItem itemData={itemData} config={config} />
		);
	}

	const vm = getGalleryItemViewModel(itemData, config, {
		includeItemLink: true,
	});

	if (!vm) {
		return null;
	}

	let pos =
		typeof config.sliderImageInfoPosition === 'string'
			? config.sliderImageInfoPosition.trim()
			: 'bot_outside';
	if (!SLIDER_IMAGE_INFO_POSITIONS.includes(pos)) {
		pos = 'bot_outside';
	}

	const showInfo = !!config.sliderImageInfo;
	const item = vm.item;

	let captionNode = null;
	if (showInfo) {
		const hasTitle =
			!item.hideTitle && String(item.title || '').trim() !== '';
		const hasDesc =
			!item.hideDescription &&
			String(item.description || '').trim() !== '';
		if (hasTitle || hasDesc) {
			captionNode = (
				<div className={`slider-image-info ${pos}`}>
					{hasTitle && <p className="jtg-title">{item.title}</p>}
					{hasDesc && (
						<p className="description">{item.description}</p>
					)}
				</div>
			);
		}
	}

	const isTop = pos === 'top_outside' || pos === 'top_inside';
	const beforeImage = showInfo && isTop ? captionNode : null;
	const afterImage = showInfo && !isTop ? captionNode : null;

	return (
		<GalleryItemMarkup
			vm={vm}
			imageWrapperClass="modula-slider-image-wrapper"
			beforeImage={beforeImage}
			afterImage={afterImage}
			previewAdminToolbar={
				isSettingsEditorPreview ? (
					<GalleryPreviewItemAdminToolbar itemData={itemData} />
				) : null
			}
		/>
	);
}
