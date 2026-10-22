/**
 * Canvas toolbar Sort (canvas "1 · Editor"): "Sort · <mode> ⌄" opens a
 * popover with Sort by, where new images go, and the way into the Reorder
 * dialog (Pro).
 */
import { useCallback, useId, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Icon } from '@wordpress/icons';
import { Button, ChoiceList, Notice, Popover } from 'admin-ui';
import { CanvasToolbarActionButton, useTakeoverSaveStatus } from 'editor-shell';
import { useGallerySettingsFormBundle } from '../../form/GallerySettingsFormContext';
import { useGalleryItemEditSidebar } from '../../context/GalleryItemEditSidebarContext';
import { useGallerySortMode } from '../../hooks/useGalleryReorderController';
import GalleryReorderDialog from '../gallery-reorder/GalleryReorderDialog';
import PreviewUploadPositionSegment, {
	PREVIEW_UPLOAD_POSITION_FIELD,
} from './PreviewUploadPositionSegment';
import {
	canvasToolbarChevronIcon,
	canvasToolbarReorderIcon,
	canvasToolbarSortIcon,
} from './canvasToolbarIcons';

/**
 * @param {{ galleryId: number }} props
 */
export default function GallerySortPopover({ galleryId }) {
	const [open, setOpen] = useState(false);
	const [reorderOpen, setReorderOpen] = useState(false);
	// The manual save resolves later; it reads whether the popover is still open.
	const openRef = useRef(false);
	const rootRef = useRef(null);
	const headingId = `modula-gallery-sort-heading-${useId()}`;
	const { form } = useGallerySettingsFormBundle();
	const { errorMessage, clearError } = useTakeoverSaveStatus();
	const itemEdit = useGalleryItemEditSidebar();

	const setPopoverOpen = useCallback((next) => {
		openRef.current = next;
		setOpen(next);
	}, []);

	// The focused control unmounts with the popover, so focus goes back to
	// the Sort button, as on Escape; the dialog returns it there on close.
	// A saved order moves the items under an open image panel, so it closes.
	const openReorder = useCallback(() => {
		setPopoverOpen(false);
		rootRef.current?.querySelector('.modula-gallery-sort-trigger')?.focus();
		itemEdit?.close();
		setReorderOpen(true);
	}, [itemEdit, setPopoverOpen]);

	const closeReorder = useCallback(() => setReorderOpen(false), []);

	// As with the old Sort & order panel: closed before the save resolved,
	// it opens nothing.
	const openReorderIfStillOpen = useCallback(() => {
		if (openRef.current) {
			openReorder();
		}
	}, [openReorder]);

	const { currentMode, sortRows, handleSortOptionClick } = useGallerySortMode(
		{ galleryId, onManualSorting: openReorderIfStillOpen }
	);

	const currentRow =
		sortRows.find((row) => row.id === currentMode) ?? sortRows[0];

	return (
		<span ref={rootRef} className="modula-gallery-sort">
			<Popover
				open={open}
				onOpenChange={setPopoverOpen}
				label={__('Sort and order', 'modula-best-grid-gallery')}
				className="modula-gallery-sort-popover"
				trigger={(triggerProps) => (
					<CanvasToolbarActionButton
						icon={canvasToolbarSortIcon}
						disabled={!galleryId}
						className="modula-gallery-sort-trigger"
						{...triggerProps}
					>
						{__('Sort', 'modula-best-grid-gallery')}{' '}
						<span className="modula-gallery-sort-trigger__mode">
							· {currentRow.toolbarLabel}
						</span>
						<span
							className="modula-gallery-sort-trigger__chevron"
							aria-hidden="true"
						>
							<Icon icon={canvasToolbarChevronIcon} size={14} />
						</span>
					</CanvasToolbarActionButton>
				)}
			>
				{errorMessage ? (
					<Notice
						tone="error"
						role="alert"
						onDismiss={clearError}
						className="modula-gallery-sort-popover__notice"
					>
						{errorMessage}
					</Notice>
				) : null}
				<span
					id={headingId}
					className="modula-gallery-sort-popover__heading"
				>
					{__('Sort by', 'modula-best-grid-gallery')}
				</span>
				<ChoiceList
					aria-labelledby={headingId}
					options={sortRows.map((row) => ({
						value: row.id,
						label: row.label,
					}))}
					value={currentMode}
					onChange={handleSortOptionClick}
				/>
				<div className="modula-gallery-sort-popover__insert">
					<form.Field name={PREVIEW_UPLOAD_POSITION_FIELD}>
						{(fieldApi) => (
							<PreviewUploadPositionSegment
								value={fieldApi.state.value}
								onChange={(v) => fieldApi.handleChange(v)}
							/>
						)}
					</form.Field>
				</div>
				{currentMode === 'manual' ? (
					<div className="modula-gallery-sort-popover__reorder">
						<Button
							variant="primary"
							icon={
								<Icon
									icon={canvasToolbarReorderIcon}
									size={16}
								/>
							}
							onClick={openReorder}
						>
							{__(
								'Open drag-and-drop reorder',
								'modula-best-grid-gallery'
							)}
						</Button>
					</div>
				) : null}
			</Popover>
			<GalleryReorderDialog
				galleryId={galleryId}
				open={reorderOpen}
				onClose={closeReorder}
			/>
		</span>
	);
}
