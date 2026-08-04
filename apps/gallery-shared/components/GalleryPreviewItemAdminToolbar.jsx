/**
 * Hover overflow menu: Edit / Replace / Delete for settings-editor live preview only.
 *
 * @package
 */

import { useContext, useMemo, useState } from '@wordpress/element';
import { Dropdown } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import {
	Icon,
	arrowDown,
	arrowUp,
	crop,
	lock,
	moreVertical,
	pencil,
	replace,
	trash,
	unlock,
} from '@wordpress/icons';
import { useSelector } from 'react-redux';
import { GalleryPreviewAdminActionsContext } from '../context/GalleryPreviewAdminActionsContext';
import { isGridItemLocked } from '../utils/customGridLayout';
import { getPreviewItemPageMoveAvailability } from '../utils/customGridEditorPagedLayout';
import { isCustomGridPreviewLayoutEditable } from '../utils/resolvePreviewViewport';
import {
	findStoreIndexForItemId,
	previewItemRowLookupKey,
} from '../utils/editorPreviewPageBreaks';
import {
	isContentBlockGalleryItemRow,
	isEmbeddedGalleryItemRow,
} from '../utils/embeddedGalleryItemKinds';
import { isImageFocusSupportedForGalleryConfig } from '../utils/imageFocusLayoutSupport';
import { isGalleryPreviewVideoItem } from '../video/videoGalleryModel';

/**
 * @param {Object} props
 * @param {Object} props.itemData Raw item passed to GalleryItem / SliderItem.
 */
