/**
 * Redesign isolation — category rail + settings panel column (no preview canvas).
 *
 * Full two-column sidebar + CategoryPanelContentV2 is quarantined under `legacy/`.
 * HoverEffectBuilderProvider lives on GalleryTakeoverShell (aux + nested share it).
 */
import { useCallback, useState } from '@wordpress/element';
import { TakeoverSidebar } from 'editor-shell';
import TakeoverSidebarNavV2 from './TakeoverSidebarNavV2';
import SettingsPanel from './settings-panel/SettingsPanel';
import { useGalleryItemEditSidebar } from '../../context/GalleryItemEditSidebarContext';
import { useGalleryReorderSidebar } from '../../context/GalleryReorderSidebarContext';

/**
 * @param {Object}                 props
 * @param {string}                 props.activeCategory
 * @param {(name: string) => void} props.setActiveCategory
 */
export default function GallerySidebarRail({
	activeCategory,
	setActiveCategory,
}) {
	const itemEdit = useGalleryItemEditSidebar();
	const reorderSidebar = useGalleryReorderSidebar();
	// Setting search lives here so switching the rail tab clears it.
	const [searchQuery, setSearchQuery] = useState('');

	const selectCategory = useCallback(
		(name) => {
			// Like "Back to settings": the panel goes, the tile stays selected.
			if (itemEdit?.isOpen) {
				itemEdit.back();
			}
			if (reorderSidebar?.isOpen) {
				reorderSidebar.close();
			}
			setSearchQuery('');
			setActiveCategory(name);
		},
		[itemEdit, reorderSidebar, setActiveCategory]
	);

	return (
		<TakeoverSidebar
			rail={
				<TakeoverSidebarNavV2
					activeCategory={activeCategory}
					onActiveCategoryChange={selectCategory}
					onSelect={selectCategory}
				/>
			}
		>
			<SettingsPanel
				activeCategory={activeCategory}
				onSelectCategory={selectCategory}
				searchQuery={searchQuery}
				onSearchQueryChange={setSearchQuery}
			/>
		</TakeoverSidebar>
	);
}
