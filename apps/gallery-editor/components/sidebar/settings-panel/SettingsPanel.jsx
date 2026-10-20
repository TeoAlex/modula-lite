/**
 * Redesign settings panel column — the category title over its hub and
 * "More settings" sections. Image edit and Sort & order replace it
 * (settings-column takeovers).
 */
import { useMemo } from '@wordpress/element';
import { SettingsPanelHeader } from 'editor-shell';
import { SETTINGS_EDITOR_CATEGORIES } from '../../../constants/editorStructure';
import { useGalleryItemEditSidebar } from '../../../context/GalleryItemEditSidebarContext';
import { useGalleryReorderSidebar } from '../../../context/GalleryReorderSidebarContext';
import { useModulaSettingsEditorConfig } from '../../../hooks/useModulaSettingsEditorConfig';
import { resolveGalleryAdminPostId } from '../../../utils/resolveGalleryAdminPostId';
import SettingsPanelBody from './SettingsPanelBody';
import GalleryItemEditPanel from '../../gallery-item-edit-panel/GalleryItemEditPanel';
import GalleryItemFocusPanel from '../../gallery-item-edit-panel/GalleryItemFocusPanel';
import GalleryItemContentBlockPanel from '../../gallery-item-edit-panel/GalleryItemContentBlockPanel';
import GalleryReorderPanel from '../../gallery-reorder/GalleryReorderPanel';
import { usePreviewReduxStoreItems } from '../../../hooks/usePreviewReduxStoreItems';
import {
	isContentBlockGalleryItemRow,
	isEmbeddedGalleryItemRow,
} from '../../../utils/embeddedGalleryItems';
import GalleryItemShortcodePanel from '../../gallery-item-edit-panel/GalleryItemShortcodePanel';

/**
 * @param {Object} props
 * @param {string} props.activeCategory
 */
export default function SettingsPanel({ activeCategory }) {
	const itemEdit = useGalleryItemEditSidebar();
	const reorderSidebar = useGalleryReorderSidebar();
	const editor = useModulaSettingsEditorConfig();
	const galleryId = resolveGalleryAdminPostId(editor);
	const previewItems = usePreviewReduxStoreItems(
		Boolean(itemEdit?.isOpen && itemEdit.storeIndex !== null)
	);

	const category = useMemo(
		() => SETTINGS_EDITOR_CATEGORIES.find((c) => c.name === activeCategory),
		[activeCategory]
	);

	if (reorderSidebar?.isOpen && galleryId) {
		return <GalleryReorderPanel galleryId={galleryId} />;
	}

	if (itemEdit?.isOpen && itemEdit.storeIndex !== null) {
		const editItem = previewItems[itemEdit.storeIndex];
		if (isContentBlockGalleryItemRow(editItem)) {
			return (
				<GalleryItemContentBlockPanel
					key={`cb-${itemEdit.storeIndex}`}
					storeIndex={itemEdit.storeIndex}
				/>
			);
		}
		if (isEmbeddedGalleryItemRow(editItem)) {
			return (
				<GalleryItemShortcodePanel
					key={`shortcode-${itemEdit.storeIndex}`}
					storeIndex={itemEdit.storeIndex}
				/>
			);
		}
		if (itemEdit.view === 'focus') {
			return (
				<GalleryItemFocusPanel
					key={`focus-${itemEdit.storeIndex}`}
					storeIndex={itemEdit.storeIndex}
				/>
			);
		}
		return (
			<GalleryItemEditPanel
				key={itemEdit.storeIndex}
				storeIndex={itemEdit.storeIndex}
			/>
		);
	}

	if (!category) {
		return null;
	}

	return (
		<div className="modula-settings-panel">
			<SettingsPanelHeader title={category.title} />
			<div className="modula-settings-panel__scroll">
				<SettingsPanelBody category={category} />
			</div>
		</div>
	);
}
