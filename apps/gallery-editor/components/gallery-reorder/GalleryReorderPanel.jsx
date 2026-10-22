/**
 * Reorder view: the settings-column takeover the Sort popover's "Open
 * drag-and-drop reorder" opens (Pro).
 */
import GalleryReorderListStep from './GalleryReorderListStep';
import { useGalleryReorderController } from '../../hooks/useGalleryReorderController';

/**
 * @param {{ galleryId: number }} props
 */
function GalleryReorderPanelInner({ galleryId }) {
	const controller = useGalleryReorderController({ galleryId });

	return (
		<GalleryReorderListStep
			closePanel={controller.closePanel}
			errorMessage={controller.errorMessage}
			clearError={controller.clearError}
			orderKeys={controller.orderKeys}
			orderedRows={controller.orderedRows}
			onEditBlock={controller.openContentBlockEdit}
			registerReorderHandleRef={controller.registerReorderHandleRef}
			onDragEnd={controller.onDragEnd}
			onApplyOrder={controller.applyManualOrder}
			canApplyOrder={controller.canApplyOrder}
		/>
	);
}

/**
 * Remount the view when switching galleries so its drag order resets without an effect.
 *
 * @param {{ galleryId: number }} props
 */
export default function GalleryReorderPanel({ galleryId }) {
	return <GalleryReorderPanelInner key={galleryId} galleryId={galleryId} />;
}
