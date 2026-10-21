/**
 * Settings-editor live preview tile chrome: click-to-select, the selected
 * tile's toolbar (the host's `SelectedTileToolbar` slot), watermark pick,
 * lock badge and the "Remove from gallery" trash button.
 * Per-item actions live in the Image sidebar (no ⋮ overflow menu).
 * Multi-select has its own grid (gallery editor selection mode), not tile chrome.
 *
 * @package
 */

import { useContext } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { Icon, lock } from '@wordpress/icons';
import { useSelector } from 'react-redux';
import { GalleryPreviewAdminActionsContext } from '../context/GalleryPreviewAdminActionsContext';
import { isGridItemLocked } from '../utils/customGridLayout';
import { isCustomGridPreviewLayoutEditable } from '../utils/resolvePreviewViewport';
import {
	findStoreIndexForItemId,
	previewItemRowLookupKey,
} from '../utils/galleryItemIdentity';
import {
	isContentBlockGalleryItemRow,
	isEmbeddedGalleryItemRow,
} from '../utils/embeddedGalleryItemKinds';
import { isGalleryPreviewVideoItem } from '../video/videoGalleryModel';

/**
 * @param {Object} itemData
 * @return {string} Accessible name of the tile's trash button.
 */
function removeFromGalleryLabel(itemData) {
	const title =
		typeof itemData?.title === 'string'
			? itemData.title.replace(/<[^>]*>/g, '').trim()
			: '';
	if (title === '') {
		return __('Remove from gallery', 'modula-best-grid-gallery');
	}
	return sprintf(
		/* translators: %s: image title */
		__('Remove %s from gallery', 'modula-best-grid-gallery'),
		title
	);
}

/**
 * @param {Object} props
 * @param {Object} props.itemData     Raw item passed to GalleryItem / SliderItem.
 * @param          props.catalogIndex
 */
