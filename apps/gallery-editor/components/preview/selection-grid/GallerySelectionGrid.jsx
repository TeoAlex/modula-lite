/**
 * Selection mode (canvas "1 · Editor"): the preview gives way to a grid of
 * checkbox thumbnails, one per image. A click or Space toggles a thumbnail;
 * Shift+click selects the range from the last one. The toolbar carries Done
 * selecting, Select all, "N selected · Clear" and Bulk edit.
 */
import { useMemo } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { useGalleryPreviewTileSelection } from '../../../context/GalleryPreviewTileSelectionContext';
import { usePreviewReduxStoreItems } from '../../../hooks/usePreviewReduxStoreItems';
import { buildSelectionGridThumbs } from './selectionGridThumbs';

export default function GallerySelectionGrid() {
	const tileSelection = useGalleryPreviewTileSelection();
	const items = usePreviewReduxStoreItems(true);
	const thumbs = useMemo(() => buildSelectionGridThumbs(items), [items]);

	if (!tileSelection) {
		return null;
	}

	return (
		<div
			className="modula-gallery-takeover__selection-grid"
			role="group"
			aria-label={__('Select images', 'modula-best-grid-gallery')}
		>
			{thumbs.map((thumb) => (
				<button
					key={thumb.storeIndex}
					type="button"
					role="checkbox"
					aria-checked={tileSelection.isSelected(thumb.storeIndex)}
					aria-label={thumb.name}
					className="modula-gallery-takeover__selection-thumb"
					onClick={(event) =>
						tileSelection.handleTileClick(thumb.storeIndex, {
							shiftKey: event.shiftKey,
						})
					}
				>
					{thumb.src ? (
						<img src={thumb.src} alt="" loading="lazy" />
					) : null}
					<span
						className="modula-gallery-takeover__selection-thumb-check"
						aria-hidden="true"
					>
						<svg
							width="14"
							height="14"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							strokeWidth="2"
							strokeLinecap="round"
							strokeLinejoin="round"
							focusable="false"
						>
							<path d="M5 12l5 5 9-10" />
						</svg>
					</span>
				</button>
			))}
		</div>
	);
}
