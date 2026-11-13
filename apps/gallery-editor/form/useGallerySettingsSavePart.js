/**
 * Gallery settings (Freeform placements included) as a part of the editor
 * save session: an edit stays an unsaved change until the editor save, which
 * sends one settings PATCH with the changed fields (ADR 0059).
 */
import { useCallback, useEffect } from '@wordpress/element';
import { useEditorSavePart } from 'editor-shell';
import { GALLERY_SAVE_PARTS } from '../constants/gallerySaveParts';

/**
 * @param {import('./GallerySettingsFormContext').GallerySettingsFormBundle} bundle The settings form bundle.
 */
export function useGallerySettingsSavePart({
	form,
	getPendingSettingsPatch,
	saveSettings,
}) {
	const hasUnsavedChanges = useCallback(
		() => Object.keys(getPendingSettingsPatch()).length > 0,
		[getPendingSettingsPatch]
	);
	const notifyChange = useEditorSavePart({
		key: GALLERY_SAVE_PARTS.settings,
		hasUnsavedChanges,
		save: saveSettings,
	});

	// Every form change may add or remove unsaved settings.
	useEffect(() => form.store.subscribe(notifyChange), [form, notifyChange]);
}