export default function GalleryPreviewItemAdminToolbar({
	itemData,
	catalogIndex,
}) {
	const metadata = useSelector((s) => s.gallery.metadata);
	const config = useSelector((s) => s.gallery.config);
	const items = useSelector((s) => s.items.items);
	const ctx = useContext(GalleryPreviewAdminActionsContext);

	const isEditorPreviewChrome =
		metadata?.displayContext === 'settings-editor-preview' ||
		metadata?.staticStoryLayout === true;

	const storeIndex = Number.isInteger(catalogIndex)
		? catalogIndex
		: findStoreIndexForItemId(items, previewItemRowLookupKey(itemData));

	if (!isEditorPreviewChrome || !ctx) {
		return null;
	}

	if (storeIndex < 0) {
		return null;
	}

	const isEmbedded = isEmbeddedGalleryItemRow(itemData);
	const isContentBlock = isContentBlockGalleryItemRow(itemData);
	const isVideoItem = isGalleryPreviewVideoItem(itemData, config?.type);
	const showGridLock =
		config?.type === 'custom-grid' &&
		isCustomGridPreviewLayoutEditable(config, metadata) &&
		typeof ctx?.toggleGridItemLock === 'function';
	const gridLocked = showGridLock && isGridItemLocked(itemData);

	const isFreeformShortcode =
		config?.type === 'freeform' && isEmbedded && !isContentBlock;

	const attachmentId = Number(itemData?.id);
	const wmSelectActive =
		Boolean(ctx.watermarkSelectionActive) &&
		!isEmbedded &&
		Number.isFinite(attachmentId) &&
		attachmentId > 0;
	const wmSelected =
		wmSelectActive &&
		typeof ctx.isWatermarkSelected === 'function' &&
		ctx.isWatermarkSelected(attachmentId);
	const showTrash =
		!wmSelectActive && !isEmbedded && typeof ctx.removeItem === 'function';

	const stop = (e) => {
		e.preventDefault();
		e.stopPropagation();
	};
	const stopPointer = {
		onMouseDown: stop,
		onPointerDown: stop,
	};

	const wmClass = wmSelectActive
		? ` modula-gallery-preview-item-admin--wm-select${
				wmSelected ? ' is-wm-selected' : ''
			}`
		: '';
	const canSelect =
		!wmSelectActive &&
		typeof ctx.selectItem === 'function' &&
		(isContentBlock
			? typeof ctx.openEditContentBlock === 'function'
			: !isEmbedded || isFreeformShortcode);
	const itemSelected =
		canSelect &&
		typeof ctx.isItemSelected === 'function' &&
		ctx.isItemSelected(storeIndex);
	const selectedClass = itemSelected ? ' is-item-selected' : '';
	// The editor's toolbar for the selected tile (Edit, Remove); none in other hosts.
	const SelectedTileToolbar = itemSelected ? ctx.SelectedTileToolbar : null;

	// A click selects; the selected tile's toolbar opens the item's panel.
	const onSelectTile = (e) => {
		stop(e);
		ctx.selectItem(storeIndex);
	};

	return (
		<div
			className={`modula-gallery-preview-item-admin${wmClass}${selectedClass}`}
		>
			{wmSelectActive ? (
				<button
					type="button"
					className="modula-gallery-preview-item-admin__wm-select-btn"
					aria-pressed={wmSelected}
					aria-label={
						wmSelected
							? __(
									'Deselect for watermark',
									'modula-best-grid-gallery'
								)
							: __(
									'Select for watermark',
									'modula-best-grid-gallery'
								)
					}
					{...stopPointer}
					onClick={(e) => {
						stop(e);
						ctx.toggleWatermarkSelection?.(attachmentId);
					}}
				>
					<span
						className="modula-gallery-preview-item-admin__wm-select-check"
						aria-hidden="true"
					>
						{wmSelected ? '✓' : ''}
					</span>
				</button>
			) : canSelect ? (
				<button
					type="button"
					className="modula-gallery-preview-item-admin__select-hit"
					aria-pressed={itemSelected}
					aria-label={
						isContentBlock
							? __(
									'Edit content block',
									'modula-best-grid-gallery'
								)
							: isFreeformShortcode
								? __(
										'Select shortcode to edit',
										'modula-best-grid-gallery'
									)
								: isVideoItem
									? __(
											'Select video to edit',
											'modula-best-grid-gallery'
										)
									: __(
											'Select image to edit',
											'modula-best-grid-gallery'
										)
					}
					onClick={onSelectTile}
				/>
			) : null}
			{SelectedTileToolbar ? (
				<SelectedTileToolbar
					storeIndex={storeIndex}
					itemData={itemData}
				/>
			) : null}
			<div
				className="modula-gallery-preview-item-admin__shade"
				aria-hidden="true"
			/>
			{showGridLock ? (
				<button
					type="button"
					className={`modula-gallery-preview-item-admin__lock-badge${
						gridLocked
							? ''
							: ' modula-gallery-preview-item-admin__lock-badge--inactive'
					}`}
					title={
						gridLocked
							? __(
									'Position locked — click to unlock',
									'modula-best-grid-gallery'
								)
							: __(
									'Lock position so this tile does not move when rearranging',
									'modula-best-grid-gallery'
								)
					}
					aria-pressed={gridLocked}
					aria-label={
						gridLocked
							? __('Unlock position', 'modula-best-grid-gallery')
							: __('Lock position', 'modula-best-grid-gallery')
					}
					{...stopPointer}
					onClick={(e) => {
						stop(e);
						ctx.toggleGridItemLock?.(storeIndex);
					}}
				>
					<Icon icon={lock} size={14} />
				</button>
			) : null}
			{showTrash ? (
				<button
					type="button"
					className="modula-gallery-preview-item-admin__trash"
					title={__(
						'Remove from gallery',
						'modula-best-grid-gallery'
					)}
					aria-label={removeFromGalleryLabel(itemData)}
					{...stopPointer}
					onClick={(e) => {
						stop(e);
						ctx.removeItem(storeIndex);
					}}
				>
					<svg
						width="15"
						height="15"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						strokeWidth="1.8"
						strokeLinecap="round"
						strokeLinejoin="round"
						aria-hidden="true"
						focusable="false"
					>
						<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
					</svg>
				</button>
			) : null}
		</div>
	);
}
