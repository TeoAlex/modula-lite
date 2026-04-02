/**
 * Single gallery item: image, overlay, optional caption/link.
 * Layouts use this for grids; slider uses SliderItem (Fancybox empty-anchor behavior).
 *
 * @package
 */

import { useSelector } from 'react-redux';
import { getGalleryItemViewModel } from '../utils/galleryItemViewModel';
import EditorPreviewPageBreakDivider from './EditorPreviewPageBreakDivider';
import GalleryPreviewItemAdminToolbar from './GalleryPreviewItemAdminToolbar';
import GalleryItemMarkup from './GalleryItemMarkup';

export default function GalleryItem({
	itemData,
	config,
	style = null,
	className: extraClassName = '',
	slotWidth,
	slotHeight,
	/** When true, image fills the slot (object-fit: cover). Used for custom grid. */
	fillSlot = false,
}) {
	const isSettingsEditorPreview = useSelector(
		(s) =>
			s.gallery.metadata?.displayContext === 'settings-editor-preview'
	);

	if (itemData?.editorPageBreak) {
		return <EditorPreviewPageBreakDivider />;
	}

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

	return (
		<GalleryItemMarkup
			vm={vm}
			previewAdminToolbar={
				isSettingsEditorPreview ? (
					<GalleryPreviewItemAdminToolbar itemData={itemData} />
				) : null
			}
		/>
	);
}
