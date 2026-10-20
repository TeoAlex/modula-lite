/**
 * Previous/next for the item edit panels, in gallery order.
 *
 * Opening another item remounts the panel (it is keyed by store index), and
 * the panel's unmount flush saves the edits still waiting for the autosave,
 * the same path as clicking another tile on the canvas.
 */
import { useMemo } from '@wordpress/element';
import { useGalleryItemEditSidebar } from '../../context/GalleryItemEditSidebarContext';
import { getGalleryItemEditPager } from '../../utils/galleryItemEditNavigation';

/**
 * @param {Object[]} reduxItems
 * @param {number}   storeIndex Item open in the panel.
 * @return {{
 *   position: number,
 *   total: number,
 *   onPrevious: (() => void)|null,
 *   onNext: (() => void)|null,
 * }} The item's place and the arrow handlers (null when it is alone).
 */
export function useItemEditPager(reduxItems, storeIndex) {
	const itemEdit = useGalleryItemEditSidebar();
	const open = itemEdit?.open;

	return useMemo(() => {
		const pager = getGalleryItemEditPager(reduxItems, storeIndex);
		if (!pager || typeof open !== 'function') {
			return { position: 0, total: 0, onPrevious: null, onNext: null };
		}
		const { previousIndex, nextIndex } = pager;
		return {
			position: pager.position,
			total: pager.total,
			onPrevious:
				previousIndex === null ? null : () => open(previousIndex),
			onNext: nextIndex === null ? null : () => open(nextIndex),
		};
	}, [open, reduxItems, storeIndex]);
}