export default function GalleryPreviewItemAdminToolbar({ itemData }) {
	const metadata = useSelector((s) => s.gallery.metadata);
	const config = useSelector((s) => s.gallery.config);
	const settings = useSelector((s) => s.gallery.settings);
	const items = useSelector((s) => s.items.items);
	/* Same context object app-wide; Provider wraps live preview in settings-editor only. */
	const ctx = useContext(GalleryPreviewAdminActionsContext);
	const showImageFocus = useSelector((s) =>
		isImageFocusSupportedForGalleryConfig(s.gallery.config)
	);
	const [isMenuOpen, setIsMenuOpen] = useState(false);

	const isEditorPreviewChrome =
		metadata?.displayContext === 'settings-editor-preview' ||
		metadata?.staticStoryLayout === true;

	const storeIndex = findStoreIndexForItemId(
		items,
		previewItemRowLookupKey(itemData)
	);

	const isEmbedded = isEmbeddedGalleryItemRow(itemData);
	const isVideoGallery = config?.type === 'video';
	const isVideoItem = isGalleryPreviewVideoItem(itemData, config?.type);
	const showGridLock =
		config?.type === 'custom-grid' &&
		isCustomGridPreviewLayoutEditable(config, metadata) &&
		typeof ctx?.toggleGridItemLock === 'function';
	const gridLocked = showGridLock && isGridItemLocked(itemData);
	const pageMove = useMemo(
		() =>
			getPreviewItemPageMoveAvailability(
				items,
				storeIndex,
				settings,
				config
			),
		[items, settings, config, storeIndex]
	);
	const canMovePages =
		typeof ctx?.moveItemToPreviousPage === 'function' &&
		typeof ctx?.moveItemToNextPage === 'function' &&
		(pageMove.canPrevious || pageMove.canNext);

	const menuItems = useMemo(() => {
		if (!ctx || storeIndex < 0) {
			return [];
		}

		/** @type {Array<{ id: string, label: string, icon: import('@wordpress/icons').IconType, onClick: () => void, isDestructive?: boolean, ariaPressed?: boolean }>} */
		const rows = [];

		if (
			isContentBlockGalleryItemRow(itemData) &&
			typeof ctx.openEditContentBlock === 'function'
		) {
			rows.push({
				id: 'edit-content-block',
				label: __('Edit content block', 'modula-best-grid-gallery'),
				icon: pencil,
				onClick: () => ctx.openEditContentBlock(storeIndex),
			});
		}

		if (!isEmbedded) {
			rows.push({
				id: 'edit-image',
				label: isVideoItem
					? __('Edit video', 'modula-best-grid-gallery')
					: __('Edit image', 'modula-best-grid-gallery'),
				icon: pencil,
				onClick: () => ctx.openEditMetadata(storeIndex),
			});
		}

		if (!isEmbedded && showImageFocus) {
			rows.push({
				id: 'image-focus',
				label: __('Image focus', 'modula-best-grid-gallery'),
				icon: crop,
				onClick: () => ctx.openFocusPoint(storeIndex),
			});
		}

		if (showGridLock) {
			rows.push({
				id: 'grid-lock',
				label: gridLocked
					? __('Unlock position', 'modula-best-grid-gallery')
					: __('Lock position', 'modula-best-grid-gallery'),
				icon: gridLocked ? lock : unlock,
				ariaPressed: gridLocked,
				onClick: () => ctx.toggleGridItemLock(storeIndex),
			});
		}

		if (canMovePages && pageMove.canPrevious) {
			rows.push({
				id: 'move-prev-page',
				label: __('Move to previous page', 'modula-best-grid-gallery'),
				icon: arrowUp,
				onClick: () => ctx.moveItemToPreviousPage(storeIndex),
			});
		}

		if (canMovePages && pageMove.canNext) {
			rows.push({
				id: 'move-next-page',
				label: __('Move to next page', 'modula-best-grid-gallery'),
				icon: arrowDown,
				onClick: () => ctx.moveItemToNextPage(storeIndex),
			});
		}

		if (!isEmbedded && !isVideoGallery) {
			rows.push({
				id: 'replace-image',
				label: __('Replace image', 'modula-best-grid-gallery'),
				icon: replace,
				onClick: () => ctx.openReplaceMedia(storeIndex),
			});
		}

		rows.push({
			id: 'remove-image',
			label: isVideoItem
				? __('Remove video', 'modula-best-grid-gallery')
				: __('Remove image', 'modula-best-grid-gallery'),
			icon: trash,
			isDestructive: true,
			onClick: () => ctx.removeItem(storeIndex),
		});

		return rows;
	}, [
		canMovePages,
		ctx,
		gridLocked,
		isEmbedded,
		isVideoGallery,
		isVideoItem,
		itemData,
		pageMove.canNext,
		pageMove.canPrevious,
		showGridLock,
		showImageFocus,
		storeIndex,
	]);

	if (!isEditorPreviewChrome || !ctx || itemData?.editorPageBreak) {
		return null;
	}

	if (storeIndex < 0) {
		return null;
	}

	const stop = (e) => {
		e.preventDefault();
		e.stopPropagation();
	};
	const stopPointer = {
		onMouseDown: stop,
		onPointerDown: stop,
	};

	const openClass = isMenuOpen
		? ' modula-gallery-preview-item-admin--menu-open'
		: '';

	return (
		<div className={`modula-gallery-preview-item-admin${openClass}`}>
			<div
				className="modula-gallery-preview-item-admin__shade"
				aria-hidden="true"
			/>
			{gridLocked ? (
				<span
					className="modula-gallery-preview-item-admin__lock-badge"
					title={__(
						'Position locked — this tile will not move when rearranging',
						'modula-best-grid-gallery'
					)}
					aria-label={__(
						'Position locked',
						'modula-best-grid-gallery'
					)}
				>
					<Icon icon={lock} size={14} />
				</span>
			) : null}
			<div
				className={`modula-gallery-preview-item-admin__actions${isMenuOpen ? ' modula-gallery-preview-item-admin__actions--open' : ''}`}
			>
				<Dropdown
					className="modula-gallery-preview-item-admin__dropdown"
					contentClassName="modula-gallery-preview-item-admin__menu-panel"
					popoverProps={{
						placement: 'bottom-end',
						// WP Popover animates with transform: scale(); that rasterizes text/icons blurry.
						animate: false,
					}}
					onToggle={setIsMenuOpen}
					renderToggle={({ isOpen, onToggle }) => (
						<button
							type="button"
							className={`modula-gallery-preview-item-admin__trigger${isOpen ? ' modula-gallery-preview-item-admin__trigger--open' : ''}`}
							aria-expanded={isOpen}
							aria-haspopup="menu"
							aria-label={
								isVideoItem
									? __(
											'Video actions',
											'modula-best-grid-gallery'
										)
									: __(
											'Image actions',
											'modula-best-grid-gallery'
										)
							}
							{...stopPointer}
							onClick={(e) => {
								stop(e);
								onToggle();
							}}
						>
							<Icon icon={moreVertical} size={18} />
						</button>
					)}
					renderContent={({ onClose }) => (
						<div
							className="modula-gallery-preview-item-admin__menu"
							role="menu"
						>
							{menuItems.map((item) => (
								<button
									key={item.id}
									type="button"
									role="menuitem"
									className={`modula-gallery-preview-item-admin__menu-item${
										item.isDestructive
											? ' modula-gallery-preview-item-admin__menu-item--danger'
											: ''
									}${
										item.ariaPressed
											? ' modula-gallery-preview-item-admin__menu-item--active'
											: ''
									}`}
									aria-pressed={
										item.ariaPressed ? true : undefined
									}
									{...stopPointer}
									onClick={(e) => {
										stop(e);
										onClose();
										item.onClick();
									}}
								>
									<Icon icon={item.icon} size={16} />
									<span className="modula-gallery-preview-item-admin__menu-label">
										{item.label}
									</span>
								</button>
							))}
						</div>
					)}
				/>
			</div>
		</div>
	);
}
