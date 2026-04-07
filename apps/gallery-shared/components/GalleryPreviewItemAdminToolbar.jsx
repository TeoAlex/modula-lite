/**
 * Hover toolbar: Edit / Replace / Delete for settings-editor live preview only.
 *
 * @package
 */

import { useContext } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Icon, crop, pencil, replace, trash } from '@wordpress/icons';
import { useSelector } from 'react-redux';
import { GalleryPreviewAdminActionsContext } from '../context/GalleryPreviewAdminActionsContext';
import {
	findStoreIndexForItemId,
	previewItemRowLookupKey,
} from '../utils/editorPreviewPageBreaks';
import {
	isContentBlockGalleryItemRow,
	isEmbeddedGalleryItemRow,
} from '../utils/embeddedGalleryItemKinds';
import { isImageFocusSupportedForGalleryType } from '../utils/imageFocusLayoutSupport';

/**
 * @param {Object} props
 * @param {Object} props.itemData Raw item passed to GalleryItem / SliderItem.
 */
export default function GalleryPreviewItemAdminToolbar({ itemData }) {
	const metadata = useSelector((s) => s.gallery.metadata);
	const items = useSelector((s) => s.items.items);
	/* Same context object app-wide; Provider wraps live preview in settings-editor only. */
	const ctx = useContext(GalleryPreviewAdminActionsContext);
	const showImageFocus = useSelector((s) =>
		isImageFocusSupportedForGalleryType(s.gallery.config?.type)
	);

	const isEditorPreviewChrome =
		metadata?.displayContext === 'settings-editor-preview' ||
		metadata?.staticStoryLayout === true;
	if (!isEditorPreviewChrome || !ctx || itemData?.editorPageBreak) {
		return null;
	}

	const storeIndex = findStoreIndexForItemId(
		items,
		previewItemRowLookupKey(itemData)
	);
	if (storeIndex < 0) {
		return null;
	}

	const isEmbedded = isEmbeddedGalleryItemRow(itemData);
	const stop = (e) => {
		e.preventDefault();
		e.stopPropagation();
	};

	return (
		<div className="modula-gallery-preview-item-admin">
			<div
				className="modula-gallery-preview-item-admin__shade"
				aria-hidden="true"
			/>
			<div className="modula-gallery-preview-item-admin__actions">
				{isContentBlockGalleryItemRow(itemData) &&
				typeof ctx.openEditContentBlock === 'function' ? (
					<button
						type="button"
						className="modula-gallery-preview-item-admin__btn"
						aria-label={__(
							'Edit content block',
							'modula-best-grid-gallery'
						)}
						onClick={(e) => {
							stop(e);
							ctx.openEditContentBlock(storeIndex);
						}}
					>
						<Icon icon={pencil} size={20} />
					</button>
				) : null}
				{!isEmbedded ? (
					<button
						type="button"
						className="modula-gallery-preview-item-admin__btn"
						aria-label={__('Edit', 'modula-best-grid-gallery')}
						onClick={(e) => {
							stop(e);
							ctx.openEditMetadata(storeIndex);
						}}
					>
						<Icon icon={pencil} size={20} />
					</button>
				) : null}
				{!isEmbedded && showImageFocus ? (
					<button
						type="button"
						className="modula-gallery-preview-item-admin__btn"
						aria-label={__(
							'Image focus',
							'modula-best-grid-gallery'
						)}
						onClick={(e) => {
							stop(e);
							ctx.openFocusPoint(storeIndex);
						}}
					>
						<Icon icon={crop} size={20} />
					</button>
				) : null}
				{!isEmbedded ? (
					<button
						type="button"
						className="modula-gallery-preview-item-admin__btn"
						aria-label={__('Replace', 'modula-best-grid-gallery')}
						onClick={(e) => {
							stop(e);
							ctx.openReplaceMedia(storeIndex);
						}}
					>
						<Icon icon={replace} size={20} />
					</button>
				) : null}
				<button
					type="button"
					className="modula-gallery-preview-item-admin__btn modula-gallery-preview-item-admin__btn--danger"
					aria-label={__('Delete', 'modula-best-grid-gallery')}
					onClick={(e) => {
						stop(e);
						ctx.removeItem(storeIndex);
					}}
				>
					<Icon icon={trash} size={20} />
				</button>
			</div>
		</div>
	);
}
